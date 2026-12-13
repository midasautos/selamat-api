import { Body, Controller, Get, HttpCode, Ip, Param, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { Auth, AuthUser, readUser, requireRole } from '../auth/auth.guard';
import { now } from '../common/area';
import { sync } from '../common/sync';
import { ArchivePointDto, CitizenReportDto, CreatePointDto, ProposalDto, ReportStatusDto, SavePostDto, UpdatePointDto, VerifyPointDto } from './dto/point.dto';
import { Viewer } from './point.rules';
import { PointsService } from './points.service';

@Controller('api')
export class PointsController {
  constructor(private readonly points: PointsService, private readonly jwt: JwtService, private readonly db: DataSource) {}

  /** `view` hanya meminta tampilan; hak aksesnya diperiksa terhadap sesi. */
  @Get('points')
  async list(
    @Query('view') view: string,
    @Query('since') since: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const viewer: Viewer = view === 'operator' || view === 'petugas' ? view : 'warga';
    const user = await readUser(req, this.jwt, this.db);
    if (viewer !== 'warga') requireRole(user, viewer === 'operator' ? ['operator'] : []);
    const at = now(); // dicatat sebelum membaca, supaya tulisan di sela-selanya tidak terlewat
    const { items, removedIds } = await this.points.list(viewer, user?.username, since);
    return sync(res, items, (p) => p.updatedAt!, since, removedIds, at);
  }

  /** Petugas tidak menambah titik; mereka hanya mengusulkan perubahan lewat /points/proposals. */
  @Post('points')
  @Auth('operator')
  create(@Body() dto: CreatePointDto, @Req() req: { user: AuthUser }) {
    return this.points.create(dto, req.user);
  }

  @Post('points/proposals')
  @Auth('petugas')
  propose(@Body() dto: ProposalDto, @Req() req: { user: AuthUser }) {
    return this.points.propose(dto, req.user);
  }

  @Patch('points/:id')
  @Auth()
  update(@Param('id') id: string, @Body() dto: UpdatePointDto, @Req() req: { user: AuthUser }) {
    return this.points.update(id, dto.patch, dto.ifVersion, req.user);
  }

  @Post('points/:id/verify')
  @Auth('operator')
  verify(@Param('id') id: string, @Body() dto: VerifyPointDto, @Req() req: { user: AuthUser }) {
    return this.points.verify(id, dto, req.user);
  }

  @Post('points/:id/archive')
  @Auth('operator')
  archive(@Param('id') id: string, @Body() dto: ArchivePointDto, @Req() req: { user: AuthUser }) {
    return this.points.archive(id, dto.ifVersion, req.user);
  }

  @Post('reports')
  report(@Body() dto: CitizenReportDto, @Ip() ip: string) {
    return this.points.report(dto, ip);
  }

  @Post('reports/status')
  @HttpCode(200)
  receipts(@Body() dto: ReportStatusDto) {
    return this.points.receipts(dto.localIds);
  }

  @Get('shelters')
  shelters() {
    return this.points.shelters();
  }

  @Get('posts')
  @Auth()
  posts() {
    return this.points.posts();
  }

  @Put('posts/:id')
  @Auth()
  savePost(@Param('id') id: string, @Body() dto: SavePostDto, @Req() req: { user: AuthUser }) {
    if (id.length > 80) id = id.slice(0, 80);
    return this.points.savePost(id, dto, req.user);
  }
}
