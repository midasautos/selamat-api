import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { MagmaService } from './magma.service';

@Controller('api')
export class MagmaController {
  constructor(private readonly magma: MagmaService) {}

  private async safe(fn: () => Promise<any>) {
    try {
      return await fn();
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  @Get('status')
  status() {
    return this.safe(() => this.magma.get('/api/v2/volcano/list/status'));
  }

  @Get('status-date')
  statusDate() {
    return this.safe(() => this.magma.get('/api/v2/volcano/list/status-date'));
  }

  @Get('volcano/:code/var')
  varReport(@Param('code') code: string) {
    return this.safe(() =>
      this.magma.get(`/api/v2/volcano/var/${encodeURIComponent(code)}`),
    );
  }

  @Get('ven/latest')
  venLatest() {
    return this.safe(() => this.magma.get('/api/v2/volcano/ven/latest'));
  }

  @Get('vona/latest')
  vonaLatest() {
    return this.safe(() => this.magma.get('/api/v2/volcano/vona/latest'));
  }

  @Get('geohazard')
  geohazard(@Query('lat') lat: string, @Query('lng') lng: string) {
    if (!lat || !lng) {
      return { error: 'lat & lng wajib' };
    }
    return this.safe(() =>
      this.magma.get(
        `/api/public/geohazard/my-location?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      ),
    );
  }

  @Get('magma/*')
  proxy(@Req() req: Request) {
    const path = req.path.replace('/api/magma', '');
    return this.safe(() => this.magma.get(path));
  }
}
