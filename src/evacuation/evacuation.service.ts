import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../auth/auth.guard';
import { compact } from '../common/area';
import { CreateEntryDto, CreateLocationDto } from './dto/evacuation.dto';
import { EvacuationEntry, EvacuationLocation } from './entities/evacuation.entity';

const asEntry = (e: EvacuationEntry) => compact({ ...e, syncStatus: 'synced' });

@Injectable()
export class EvacuationService {
  constructor(
    @InjectRepository(EvacuationLocation) private readonly locations: Repository<EvacuationLocation>,
    @InjectRepository(EvacuationEntry) private readonly entries: Repository<EvacuationEntry>,
  ) {}

  findLocations() {
    return this.locations.find();
  }

  /** Idempoten menurut id: kiriman ulang dari antrean offline tidak menggandakan. */
  async addLocation({ id, name, krb, estimatedTotal }: CreateLocationDto) {
    const existing = await this.locations.findOneBy({ id });
    if (existing) return existing;
    if (!name.trim()) throw new UnprocessableEntityException('Nama desa wajib diisi.');
    return this.locations.save({ id, name: name.trim(), krb, estimatedTotal });
  }

  async setTotal(id: string, estimatedTotal: number) {
    const { affected } = await this.locations.update({ id }, { estimatedTotal });
    if (affected === 0) throw new UnprocessableEntityException('Desa tidak ditemukan.');
  }

  async findEntries() {
    return (await this.entries.find({ order: { createdAt: 'ASC' } })).map(asEntry);
  }

  async addEntry(dto: CreateEntryDto, actor: AuthUser) {
    const existing = await this.entries.findOneBy({ id: dto.id });
    if (existing) return asEntry(existing);
    if (!(await this.locations.findOneBy({ id: dto.locationId }))) {
      throw new UnprocessableEntityException('Desa tidak ditemukan.');
    }
    return asEntry(await this.entries.save({ ...dto, kind: dto.kind ?? null, officer: actor.name }));
  }
}
