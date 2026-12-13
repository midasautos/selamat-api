import { Auth } from '../auth/auth.guard';
import { Controller, Get } from '@nestjs/common';
import { PriorityService } from './priority.service';

@Controller('api')
export class PriorityController {
  constructor(private readonly priority: PriorityService) {}

  @Get('priority')
  @Auth()
  priorityList() {
    return this.priority.computePriority();
  }

  @Get('dashboard')
  @Auth()
  dashboard() {
    return this.priority.getDashboard();
  }
}
