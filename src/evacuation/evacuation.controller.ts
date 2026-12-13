import { Body, Controller, Get, HttpCode, Param, Patch, Post, Req } from '@nestjs/common';
import { Auth, AuthUser } from '../auth/auth.guard';
import { CreateEntryDto, CreateLocationDto, SetTotalDto } from './dto/evacuation.dto';
import { EvacuationService } from './evacuation.service';

@Controller('api/evacuation')
export class EvacuationController {
  constructor(private readonly evacuation: EvacuationService) {}

  @Get('locations')
  @Auth()
  locations() {
    return this.evacuation.findLocations();
  }

  @Post('locations')
  @Auth()
  addLocation(@Body() dto: CreateLocationDto) {
    return this.evacuation.addLocation(dto);
  }

  @Patch('locations/:id')
  @Auth()
  @HttpCode(204)
  setTotal(@Param('id') id: string, @Body() dto: SetTotalDto) {
    return this.evacuation.setTotal(id, dto.estimatedTotal);
  }

  @Get('entries')
  @Auth()
  entries() {
    return this.evacuation.findEntries();
  }

  @Post('entries')
  @Auth()
  addEntry(@Body() dto: CreateEntryDto, @Req() req: { user: AuthUser }) {
    return this.evacuation.addEntry(dto, req.user);
  }
}
