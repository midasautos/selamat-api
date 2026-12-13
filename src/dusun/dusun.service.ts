import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { seedIfEmpty } from '../database/seed';
import { Bottleneck } from './entities/bottleneck.entity';
import { Dusun } from './entities/dusun.entity';

@Injectable()
export class DusunService implements OnModuleInit {
  constructor(
    @InjectRepository(Dusun) private readonly dusun: Repository<Dusun>,
    @InjectRepository(Bottleneck) private readonly bottleneck: Repository<Bottleneck>,
  ) {}

  async onModuleInit() {
    await seedIfEmpty(this.dusun, 'dusun');
    await seedIfEmpty(this.bottleneck, 'bottleneck');
  }

  findDusun() {
    return this.dusun.find();
  }

  findBottleneck() {
    return this.bottleneck.find();
  }
}
