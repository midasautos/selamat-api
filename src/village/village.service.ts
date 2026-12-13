import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { seedIfEmpty } from '../database/seed';
import { Bottleneck } from './entities/bottleneck.entity';
import { Village } from './entities/village.entity';

@Injectable()
export class VillageService implements OnModuleInit {
  constructor(
    @InjectRepository(Village) private readonly villages: Repository<Village>,
    @InjectRepository(Bottleneck) private readonly bottlenecks: Repository<Bottleneck>,
  ) {}

  async onModuleInit() {
    await seedIfEmpty(this.villages, 'dusun');
    await seedIfEmpty(this.bottlenecks, 'bottleneck');
  }

  findVillages() {
    return this.villages.find();
  }

  findBottlenecks() {
    return this.bottlenecks.find();
  }
}
