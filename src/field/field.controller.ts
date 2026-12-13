import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import { Response } from 'express';
import { Auth, AuthUser } from '../auth/auth.guard';
import { now } from '../common/area';
import { sync } from '../common/sync';
import { AccountPatchDto, AckDto, AssignmentDto, EventDto, InstructionDto, SettingsDto, StatusDto } from './field.dto';
import { FieldService } from './field.service';

type Authed = { user: AuthUser };

/** Penugasan, instruksi, catatan lapangan, akun petugas, log, dan pengaturan. */
@Controller('api')
export class FieldController {
  constructor(private readonly field: FieldService) {}

  @Post('evacuation/events')
  @Auth()
  addEvent(@Body() dto: EventDto, @Req() req: Authed) {
    return this.field.addEvent(dto, req.user);
  }

  @Get('evacuation/events')
  @Auth()
  async events(@Query('since') since: string, @Req() req: Authed, @Res({ passthrough: true }) res: Response) {
    const at = now(); // dicatat sebelum membaca, supaya tulisan di sela-selanya tidak terlewat
    return sync(res, await this.field.listEvents(req.user), (e) => e.serverAt, since, [], at);
  }

  @Put('locations/:id/status')
  @Auth()
  setStatus(@Param('id') id: string, @Body() dto: StatusDto, @Req() req: Authed) {
    return this.field.setStatus(id, dto, req.user);
  }

  @Get('locations/status')
  @Auth()
  async statuses(@Query('since') since: string, @Req() req: Authed, @Res({ passthrough: true }) res: Response) {
    const at = now();
    return sync(res, await this.field.listStatuses(req.user), (s) => s.updatedAt, since, [], at);
  }

  @Get('assignments')
  @Auth()
  async assignments(@Query('since') since: string, @Req() req: Authed, @Res({ passthrough: true }) res: Response) {
    const at = now();
    return sync(res, await this.field.listAssignments(req.user), (a) => a.ackAt ?? a.sentAt, since, [], at);
  }

  @Post('assignments')
  @Auth('operator')
  assign(@Body() dto: AssignmentDto, @Req() req: Authed) {
    return this.field.assign(dto, req.user);
  }

  @Post('assignments/:id/ack')
  @Auth('petugas')
  ackAssignment(@Param('id') id: string, @Body() dto: AckDto, @Req() req: Authed) {
    return this.field.ackAssignment(id, dto.state, req.user);
  }

  @Get('instructions')
  @Auth()
  async instructions(@Query('since') since: string, @Req() req: Authed, @Res({ passthrough: true }) res: Response) {
    const at = now();
    return sync(res, await this.field.listInstructions(req.user), (i) => i.changedAt, since, [], at);
  }

  @Post('instructions')
  @Auth('operator')
  instruct(@Body() dto: InstructionDto, @Req() req: Authed) {
    return this.field.instruct(dto, req.user);
  }

  @Post('instructions/:id/ack')
  @Auth('petugas')
  ackInstruction(@Param('id') id: string, @Body() dto: AckDto, @Req() req: Authed) {
    return this.field.ackInstruction(id, dto.state, req.user);
  }

  @Get('accounts')
  @Auth('operator')
  accounts() {
    return this.field.accounts();
  }

  @Patch('accounts/:userId')
  @Auth('operator')
  updateAccount(@Param('userId') userId: string, @Body() dto: AccountPatchDto, @Req() req: Authed) {
    return this.field.updateAccount(userId, dto, req.user);
  }

  @Get('presence')
  @Auth('operator')
  presence() {
    return this.field.presence();
  }

  @Post('presence/heartbeat')
  @HttpCode(204)
  @Auth()
  heartbeat(@Req() req: Authed) {
    return this.field.heartbeat(req.user);
  }

  @Get('audit')
  @Auth('operator')
  audit(@Query('page') page: string, @Query('q') q: string) {
    return this.field.auditLog(Math.max(1, Math.floor(Number(page)) || 1), String(q ?? ''));
  }

  @Get('settings')
  @Auth('operator')
  settings() {
    return this.field.getSettings();
  }

  @Put('settings')
  @Auth('operator')
  saveSettings(@Body() dto: SettingsDto, @Req() req: Authed) {
    return this.field.saveSettings(dto, req.user);
  }
}
