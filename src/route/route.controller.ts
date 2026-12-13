import { Controller, Get, Query } from '@nestjs/common';
import { RouteQueryDto } from './dto/route-query.dto';
import { RouteService } from './route.service';

@Controller('api/route')
export class RouteController {
  constructor(private readonly routeService: RouteService) {}

  @Get()
  route(@Query() query: RouteQueryDto) {
    return this.routeService.getRoute(query);
  }
}
