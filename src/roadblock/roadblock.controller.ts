import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { OfficerGuard } from '../common/officer.guard';
import { CreateRoadblockDto } from './dto/create-roadblock.dto';
import { RoadblockService } from './roadblock.service';

@Controller('api/roadblock')
export class RoadblockController {
  constructor(private readonly roadblock: RoadblockService) {}

  @Get()
  findAll() {
    return this.roadblock.findAll();
  }

  /** Terbuka untuk warga; hanya petugas yang bisa mencabut. */
  @Post()
  create(@Body() dto: CreateRoadblockDto) {
    return this.roadblock.create(dto);
  }

  @Delete(':id')
  @UseGuards(OfficerGuard)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.roadblock.remove(id);
  }
}
