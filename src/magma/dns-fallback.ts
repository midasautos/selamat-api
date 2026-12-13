// `require`, bukan `import *`: fungsi `lookup` modul aslinya yang harus diganti.
const dns = require('dns');

const patched = new Set<string>();

/**
 * DNS esdm.go.id gagal (SERVFAIL) di sebagian jaringan. Kalau pencarian biasa gagal,
 * alamat host MAGMA dicari lewat DNS-over-HTTPS. Host lain tidak disentuh.
 */
export function dnsFallback(baseUrl: string) {
  let host: string;
  try {
    host = new URL(baseUrl).hostname;
  } catch {
    return;
  }
  if (patched.has(host)) return;
  patched.add(host);
  const lookup = dns.lookup;
  dns.lookup = (name: string, options: any, callback: any) => {
    if (name !== host || typeof options === 'function') return lookup(name, options, callback);
    lookup(name, options, async (error: Error | null, ...result: unknown[]) => {
      if (!error) return callback(null, ...result);
      try {
        const answer = await (await fetch(`https://8.8.8.8/resolve?name=${host}&type=A`)).json();
        const address = answer.Answer.find((a: { type: number }) => a.type === 1).data;
        if (options?.all) callback(null, [{ address, family: 4 }]);
        else callback(null, address, 4);
      } catch {
        callback(error);
      }
    });
  };
}
