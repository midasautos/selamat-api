import { ConflictException, ForbiddenException, HttpException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit';
import { AuthUser } from '../auth/auth.guard';
import { compact, now } from '../common/area';
import { DEFAULT_SETTINGS, Setting } from '../field/field.entity';
import { CitizenReportDto, CreatePointDto, PointPatchDto, ProposalDto, SavePostDto, VerifyPointDto } from './dto/point.dto';
import { HAMBATAN, Point } from './entities/point.entity';
import { KrbService } from './krb.service';
import { check, expired, forViewer, invalid, isVisible, Viewer } from './point.rules';
import { SEED_POINTS } from './seed';

const REPORT_RADIUS_M = 50;
const REPORTS_PER_HOUR = 30;
const stale = () => new ConflictException('Data sudah berubah, muat ulang.');

@Injectable()
export class PointsService implements OnModuleInit {
  // shortcut: batas laju laporan di memori satu server.
  private readonly reportTimes = new Map<string, number[]>();

  constructor(
    @InjectRepository(Point) private readonly points: Repository<Point>,
    private readonly krb: KrbService,
    private readonly audit: AuditService,
    @InjectRepository(Setting) private readonly settings: Repository<Setting>,
  ) {}

  /** Data contoh yang sama dengan mock frontend, hanya kalau tabel masih kosong. */
  async onModuleInit() {
    if (await this.points.count()) return;
    const at = now();
    await this.points.save(
      SEED_POINTS.map((p) => ({
        ...p, status: 'aktif' as const, source: 'operator' as const, version: 1,
        createdAt: at, updatedAt: at, zonaKRB: this.krb.fromGrid(p),
      })),
    );
  }

  async list(viewer: Viewer, userId: string | undefined, since?: string) {
    const all = (await this.points.find({ order: { createdAt: 'ASC', id: 'ASC' } })).filter((p) => p.lat !== null);
    const visible = all.filter((p) => isVisible(p, viewer, userId));
    const shown = new Set(visible.map((p) => p.id));
    return {
      items: visible.map((p) => compact(forViewer(p, viewer))),
      removedIds: since
        ? all.filter((p) => !shown.has(p.id) && (p.updatedAt >= since || (p.expiresAt ?? '') >= since)).map((p) => p.id)
        : [],
    };
  }

  async create({ source, ...dto }: CreatePointDto, actor: AuthUser) {
    const existing = await this.points.findOneBy({ id: dto.id });
    if (existing) {
      if (existing.createdBy !== actor.username) throw invalid('ID titik sudah dipakai.');
      return compact(existing);
    }
    if (dto.lat === undefined || dto.lng === undefined) throw invalid('Lokasi wajib diisi.');
    const sms = source === 'sms'; // hasil salin SMS tetap harus diverifikasi
    const at = now();
    await this.audit.log(actor.username, 'tambah', 'titik', dto.id);
    return this.insert({
      ...compact(dto),
      name: dto.name?.trim(),
      note: dto.note?.trim() || null,
      zonaKRB: await this.krb.zone({ lat: dto.lat, lng: dto.lng }),
      status: sms ? 'menunggu' : 'aktif',
      source: sms ? 'sms' : 'operator',
      version: 1,
      createdBy: actor.username,
      createdAt: at,
      updatedAt: at,
      updatedBy: actor.name,
      ...(!sms && { verifiedBy: actor.name, verifiedAt: at }),
    });
  }

  async propose(dto: ProposalDto, actor: AuthUser) {
    const existing = await this.points.findOneBy({ id: dto.id });
    if (existing) return compact(existing);
    const target = await this.find(dto.targetId);
    if (target.status !== 'aktif') throw invalid('Titik ini tidak bisa diubah.');
    const changes = dto.action === 'ubah' ? compact(dto.changes ?? {}) : undefined;
    if (dto.action === 'ubah' && !Object.keys(changes!).length) throw invalid('Belum ada perubahan yang diusulkan.');
    const at = now();
    await this.audit.log(actor.username, `usul ${dto.action}`, 'titik', target.id);
    return this.insert({
      ...target, ...changes,
      id: dto.id, status: 'menunggu', source: 'petugas', version: 1,
      note: dto.note?.trim() || null,
      createdBy: actor.username, createdAt: at, capturedAt: dto.capturedAt,
      updatedAt: at, updatedBy: actor.name, verifiedBy: null, verifiedAt: null,
      proposal: { targetId: target.id, action: dto.action, changes },
    });
  }

  async update(id: string, patch: PointPatchDto, ifVersion: number, actor: AuthUser) {
    const point = await this.find(id, ifVersion);
    const changes = compact(patch);
    if (actor.role === 'petugas') {
      const allowed = Object.keys(changes).every((k) => k === 'capacity' || k === 'occupancy');
      if (point.type !== 'posko' || point.status !== 'aktif' || !allowed) {
        throw new ForbiddenException('Petugas hanya bisa mengusulkan perubahan ini.');
      }
    }
    const updated = await this.touch(point, actor, changes);
    await this.audit.log(actor.username, 'ubah', 'titik', id);
    return updated;
  }

  async verify(id: string, dto: VerifyPointDto, actor: AuthUser) {
    const point = await this.decide(id, dto, actor);
    await this.audit.log(actor.username, dto.action, 'titik', id);
    return point;
  }

  private async decide(id: string, dto: VerifyPointDto, actor: AuthUser) {
    const point = await this.find(id, dto.ifVersion);
    if (point.status !== 'menunggu') throw stale();
    const verified = { verifiedBy: actor.name, verifiedAt: now() };

    if (dto.action === 'reject') {
      const reason = dto.reason?.trim();
      if (!reason) throw invalid('Isi alasan singkat penolakan.');
      return this.touch(point, actor, { ...verified, status: 'ditolak', rejectReason: reason });
    }
    if (dto.action === 'merge') {
      const target = await this.find(dto.mergeIntoId ?? '');
      if (target.id === id || target.type !== point.type || target.proposal || point.proposal || !['aktif', 'menunggu'].includes(target.status)) {
        throw invalid('Titik tujuan gabung tidak sah.');
      }
      const merged = await this.touch(point, actor, { ...verified, status: 'arsip', mergedInto: target.id });
      await this.touch(target, actor, { reportCount: (target.reportCount ?? 1) + (point.reportCount ?? 1) });
      return merged;
    }
    if (point.proposal) {
      const target = await this.find(point.proposal.targetId);
      if (target.status !== 'aktif') throw stale();
      const changes = point.proposal.action === 'hapus' ? { status: 'arsip' as const } : { ...point.proposal.changes, ...verified };
      await this.touch(target, actor, changes);
      return this.touch(point, actor, { ...verified, status: 'arsip', mergedInto: target.id });
    }
    const expires = point.type === 'hambatan' && (point.source === 'warga' || point.source === 'sms');
    const hours = dto.expiresInHours ?? (await this.settings.findOneBy({ id: 1 }))?.reportHours ?? DEFAULT_SETTINGS.reportHours;
    return this.touch(point, actor, {
      ...verified,
      status: 'aktif',
      expiresAt: expires ? new Date(Date.now() + hours * 3_600_000).toISOString() : null,
    });
  }

  async archive(id: string, ifVersion: number, actor: AuthUser) {
    const point = await this.touch(await this.find(id, ifVersion), actor, { status: 'arsip' });
    await this.audit.log(actor.username, 'arsip', 'titik', id);
    return point;
  }

  // ---------- Laporan warga (tanpa login) ----------
  async report(dto: CitizenReportDto, ip: string) {
    const existing = await this.receipt(dto.localId);
    if (existing) return existing;
    if (await this.points.findOneBy({ id: dto.localId })) throw invalid('Laporan tidak sah.');
    const recent = (this.reportTimes.get(ip) ?? []).filter((t) => t > Date.now() - 3_600_000);
    if (recent.length >= REPORTS_PER_HOUR) throw new HttpException('Terlalu banyak laporan', 429);
    const at = now();
    await this.insert({
      id: dto.localId, type: 'hambatan', name: HAMBATAN[dto.hambatanKind], hambatanKind: dto.hambatanKind,
      radiusM: REPORT_RADIUS_M, lat: dto.lat, lng: dto.lng, note: dto.note?.trim() || null,
      zonaKRB: this.krb.fromGrid(dto), status: 'menunggu', source: 'warga', version: 1,
      createdAt: at, capturedAt: dto.capturedAt, updatedAt: at,
    });
    this.reportTimes.set(ip, [...recent, Date.now()]);
    await this.audit.log('warga', 'lapor', 'titik', dto.localId);
    return this.receipt(dto.localId);
  }

  async receipts(localIds: string[]) {
    const found = await Promise.all(localIds.slice(0, 50).map((id) => this.receipt(id)));
    return found.filter(Boolean);
  }

  private async receipt(localId: string) {
    let point = await this.points.findOneBy({ id: localId });
    if (!point || point.source !== 'warga') return undefined;
    if (point.mergedInto) point = (await this.points.findOneBy({ id: point.mergedInto })) ?? point;
    const state = point.status === 'menunggu' ? 'terkirim' : point.status === 'ditolak' ? 'ditolak' : 'diterima';
    return compact({ localId, state, expiresAt: point.expiresAt });
  }

  // ---------- Posko: dilihat warga sebagai /shelters, dikelola petugas sebagai /posts ----------
  private posko() {
    return this.points.find({ where: { type: 'posko', status: 'aktif' }, order: { name: 'ASC' } });
  }

  async shelters() {
    return (await this.posko())
      .filter((p) => p.lat !== null && !p.proposal && !expired(p))
      .map(({ id, name, lat, lng, capacity, occupancy, updatedAt }) => compact({ id, name, lat, lng, capacity, occupancy, updatedAt }));
  }

  async posts() {
    return (await this.posko()).map((p) => this.asPost(p));
  }

  async savePost(id: string, { changedAt, ...dto }: SavePostDto, actor: AuthUser) {
    const existing = await this.points.findOneBy({ id });
    if (existing && (existing.type !== 'posko' || existing.status !== 'aktif')) throw invalid('Pos tidak bisa diubah.');
    const changes = compact({ ...dto, name: dto.name?.trim() });
    const stamp = { updatedBy: actor.name, updatedAt: new Date(changedAt).toISOString() };
    if (existing) {
      check({ ...existing, ...changes });
      // Waktu pakai jam server supaya sinkron `since` tidak melewatkan perubahan.
      return this.asPost({ ...existing, ...(await this.touch(existing, actor, changes)), ...stamp });
    }
    if (!changes.capacity) throw invalid('Data pos tidak lengkap atau tidak sah.');
    const at = now();
    const post = await this.insert({
      id, type: 'posko', occupancy: 0, ...changes, status: 'aktif', source: actor.role, version: 1,
      createdBy: actor.username, createdAt: at, updatedAt: at, updatedBy: actor.name,
    });
    return this.asPost({ ...(post as Point), ...stamp });
  }

  private asPost({ id, name, capacity, occupancy, updatedAt, updatedBy }: Point) {
    return compact({ id, name, capacity, occupancy: occupancy ?? 0, updatedAt, updatedBy });
  }

  // ---------- Bantuan ----------
  private async insert(data: Partial<Point>) {
    check(data);
    await this.points.insert(data);
    return compact(data);
  }

  private async find(id: string, ifVersion?: number) {
    const point = await this.points.findOneBy({ id });
    if (!point) throw new NotFoundException('Titik tidak ditemukan.');
    if (ifVersion !== undefined && point.version !== ifVersion) throw stale();
    return point;
  }

  /** Simpan perubahan dengan versi baru; gagal kalau orang lain mengubah lebih dulu. */
  private async touch(point: Point, actor: AuthUser, changes: Partial<Point>) {
    const next: Point = { ...point, ...changes, version: point.version + 1, updatedAt: now(), updatedBy: actor.name };
    check(next);
    if (next.lat !== point.lat || next.lng !== point.lng) next.zonaKRB = await this.krb.zone(next as { lat: number; lng: number });
    const { id, ...data } = next;
    const { affected } = await this.points.update({ id, version: point.version }, data);
    if (affected === 0) throw stale();
    return compact(next);
  }
}
