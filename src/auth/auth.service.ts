import { ConflictException, ForbiddenException, HttpException, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { ROLES, User } from './entities/user.entity';
import { hashPassword, verifyPassword } from './password';

const MAX_FAILS = 5;
const LOCK_MS = 5 * 60_000;
export const SESSION_MS = 12 * 3_600_000;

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

  /** Seeder: satu akun per role dari .env, hanya untuk role yang belum punya akun. */
  async onModuleInit() {
    await this.users.update({ role: 'rescuer' as any }, { role: 'petugas' }); // nama role lama
    for (const role of ROLES) {
      if (await this.users.countBy({ role })) continue;
      const env = (key: string) =>
        this.config.get<string>(`${role.toUpperCase()}_${key}`) ||
        (role === 'petugas' ? this.config.get<string>(`RESCUER_${key}`) : '') ||
        '';
      const username = (env('USERNAME') || role).toLowerCase();
      const password = env('PASSWORD');
      if (password.length < 8) {
        this.logger.warn(`Belum ada akun ${role}. Isi ${role.toUpperCase()}_PASSWORD (min. 8 karakter) di .env lalu restart.`);
      } else if (await this.users.countBy({ username })) {
        this.logger.warn(`Akun ${role} tidak dibuat: username "${username}" sudah dipakai.`);
      } else {
        await this.create({ username, password, nama: role === 'operator' ? 'Operator' : 'Petugas', role });
        this.logger.log(`Akun ${role} "${username}" dibuat`);
      }
    }
  }

  async login({ username: typed, password }: LoginDto) {
    const username = typed.toLowerCase();
    let fail = this.fails.get(username);
    if (fail && fail.until <= Date.now()) fail = undefined;
    if (fail && fail.count >= MAX_FAILS) {
      throw new HttpException('Terlalu banyak percobaan, coba lagi 5 menit lagi', 429);
    }

    const user = await this.users.findOne({
      where: { username },
      select: { id: true, username: true, nama: true, role: true, password_hash: true, state: true },
    });
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      this.fails.set(username, { count: (fail?.count || 0) + 1, until: Date.now() + LOCK_MS });
      throw new UnauthorizedException('Username atau password salah');
    }
    this.fails.delete(username);
    if (user.state === 'nonaktif') throw new ForbiddenException('Akun Anda dinonaktifkan.');
    if (user.role === 'petugas') await this.users.update({ id: user.id }, { lastSyncAt: new Date().toISOString() });

    const { id, nama, role } = user;
    const expiresAt = new Date(Date.now() + SESSION_MS).toISOString();
    return {
      token: await this.jwt.signAsync({ id, username, name: nama, role }),
      session: { role, username, displayName: nama, expiresAt },
    };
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
