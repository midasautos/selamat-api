import { Controller, Get, Query } from '@nestjs/common';
import { PriorityService } from './priority.service';

@Controller('api')
export class PriorityController {
  constructor(private readonly priority: PriorityService) {}

  @Get('dusun')
  dusun() {
    return this.priority.getDusun();
  }

  @Get('posko')
  posko() {
    return this.priority.getPosko();
  }

  @Get('bottleneck')
  bottleneck() {
    return this.priority.getBottleneck();
  }

  @Get('priority')
  priorityList() {
    return this.priority.computePriority();
  }

  @Get('dashboard')
  dashboard() {
    return this.priority.getDashboard();
  }

  @Get('route')
  route(@Query('from') from: string, @Query('to') to: string) {
    if (!from || !to) return { error: 'from & to wajib (lat,lng)' };
    return this.priority.getRoute(from, to);
  }
}
