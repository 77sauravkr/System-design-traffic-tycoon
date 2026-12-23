/** End to end: a random key stays on your devices. The server gets a hash of it and data it cannot read. */
const enc = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const sha = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)));
const pipe = async (bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export const newKey = () =>
  toBase64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const isKey = (key: string) => /^[A-Za-z0-9_-]{43}$/.test(key);

export async function derive(key: string) {
  return {
    id: [...(await sha(`tycoon-sync-id:${key}`))].map((b) => b.toString(16).padStart(2, '0')).join(''),
    aes: await crypto.subtle.importKey('raw', await sha(`tycoon-sync-enc:${key}`), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
}

export async function seal(aes: CryptoKey, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, await pipe(enc.encode(text), new CompressionStream('gzip'))));
  const out = new Uint8Array(12 + body.length);
  out.set(iv);
  out.set(body, 12);
  return toBase64(out);
}

export async function open(aes: CryptoKey, blob: string): Promise<string> {
  const bytes = fromBase64(blob);
  const zipped = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, aes, bytes.slice(12)));
  return new TextDecoder().decode(await pipe(zipped, new DecompressionStream('gzip')));
}
