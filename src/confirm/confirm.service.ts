import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateConfirmationDto } from './dto/create-confirmation.dto';
import { Confirmation } from './entities/confirmation.entity';

@Injectable()
export class ConfirmService {
  constructor(@InjectRepository(Confirmation) private readonly repo: Repository<Confirmation>) {}

  async create(dto: CreateConfirmationDto) {
    const row = await this.repo.save({ dusun: dto.dusun, status: dto.status, note: dto.note || null });
    return { ok: true, id: row.id };
  }

  findAll() {
    return this.repo.find({ order: { id: 'DESC' }, take: 200 });
  }
}
