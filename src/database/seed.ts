import { Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ObjectLiteral, Repository } from 'typeorm';

export function readSeed(): any {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'semeru.json'), 'utf8'));
}

/** Isi tabel dari data/semeru.json hanya kalau masih kosong. */
export async function seedIfEmpty<T extends ObjectLiteral>(repo: Repository<T>, key: 'dusun' | 'posko' | 'bottleneck', override: object = {}) {
  if (await repo.count()) return;
  try {
    await repo.save(readSeed()[key].map((row: object) => ({ ...row, ...override })));
  } catch (e) {
    new Logger('Seed').warn(`Gagal mengisi ${key}: ${(e as Error).message}`);
  }
}
