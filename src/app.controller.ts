import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return {
      ok: true,
      endpoints: [
        '/api/health',
        '/api/status',
        '/api/status-date',
        '/api/volcano/SMR/var',
        '/api/ven/latest',
        '/api/vona/latest',
        '/api/geohazard?lat=-8.1&lng=113.0',
        '/api/priority',
        '/api/shelter',
        'POST /api/shelter',
        'DELETE /api/shelter/:id',
        '/api/village',
        '/api/bottleneck',
        '/api/dashboard',
        '/api/route?from=-8.17,112.96&to=-8.185,112.985',
        'POST /api/roadblock',
        'GET /api/roadblock',
        'DELETE /api/roadblock/:id',
        'POST /api/auth/login',
        'GET /api/auth/me',
        'POST /api/user',
        'GET /api/user',
        'GET /api/confirm/summary',
        'DELETE /api/confirm/:id',
        'POST /api/confirm',
        'GET /api/confirm',
        '/api/magma/*',
      ],
    };
  }

  @Get('api/health')
  health() {
    return { ok: true, db: true };
  }
}
