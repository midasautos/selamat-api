import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { OfficerGuard } from '../common/officer.guard';
import { CreatePoskoDto } from './dto/create-posko.dto';
import { PoskoService } from './posko.service';

@Controller('api/posko')
export class PoskoController {
  constructor(private readonly posko: PoskoService) {}

  @Get()
  findAll() {
    return this.posko.findAll();
  }

  @Post()
  @UseGuards(OfficerGuard)
  create(@Body() dto: CreatePoskoDto) {
    return this.posko.create(dto);
  }

  @Delete(':id')
  @UseGuards(OfficerGuard)
  remove(@Param('id') id: string) {
    return this.posko.remove(id);
  }
}
