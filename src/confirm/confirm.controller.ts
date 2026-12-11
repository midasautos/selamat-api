import { Body, Controller, Get, Post } from '@nestjs/common';
import { ConfirmService } from './confirm.service';

@Controller('api/confirm')
export class ConfirmController {
  constructor(private readonly confirm: ConfirmService) {}

  @Post()
  create(@Body() body: { dusun?: string; status?: string; note?: string }) {
    return this.confirm.create(body.dusun, body.status, body.note);
  }

  @Get()
  findAll() {
    return this.confirm.findAll();
  }
}
