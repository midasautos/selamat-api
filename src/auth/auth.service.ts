import { ConflictException, HttpException, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { User } from './entities/user.entity';
import { hashPassword, verifyPassword } from './password';

const MAX_FAILS = 5;
const LOCK_MS = 5 * 60_000;

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  // shortcut: hitungan gagal login di memori satu server; pindahkan ke database kalau server lebih dari satu.
  private readonly fails = new Map<string, { count: number; until: number }>();

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Akun operator pertama dari .env, hanya kalau belum ada user sama sekali. */
  async onModuleInit() {
    if (await this.users.count()) return;
    const password = this.config.get<string>('OPERATOR_PASSWORD') || '';
    if (password.length < 8) {
      this.logger.warn('Belum ada akun. Isi OPERATOR_PASSWORD (min. 8 karakter) di .env lalu restart.');
      return;
    }
    const username = this.config.get<string>('OPERATOR_USERNAME') || 'operator';
    await this.create({ username, password, nama: 'Operator', role: 'operator' });
    this.logger.log(`Akun operator "${username}" dibuat`);
  }

  async login({ username, password }: LoginDto) {
    let fail = this.fails.get(username);
    if (fail && fail.until <= Date.now()) fail = undefined;
    if (fail && fail.count >= MAX_FAILS) {
      throw new HttpException('Terlalu banyak percobaan, coba lagi 5 menit lagi', 429);
    }

    const user = await this.users.findOne({
      where: { username },
      select: { id: true, username: true, nama: true, role: true, password_hash: true },
    });
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      this.fails.set(username, { count: (fail?.count || 0) + 1, until: Date.now() + LOCK_MS });
      throw new UnauthorizedException('Username atau password salah');
    }
    this.fails.delete(username);

    const { id, nama, role } = user;
    return { token: await this.jwt.signAsync({ id, username, role }), user: { id, username, nama, role } };
  }

  async create({ password, ...data }: CreateUserDto) {
    if (await this.users.findOneBy({ username: data.username })) {
      throw new ConflictException('Username sudah dipakai');
    }
    const { password_hash: _, ...user } = await this.users.save({ ...data, password_hash: await hashPassword(password) });
    return user;
  }

  findAll() {
    return this.users.find({ order: { id: 'ASC' } });
  }
}
