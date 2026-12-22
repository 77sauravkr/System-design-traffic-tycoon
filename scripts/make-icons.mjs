// Draws the traffic-light app icon into public/. Run once: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  // The art stays inside the middle 80%, so Android can mask it to any shape.
  const lamps = [[0.3, [239, 71, 67]], [0.5, [255, 184, 0]], [0.7, [44, 187, 93]]];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [u, v] = [(x + 0.5) / size, (y + 0.5) / size];
      let color = [26, 26, 26];
      const dx = Math.max(Math.abs(u - 0.5) - 0.06, 0);
      const dy = Math.max(Math.abs(v - 0.5) - 0.26, 0);
      if (Math.hypot(dx, dy) <= 0.1) color = [58, 58, 58];
      for (const [cy, c] of lamps) if (Math.hypot(u - 0.5, v - cy) <= 0.085) color = c;
      raw.set(color, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [180, 192, 512]) writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png(size));
