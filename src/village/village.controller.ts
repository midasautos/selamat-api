import { Auth } from '../auth/auth.guard';
import { Controller, Get } from '@nestjs/common';
import { VillageService } from './village.service';

@Controller('api')
export class VillageController {
  constructor(private readonly villageService: VillageService) {}

  @Get('village')
  @Auth()
  villages() {
    return this.villageService.findVillages();
  }

  @Get('bottleneck')
  bottlenecks() {
    return this.villageService.findBottlenecks();
  }
}
