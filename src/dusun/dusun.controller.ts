import { Controller, Get } from '@nestjs/common';
import { DusunService } from './dusun.service';

@Controller('api')
export class DusunController {
  constructor(private readonly dusunService: DusunService) {}

  @Get('dusun')
  dusun() {
    return this.dusunService.findDusun();
  }

  @Get('bottleneck')
  bottleneck() {
    return this.dusunService.findBottleneck();
  }
}
