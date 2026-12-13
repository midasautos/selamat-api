import { BadRequestException, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RouteService } from '../route/route.service';
import { CreateRoadblockDto } from './dto/create-roadblock.dto';
import { Roadblock } from './entities/roadblock.entity';

@Injectable()
export class RoadblockService {
  constructor(
    @InjectRepository(Roadblock) private readonly repo: Repository<Roadblock>,
    private readonly routeService: RouteService,
  ) {}

  async create({ lat, lng, note, from, to }: CreateRoadblockDto) {
    if (!this.routeService.isOnRoad({ lat, lng })) {
      throw new BadRequestException('Titik halangan tidak berada di jalan');
    }
    const roadblock = await this.repo.save({ lat, lng, note: note || null });
    if (!from) return { roadblock, route: null };

    // Laporan sudah tersimpan; gagal mencari rute baru tidak boleh membatalkannya.
    try {
      return { roadblock, route: await this.routeService.getRoute({ from, to }) };
    } catch (e) {
      if (!(e instanceof HttpException)) throw e;
      return { roadblock, route: null, message: e.message };
    }
  }

  findAll() {
    return this.repo.find({ order: { id: 'DESC' } });
  }

  async remove(id: number) {
    const { affected } = await this.repo.delete(id);
    if (!affected) throw new NotFoundException('Halangan tidak ditemukan');
    return { ok: true };
  }
}
