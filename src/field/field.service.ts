import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { In, Repository } from 'typeorm';
import { AuditEntry, AuditService } from '../audit/audit';
import { AuthUser } from '../auth/auth.guard';
import { User } from '../auth/entities/user.entity';
import { compact, now } from '../common/area';
import { Point, PointType } from '../points/entities/point.entity';
import { invalid } from '../points/point.rules';
import { AccountPatchDto, AssignmentDto, EventDto, InstructionDto, SettingsDto, StatusDto } from './field.dto';
import { Assignment, DEFAULT_SETTINGS, EvacuationEvent, Instruction, LocationStatus, ReceiptState, Setting } from './field.entity';

const ONLINE_MS = 2 * 60_000;
const CONFLICT_MS = 10 * 60_000; // samakan dengan PUBLIC_CONFLICT_MINUTES di frontend
const PAGE_SIZE = 20;
const RECEIPTS: ReceiptState[] = ['terkirim', 'terbaca', 'diterima'];
const later = (a: ReceiptState, b: ReceiptState) => (RECEIPTS.indexOf(a) >= RECEIPTS.indexOf(b) ? a : b);
const online = (at: string | null) => !!at && Date.now() - Date.parse(at) < ONLINE_MS;
const toEvent = (e: EvacuationEvent) => compact({ ...e, syncState: 'synced' });
const toStatus = ({ capturedAt, ...s }: LocationStatus) => s;

@Injectable()
export class FieldService {
  constructor(
    @InjectRepository(EvacuationEvent) private readonly events: Repository<EvacuationEvent>,
    @InjectRepository(LocationStatus) private readonly statuses: Repository<LocationStatus>,
    @InjectRepository(Assignment) private readonly assignments: Repository<Assignment>,
    @InjectRepository(Instruction) private readonly instructions: Repository<Instruction>,
    @InjectRepository(Setting) private readonly settings: Repository<Setting>,
    @InjectRepository(AuditEntry) private readonly auditEntries: Repository<AuditEntry>,
    @InjectRepository(Point) private readonly points: Repository<Point>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly audit: AuditService,
  ) {}

  // ---------- Catatan evakuasi dan status lokasi ----------
  async addEvent(dto: EventDto, actor: AuthUser) {
    const existing = await this.events.findOneBy({ id: dto.id });
    if (existing) return toEvent(existing);
    await this.location(dto.locationId, ['desa', 'area_kritis']);
    // shortcut: dua koreksi minus yang tiba bersamaan bisa lolos; kunci baris kalau itu terjadi.
    const total = (await this.events.sum('delta', { locationId: dto.locationId })) ?? 0;
    if (Number(total) + dto.delta < 0) throw invalid('Koreksi melebihi jumlah yang tercatat.');
    const event: EvacuationEvent = { ...dto, note: dto.note?.trim() || null, byUserId: actor.username, serverAt: now() };
    await this.events.insert(event);
    await this.audit.log(actor.username, 'catat', 'evakuasi', dto.locationId);
    return toEvent(event);
  }

  async listEvents(actor: AuthUser) {
    const where = await this.assigned(actor);
    return (await this.events.find({ where, order: { serverAt: 'ASC', id: 'ASC' } })).map(toEvent);
  }

  async setStatus(locationId: string, dto: StatusDto, actor: AuthUser) {
    await this.location(locationId, ['desa', 'area_kritis', 'posko']);
    const previous = await this.statuses.findOneBy({ locationId });
    const capturedAt = new Date(Math.min(Date.parse(dto.capturedAt), Date.now())).toISOString();
    // Kiriman antrean offline yang lebih lama tidak menimpa keadaan yang lebih baru.
    if (previous && previous.capturedAt > capturedAt) return toStatus(previous);
    const clash =
      !!previous &&
      previous.status !== dto.status &&
      previous.updatedBy !== actor.name &&
      Date.now() - Date.parse(previous.updatedAt) < CONFLICT_MS;
    const next: LocationStatus = {
      locationId,
      status: dto.status,
      updatedBy: actor.name,
      updatedAt: now(),
      capturedAt,
      // Tanda konflik bertahan sampai operator menetapkan status.
      conflict: actor.role !== 'operator' && (clash || !!previous?.conflict),
    };
    await this.statuses.save(next);
    await this.audit.log(actor.username, dto.status, 'status-lokasi', locationId);
    return toStatus(next);
  }

  async listStatuses(actor: AuthUser) {
    const where = await this.assigned(actor);
    return (await this.statuses.find({ where, order: { locationId: 'ASC' } })).map(toStatus);
  }

  /** Petugas hanya memuat data lokasi yang ditugaskan kepadanya. */
  private async assigned(actor: AuthUser) {
    if (actor.role === 'operator') return {};
    const mine = await this.assignments.findBy({ userId: actor.username });
    return { locationId: In([...new Set(mine.flatMap((a) => a.locationIds))]) };
  }

  private async location(id: string, types: PointType[]) {
    const point = await this.points.findOneBy({ id });
    if (!point || point.status !== 'aktif' || point.proposal || !types.includes(point.type)) {
      throw invalid('Lokasi tidak ditemukan.');
    }
  }

  // ---------- Penugasan dan instruksi ----------
  async listAssignments(actor: AuthUser) {
    const where = actor.role === 'operator' ? {} : { userId: actor.username };
    return (await this.assignments.find({ where, order: { sentAt: 'ASC', id: 'ASC' } })).map(compact);
  }

  async assign({ userId, locationIds }: AssignmentDto, actor: AuthUser) {
    const account = await this.users.findOneBy({ username: userId, role: 'petugas' });
    if (!account || account.state !== 'aktif') throw invalid('Akun petugas tidak aktif.');
    for (const id of locationIds) await this.location(id, ['desa', 'area_kritis', 'posko']);
    const item: Assignment = {
      id: randomUUID(), userId, locationIds: [...new Set(locationIds)], state: 'terkirim', sentAt: now(), ackAt: null,
    };
    await this.assignments.insert(item);
    await this.audit.log(actor.username, 'tugaskan', 'penugasan', item.id);
    return compact(item);
  }

  async ackAssignment(id: string, state: ReceiptState, actor: AuthUser) {
    const item = await this.assignments.findOneBy({ id, userId: actor.username });
    if (!item) throw new NotFoundException('Penugasan tidak ditemukan.');
    if (later(item.state, state) !== item.state) {
      Object.assign(item, { state, ackAt: now() });
      await this.assignments.save(item);
      await this.audit.log(actor.username, state, 'penugasan', id);
    }
    return compact(item);
  }

  async listInstructions(actor: AuthUser) {
    const all = await this.instructions.find({ order: { sentAt: 'ASC', id: 'ASC' } });
    return all
      .filter((i) => actor.role === 'operator' || i.toUserIds.includes(actor.username))
      .map((i) => ({ ...this.instructionFor(i, actor), changedAt: i.changedAt }));
  }

  async instruct({ toUserIds, text }: InstructionDto, actor: AuthUser) {
    const clean = text.trim();
    if (!clean) throw invalid('Isi instruksi.');
    const at = now();
    const item: Instruction = {
      id: randomUUID(), toUserIds: [...new Set(toUserIds)], text: clean, sentAt: at, changedAt: at, receipts: {},
    };
    await this.instructions.insert(item);
    await this.audit.log(actor.username, 'kirim', 'instruksi', item.id);
    return this.instructionFor(item, actor);
  }

  async ackInstruction(id: string, state: ReceiptState, actor: AuthUser) {
    const item = await this.instructions.findOneBy({ id });
    if (!item || !item.toUserIds.includes(actor.username)) throw new NotFoundException('Instruksi tidak ditemukan.');
    const current = item.receipts[actor.username] ?? 'terkirim';
    if (later(current, state) !== current) {
      item.receipts = { ...item.receipts, [actor.username]: state };
      item.changedAt = now();
      await this.instructions.save(item);
      await this.audit.log(actor.username, state, 'instruksi', id);
    }
    return this.instructionFor(item, actor);
  }

  /** Petugas melihat keadaannya sendiri; operator melihat penerima yang paling tertinggal. */
  private instructionFor({ receipts, changedAt, ...item }: Instruction, actor: AuthUser) {
    const state =
      actor.role === 'petugas'
        ? (receipts[actor.username] ?? 'terkirim')
        : RECEIPTS[Math.min(...item.toUserIds.map((id) => RECEIPTS.indexOf(receipts[id] ?? 'terkirim')))];
    return { ...item, state };
  }

  // ---------- Akun petugas dan kehadiran ----------
  private petugas() {
    return this.users.find({ where: { role: 'petugas' }, order: { id: 'ASC' } });
  }

  private toAccount({ username, nama, state, area, created_at, lastSyncAt }: User) {
    return compact({
      userId: username.toLowerCase(), name: nama, state, area, createdAt: created_at.toISOString(), lastSyncAt,
      online: online(lastSyncAt),
    });
  }

  async accounts() {
    return (await this.petugas()).map((u) => this.toAccount(u));
  }

  async updateAccount(userId: string, patch: AccountPatchDto, actor: AuthUser) {
    const user = await this.users.findOneBy({ username: userId, role: 'petugas' });
    if (!user) throw new NotFoundException('Akun tidak ditemukan.');
    if (patch.area !== undefined) {
      user.area = patch.area.trim() || null;
      await this.audit.log(actor.username, 'ubah wilayah', 'akun', userId);
    }
    if (patch.state) {
      user.state = patch.state;
      await this.audit.log(actor.username, patch.state === 'aktif' ? 'aktifkan' : 'nonaktifkan', 'akun', userId);
    }
    await this.users.save(user);
    return this.toAccount(user);
  }

  async presence() {
    return (await this.petugas())
      .filter((u) => u.lastSyncAt)
      .map((u) => ({ userId: u.username.toLowerCase(), name: u.nama, lastSyncAt: u.lastSyncAt, online: online(u.lastSyncAt) }));
  }

  async heartbeat(actor: AuthUser) {
    await this.users.update({ id: actor.id }, { lastSyncAt: now() });
  }

  // ---------- Log dan pengaturan ----------
  async auditLog(page: number, search: string) {
    const skip = (page - 1) * PAGE_SIZE;
    const wanted = search.trim().toLowerCase();
    const order = { id: 'DESC' as const };
    let items: AuditEntry[];
    let total: number;
    if (!wanted) {
      [items, total] = await this.auditEntries.findAndCount({ order, skip, take: PAGE_SIZE });
    } else {
      // shortcut: pencarian menyaring seluruh log di memori; pindah ke query kalau log sudah puluhan ribu.
      const names = new Map<string, string>([
        ...(await this.points.find({ select: { id: true, name: true } })).map((p) => [p.id, p.name] as const),
        ...(await this.users.find()).map((u) => [u.username.toLowerCase(), u.nama] as const),
      ]);
      const found = (await this.auditEntries.find({ order })).filter((e) =>
        [e.action, e.targetType, e.actorId, names.get(e.actorId), names.get(e.targetId)].join(' ').toLowerCase().includes(wanted),
      );
      [items, total] = [found.slice(skip, skip + PAGE_SIZE), found.length];
    }
    return { items: items.map((e) => ({ ...e, id: String(e.id) })), total };
  }

  async getSettings() {
    const { id, ...data } = (await this.settings.findOneBy({ id: 1 })) ?? { id: 1, ...DEFAULT_SETTINGS };
    return data;
  }

  async saveSettings(dto: SettingsDto, actor: AuthUser) {
    const data = { ...dto, area: dto.area.trim() };
    await this.settings.save({ id: 1, ...data });
    await this.audit.log(actor.username, 'simpan', 'pengaturan', 'operator');
    return data;
  }
}
