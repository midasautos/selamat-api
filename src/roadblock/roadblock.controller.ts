import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { Auth } from '../auth/auth.guard';
import { CreateRoadblockDto } from './dto/create-roadblock.dto';
import { RoadblockService } from './roadblock.service';

@Controller('api/roadblock')
export class RoadblockController {
  constructor(private readonly roadblock: RoadblockService) {}

  @Get()
  findAll() {
    return this.roadblock.findAll();
  }

  /** Terbuka untuk warga; hanya petugas yang login bisa mencabut. */
  @Post()
  create(@Body() dto: CreateRoadblockDto) {
    return this.roadblock.create(dto);
  }

  @Delete(':id')
  @Auth()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.roadblock.remove(id);
  }
}
