import { Controller, Get } from '@nestjs/common';
import { PriorityService } from './priority.service';

@Controller('api')
export class PriorityController {
  constructor(private readonly priority: PriorityService) {}

  @Get('priority')
  priorityList() {
    return this.priority.computePriority();
  }

  @Get('dashboard')
  dashboard() {
    return this.priority.getDashboard();
  }
}
