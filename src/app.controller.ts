import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return {
      ok: true,
      endpoints: [
        'GET /api/health',
        'GET /api/status',
        'GET /api/impact-estimate?area=desa-1',
        'GET /api/shelters',
        'GET /api/message-templates',
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'GET /api/auth/me',
        'GET|POST /api/user',
        'GET|POST /api/points',
        'POST /api/points/proposals',
        'PATCH /api/points/:id',
        'POST /api/points/:id/verify',
        'POST /api/points/:id/archive',
        'POST /api/reports',
        'POST /api/reports/status',
        'GET /api/posts',
        'PUT /api/posts/:id',
        'GET|POST /api/evacuation/locations',
        'PATCH /api/evacuation/locations/:id',
        'GET|POST /api/evacuation/entries',
        'GET|POST /api/evacuation/events',
        'PUT /api/locations/:id/status',
        'GET /api/locations/status',
        'GET|POST /api/assignments',
        'POST /api/assignments/:id/ack',
        'GET|POST /api/instructions',
        'POST /api/instructions/:id/ack',
        'GET /api/accounts',
        'PATCH /api/accounts/:userId',
        'GET /api/presence',
        'POST /api/presence/heartbeat',
        'GET /api/audit?page=&q=',
        'GET|PUT /api/settings',
        'GET /api/stream',
        'GET /api/facilities',
        'PATCH /api/facilities/:id',
        'POST|DELETE /api/eruption',
        'GET /api/route?from=lat,lng&to=lat,lng',
        'GET /api/status-date',
        'GET /api/volcano/SMR/var',
        'GET /api/ven/latest',
        'GET /api/vona/latest',
        'GET /api/geohazard?lat=&lng=',
        'GET /api/magma/*',
      ],
    };
  }

  @Get('api/health')
  health() {
    return { ok: true, db: true };
  }
}
