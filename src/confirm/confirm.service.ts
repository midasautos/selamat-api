import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ConfirmService implements OnModuleInit {
  private readonly logger = new Logger(ConfirmService.name);
  private pool: any = null;
  private mem: any[] = [];

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const host = this.config.get<string>('MYSQL_HOST');
    if (!host) {
      this.logger.log('MySQL tidak diisi → konfirmasi disimpan di memori');
      return;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mysql = require('mysql2/promise');
      this.pool = mysql.createPool({
        host,
        port: Number(this.config.get('MYSQL_PORT') || 3306),
        user: this.config.get('MYSQL_USER'),
        password: this.config.get('MYSQL_PASSWORD'),
        database: this.config.get('MYSQL_DATABASE'),
        waitForConnections: true,
        connectionLimit: 5,
      });
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS confirmations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          dusun VARCHAR(120) NOT NULL,
          status VARCHAR(40) NOT NULL,
          note TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
      this.logger.log('MySQL siap (tabel confirmations)');
    } catch (e) {
      this.logger.error('MySQL gagal: ' + (e as Error).message);
      this.pool = null;
    }
  }

  async create(dusun: string, status: string, note?: string) {
    if (!dusun || !status) throw new Error('dusun & status wajib');

    if (this.pool) {
      const [r] = await this.pool.query(
        'INSERT INTO confirmations (dusun, status, note) VALUES (?, ?, ?)',
        [dusun, status, note || null],
      );
      return { ok: true, id: r.insertId };
    }

    const row = {
      id: this.mem.length + 1,
      dusun,
      status,
      note: note || null,
      created_at: new Date().toISOString(),
    };
    this.mem.push(row);
    return { ok: true, id: row.id, mode: 'memory' };
  }

  async findAll() {
    if (this.pool) {
      const [rows] = await this.pool.query(
        'SELECT * FROM confirmations ORDER BY id DESC LIMIT 200',
      );
      return rows;
    }
    return this.mem.slice().reverse();
  }
}
