import { applyDecorators, CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from './entities/user.entity';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const [type, token] = String(req.headers.authorization || '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Belum login');
    try {
      req.user = await this.jwt.verifyAsync<AuthUser>(token);
    } catch {
      throw new UnauthorizedException('Sesi tidak valid atau habis, login lagi');
    }
    const roles = this.reflector.get<Role[]>('roles', context.getHandler());
    if (roles.length && !roles.includes(req.user.role)) {
      throw new ForbiddenException(`Khusus ${roles.join(' / ')}`);
    }
    return true;
  }
}

/** `@Auth()` = wajib login; `@Auth('operator')` = wajib login dengan role itu. */
export const Auth = (...roles: Role[]) => applyDecorators(SetMetadata('roles', roles), UseGuards(AuthGuard));
