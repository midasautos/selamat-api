import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { seedIfEmpty } from '../database/seed';
import { MagmaService } from '../magma/magma.service';
import { CreatePoskoDto } from './dto/create-posko.dto';
import { Posko } from './entities/posko.entity';

@Injectable()
export class PoskoService implements OnModuleInit {
  private readonly logger = new Logger(PoskoService.name);

  constructor(
    @InjectRepository(Posko) private readonly posko: Repository<Posko>,
    private readonly magma: MagmaService,
  ) {}

  async onModuleInit() {
    // Isi di_luar_krb di file contoh tidak dipercaya; MAGMA yang menentukan.
    await seedIfEmpty(this.posko, 'posko', { di_luar_krb: null });
    // Termasuk yang dulu gagal dicek: dicoba lagi setiap server start.
    for (const p of await this.posko.findBy({ di_luar_krb: IsNull() })) {
      await this.posko.update(p.id, { di_luar_krb: await this.outsideKrb(p.lat, p.lng) });
    }
  }

  findAll() {
    return this.posko.find();
  }

  async create(dto: CreatePoskoDto) {
    return this.posko.save({
      id: randomUUID(),
      nama: dto.nama,
      lat: dto.lat,
      lng: dto.lng,
      kapasitas: dto.kapasitas ?? 0,
      di_luar_krb: await this.outsideKrb(dto.lat, dto.lng),
    });
  }

  async remove(id: string) {
    const { affected } = await this.posko.delete(id);
    if (!affected) throw new NotFoundException('Posko tidak ditemukan');
    return { ok: true };
  }

  private async outsideKrb(lat: number, lng: number): Promise<boolean | null> {
    try {
      const r = await this.magma.get(`/api/public/geohazard/my-location?lat=${lat}&lng=${lng}`);
      return r?.success ? !r.data.volcano : null;
    } catch (e) {
      this.logger.warn('Cek KRB gagal: ' + (e as Error).message);
      return null;
    }
  }
}
