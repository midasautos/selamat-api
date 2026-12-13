import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { seedIfEmpty } from '../database/seed';
import { MagmaService } from '../magma/magma.service';
import { CreateShelterDto } from './dto/create-shelter.dto';
import { Shelter } from './entities/shelter.entity';

@Injectable()
export class ShelterService implements OnModuleInit {
  private readonly logger = new Logger(ShelterService.name);

  constructor(
    @InjectRepository(Shelter) private readonly shelters: Repository<Shelter>,
    private readonly magma: MagmaService,
  ) {}

  async onModuleInit() {
    // Isi di_luar_krb di file contoh tidak dipercaya; MAGMA yang menentukan.
    await seedIfEmpty(this.shelters, 'posko', { di_luar_krb: null });
    // Termasuk yang dulu gagal dicek: dicoba lagi setiap server start.
    for (const p of await this.shelters.findBy({ di_luar_krb: IsNull() })) {
      await this.shelters.update(p.id, { di_luar_krb: await this.outsideKrb(p.lat, p.lng) });
    }
  }

  findAll() {
    return this.shelters.find();
  }

  async create(dto: CreateShelterDto) {
    return this.shelters.save({
      id: randomUUID(),
      nama: dto.nama,
      lat: dto.lat,
      lng: dto.lng,
      kapasitas: dto.kapasitas ?? 0,
      di_luar_krb: await this.outsideKrb(dto.lat, dto.lng),
    });
  }

  async remove(id: string) {
    const { affected } = await this.shelters.delete(id);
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
