import { applyDecorators, CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Role, User } from './entities/user.entity';

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: Role;
}

export const COOKIE = 'pandu_session';

/** Sesi dari cookie HttpOnly (frontend) atau header Bearer (Apidog, curl). */
export async function readUser(req: any, jwt: JwtService, db: DataSource): Promise<AuthUser | undefined> {
  const [type, bearer] = String(req.headers.authorization || '').split(' ');
  const cookie = String(req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`))?.[1];
  const token = type === 'Bearer' ? bearer : cookie;
  if (!token) return undefined;
  try {
    const user = await jwt.verifyAsync<AuthUser>(token);
    // Akun yang dinonaktifkan operator langsung kehilangan sesinya.
    const account = await db.getRepository(User).findOneBy({ id: user.id });
    return account && account.state !== 'nonaktif' ? user : undefined;
  } catch {
    return undefined;
  }
}

export function requireRole(user: AuthUser | undefined, roles: Role[]) {
  if (!user) throw new UnauthorizedException('Sesi habis. Silakan masuk lagi.');
  if (roles.length && !roles.includes(user.role)) throw new ForbiddenException(`Khusus ${roles.join(' / ')}`);
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector, private readonly db: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    req.user = await readUser(req, this.jwt, this.db);
    requireRole(req.user, this.reflector.get<Role[]>('roles', context.getHandler()));
    return true;
  }
}

/** `@Auth()` = wajib login; `@Auth('operator')` = wajib login dengan role itu. */
export const Auth = (...roles: Role[]) => applyDecorators(SetMetadata('roles', roles), UseGuards(AuthGuard));
