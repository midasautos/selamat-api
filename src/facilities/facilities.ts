import { Body, Controller, Get, Injectable, Module, OnModuleInit, Param, Patch, Req, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsIn, IsISO8601 } from 'class-validator';
import { Repository } from 'typeorm';
import { Auth, AuthUser } from '../auth/auth.guard';
import { compact } from '../common/area';
import { Facility, FACILITY_STATUS, FacilityStatus } from './entities/facility.entity';

export class UpdateFacilityDto {
  @IsIn(FACILITY_STATUS)
  status: FacilityStatus;

  @IsISO8601()
  changedAt: string;
}

// Sama dengan data contoh mock frontend. BUKAN data resmi.
const SEED = [
  { id: 'fas-1', name: '[Nama Puskesmas]', type: 'faskes', lat: -8.214, lng: 112.945 },
  { id: 'fas-2', name: '[Nama Sekolah]', type: 'sekolah', lat: -8.199, lng: 113.02 },
  { id: 'fas-3', name: '[Nama Titik Kumpul]', type: 'titik-kumpul', lat: -8.22, lng: 113.09 },
];

@Injectable()
export class FacilitiesService implements OnModuleInit {
  constructor(@InjectRepository(Facility) private readonly repo: Repository<Facility>) {}

  async onModuleInit() {
    if (!(await this.repo.count())) await this.repo.save(SEED.map((f) => ({ ...f, status: 'belum-dicek' as const })));
  }

  async findAll() {
    return (await this.repo.find({ order: { id: 'ASC' } })).map(compact);
  }

  async update(id: string, { status, changedAt }: UpdateFacilityDto, actor: AuthUser) {
    const facility = await this.repo.findOneBy({ id });
    if (!facility) throw new UnprocessableEntityException('Lokasi tidak ditemukan.');
    return compact(await this.repo.save({ ...facility, status, updatedAt: changedAt, updatedBy: actor.name }));
  }
}

@Controller('api/facilities')
export class FacilitiesController {
  constructor(private readonly facilities: FacilitiesService) {}

  @Get()
  @Auth()
  findAll() {
    return this.facilities.findAll();
  }

  @Patch(':id')
  @Auth()
  update(@Param('id') id: string, @Body() dto: UpdateFacilityDto, @Req() req: { user: AuthUser }) {
    return this.facilities.update(id, dto, req.user);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Facility])],
  controllers: [FacilitiesController],
  providers: [FacilitiesService],
})
export class FacilitiesModule {}
