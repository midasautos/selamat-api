import { Controller, Get } from '@nestjs/common';
import { VillageService } from './village.service';

@Controller('api')
export class VillageController {
  constructor(private readonly villageService: VillageService) {}

  @Get('village')
  villages() {
    return this.villageService.findVillages();
  }

  @Get('bottleneck')
  bottlenecks() {
    return this.villageService.findBottlenecks();
  }
}
