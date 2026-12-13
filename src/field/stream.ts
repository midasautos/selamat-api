import { CallHandler, Controller, ExecutionContext, Injectable, MessageEvent, NestInterceptor, Sse } from '@nestjs/common';
import { auditTime, interval, map, merge, Observable, Subject, tap } from 'rxjs';
import { Auth } from '../auth/auth.guard';

// shortcut: pemberitahuan di memori satu server; pakai Redis pub/sub kalau server lebih dari satu.
const changes = new Subject<void>();
// Bukan perubahan data. Kalau heartbeat ikut memberi tahu, klien saling memicu tanpa henti.
const QUIET = /^\/api\/(auth\/|presence\/heartbeat|reports\/status)/;

/** Setiap tulisan yang berhasil memberi tahu layar petugas dan operator. */
@Injectable()
export class ChangeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest();
    if (req.method === 'GET' || QUIET.test(req.path)) return next.handle();
    return next.handle().pipe(tap(() => changes.next()));
  }
}

@Controller('api')
export class StreamController {
  @Sse('stream')
  @Auth()
  stream(): Observable<MessageEvent> {
    return merge(
      changes.pipe(auditTime(1000), map(() => ({ data: 'changed' }))),
      // Menjaga sambungan tetap hidup; jenis "ping" tidak memicu muat ulang di frontend.
      interval(25_000).pipe(map(() => ({ type: 'ping', data: '' }))),
    );
  }
}
