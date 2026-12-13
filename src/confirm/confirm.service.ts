import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageService } from '../village/village.service';
import { CreateConfirmationDto } from './dto/create-confirmation.dto';
import { Confirmation } from './entities/confirmation.entity';

@Injectable()
export class ConfirmService {
  constructor(
    @InjectRepository(Confirmation) private readonly repo: Repository<Confirmation>,
    private readonly villageService: VillageService,
  ) {}

  async create(dto: CreateConfirmationDto, pelapor: string) {
    // Nama dusun harus cocok, supaya hitungannya tidak terpecah karena salah ketik.
    if (!(await this.villageService.findVillages()).some((v) => v.nama === dto.dusun)) {
      throw new BadRequestException('Dusun tidak dikenal');
    }
    const row = await this.repo.save({
      dusun: dto.dusun,
      status: dto.status,
      jumlah: dto.jumlah ?? 0,
      note: dto.note || null,
      pelapor,
    });
    return { ok: true, id: row.id };
  }

  findAll() {
    return this.repo.find({ order: { id: 'DESC' }, take: 200 });
  }

  /** Penghitung orang diselamatkan: total, per dusun, dan per pelapor. */
  async summary() {
    const rows = await this.repo.find();
    const sum = (list: Confirmation[]) => list.reduce((n, r) => n + r.jumlah, 0);
    const villages = await this.villageService.findVillages();
    return {
      total_diselamatkan: sum(rows),
      per_dusun: villages.map((v) => ({
        dusun: v.nama,
        kk: v.kk,
        diselamatkan: sum(rows.filter((r) => r.dusun === v.nama)),
      })),
      per_pelapor: [...new Set(rows.map((r) => r.pelapor).filter(Boolean))].map((pelapor) => ({
        pelapor,
        diselamatkan: sum(rows.filter((r) => r.pelapor === pelapor)),
      })),
    };
  }

  /** Koreksi laporan yang salah hitung. */
  async remove(id: number) {
    const { affected } = await this.repo.delete(id);
    if (!affected) throw new NotFoundException('Laporan tidak ditemukan');
    return { ok: true };
  }
}
