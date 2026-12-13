import { createHash } from 'crypto';
import { Response } from 'express';
import { now } from './area';

/** Balasan data yang sering berubah: parameter `since` dan ETag (304 bila tidak berubah). */
export function sync<T>(res: Response, all: T[], changedAt: (item: T) => string, since?: string, removedIds: string[] = [], serverTime = now()) {
  const etag = `W/"${createHash('sha1').update(JSON.stringify(all)).digest('hex')}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'no-cache');
  // Diperiksa sendiri: fetch() menambahkan `Cache-Control: no-cache`, sehingga Express tidak pernah menjawab 304.
  if (res.req.headers['if-none-match'] === etag) {
    res.status(304);
    return undefined;
  }
  // ">=" agar perubahan pada milidetik yang sama tidak terlewat; ganda digabung menurut id.
  const items = since ? all.filter((item) => changedAt(item) >= since) : all;
  return { items, removedIds, serverTime };
}
