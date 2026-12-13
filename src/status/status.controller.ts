import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { StatusService } from './status.service';

const TEMPLATES = [
  { id: 'kenaikan-status', title: 'Kenaikan status', body: 'Informasi untuk warga: status Gunung Semeru berubah. Tetap tenang dan ikuti arahan petugas.' },
  { id: 'evakuasi-dimulai', title: 'Evakuasi dimulai', body: 'Evakuasi dimulai di [Nama Desa]. Segera menuju [Nama Posko] lewat jalur yang ditunjukkan petugas.' },
  { id: 'update-progres', title: 'Update progres', body: 'Perkembangan evakuasi [Nama Desa]: [n] jiwa sudah dievakuasi.' },
  { id: 'abu-vulkanik', title: 'Himbauan abu vulkanik', body: 'Gunakan masker atau kain penutup hidung dan mulut, lindungi mata, dan kurangi berada di luar rumah.' },
];

@Controller('api')
export class StatusController {
  constructor(private readonly service: StatusService) {}

  @Get('status')
  status() {
    return this.service.volcanoStatus();
  }

  // res.json dipakai supaya `null` tetap terkirim sebagai JSON, bukan badan kosong.
  @Get('impact-estimate')
  async estimate(@Query('area') area: string, @Res() res: Response) {
    res.json(await this.service.impactEstimate(String(area ?? '')));
  }

  @Get('message-templates')
  templates() {
    return TEMPLATES;
  }
}
