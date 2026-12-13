import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { Auth } from './auth.guard';
import { AuthService } from './auth.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';

@Controller('api')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('auth/login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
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
