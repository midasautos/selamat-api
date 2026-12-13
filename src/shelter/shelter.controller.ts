import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { OfficerGuard } from '../common/officer.guard';
import { CreateShelterDto } from './dto/create-shelter.dto';
import { ShelterService } from './shelter.service';

@Controller('api/shelter')
export class ShelterController {
  constructor(private readonly shelter: ShelterService) {}

  @Get()
  findAll() {
    return this.shelter.findAll();
  }

  @Post()
  @UseGuards(OfficerGuard)
  create(@Body() dto: CreateShelterDto) {
    return this.shelter.create(dto);
  }

  @Delete(':id')
  @UseGuards(OfficerGuard)
  remove(@Param('id') id: string) {
    return this.shelter.remove(id);
  }
}
