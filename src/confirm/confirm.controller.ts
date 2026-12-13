import { Body, Controller, Get, Post } from '@nestjs/common';
import { ConfirmService } from './confirm.service';
import { CreateConfirmationDto } from './dto/create-confirmation.dto';

@Controller('api/confirm')
export class ConfirmController {
  constructor(private readonly confirm: ConfirmService) {}

  @Post()
  create(@Body() dto: CreateConfirmationDto) {
    return this.confirm.create(dto);
  }

  @Get()
  findAll() {
    return this.confirm.findAll();
  }
}
