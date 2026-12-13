import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { Auth } from '../auth/auth.guard';
import { ConfirmService } from './confirm.service';
import { CreateConfirmationDto } from './dto/create-confirmation.dto';

@Controller('api/confirm')
export class ConfirmController {
  constructor(private readonly confirm: ConfirmService) {}

  @Post()
  @Auth('rescuer', 'operator')
  create(@Body() dto: CreateConfirmationDto, @Req() req: any) {
    return this.confirm.create(dto, req.user.username);
  }

  @Get()
  @Auth()
  findAll() {
    return this.confirm.findAll();
  }

  @Get('summary')
  @Auth()
  summary() {
    return this.confirm.summary();
  }

  @Delete(':id')
  @Auth('operator')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.confirm.remove(id);
  }
}
