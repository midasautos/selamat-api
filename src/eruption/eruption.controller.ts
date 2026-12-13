import { Body, Controller, Delete, Post, Req } from '@nestjs/common';
import { Auth, AuthUser } from '../auth/auth.guard';
import { CreateEruptionDto } from './dto/create-eruption.dto';
import { EruptionService } from './eruption.service';

@Controller('api/eruption')
export class EruptionController {
  constructor(private readonly eruption: EruptionService) {}

  @Post()
  @Auth('operator')
  declare(@Body() dto: CreateEruptionDto, @Req() req: { user: AuthUser }) {
    return this.eruption.declare(dto, req.user.username);
  }

  @Delete()
  @Auth('operator')
  stop() {
    return this.eruption.stop();
  }
}
