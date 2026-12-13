import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { Auth, COOKIE } from './auth.guard';
import { AuthService, SESSION_MS } from './auth.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';

@Controller('api')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Token hanya dikirim sebagai cookie HttpOnly, tidak pernah ke JavaScript. */
  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { token, session } = await this.auth.login(dto);
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api', maxAge: SESSION_MS });
    return session;
  }

  @Post('auth/logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, { path: '/api' });
  }

  @Get('auth/me')
  @Auth()
  me(@Req() req: any) {
    const { id, username, role } = req.user;
    return { id, username, role };
  }

  @Post('user')
  @Auth('operator')
  create(@Body() dto: CreateUserDto) {
    return this.auth.create(dto);
  }

  @Get('user')
  @Auth('operator')
  findAll() {
    return this.auth.findAll();
  }
}
