import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Aksi petugas wajib header `x-officer-key` kalau OFFICER_KEY diisi di .env. */
@Injectable()
export class OfficerGuard implements CanActivate {
  private readonly key: string;

  constructor(config: ConfigService) {
    this.key = config.get<string>('OFFICER_KEY') || '';
    if (!this.key) new Logger(OfficerGuard.name).warn('OFFICER_KEY kosong: aksi petugas terbuka untuk siapa pun');
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.key) return true;
    if (context.switchToHttp().getRequest().headers['x-officer-key'] === this.key) return true;
    throw new UnauthorizedException('x-officer-key salah atau kosong');
  }
}
