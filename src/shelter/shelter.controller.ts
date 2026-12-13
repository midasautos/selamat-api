import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { Auth } from '../auth/auth.guard';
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
  @Auth()
  create(@Body() dto: CreateShelterDto) {
    return this.shelter.create(dto);
  }

  @Delete(':id')
  @Auth()
  remove(@Param('id') id: string) {
    return this.shelter.remove(id);
  }
}
