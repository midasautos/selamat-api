import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { now } from '../common/area';
import { CreateEruptionDto } from './dto/create-eruption.dto';
import { Eruption } from './entities/eruption.entity';

@Injectable()
export class EruptionService {
  constructor(@InjectRepository(Eruption) private readonly eruptions: Repository<Eruption>) {}

  active() {
    return this.eruptions.findOne({ where: { ended_at: IsNull() }, order: { id: 'DESC' } });
  }

  async declare({ started_at, note }: CreateEruptionDto, username: string) {
    await this.end();
    return this.eruptions.save({
      started_at: started_at ? new Date(started_at).toISOString() : now(),
      ended_at: null,
      note: note ?? null,
      created_by: username,
    });
  }

  async stop() {
    if (!(await this.end())) throw new NotFoundException('Tidak ada erupsi yang sedang aktif');
    return { ok: true };
  }

  private async end() {
    return (await this.eruptions.update({ ended_at: IsNull() }, { ended_at: now() })).affected;
  }
}
