// Genera los íconos PNG del manifest sin dependencias externas (zlib nativo).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const GREEN = [20, 83, 45], YELLOW = [250, 204, 21];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r), cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
function png(size, file) {
  const s = size / 512;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const X = x / s, Y = y / s;
      // Caravana (ear tag): cabeza redondeada + cuerpo, con agujero
      let c = GREEN;
      const head = (X - 256) ** 2 + (Y - 150) ** 2 <= 60 ** 2;
      const body = inRoundRect(X, Y, 150, 170, 362, 410, 40);
      const neck = X > 210 && X < 302 && Y > 140 && Y < 180;
      if (head || body || neck) c = YELLOW;
      if ((X - 256) ** 2 + (Y - 150) ** 2 <= 22 ** 2) c = GREEN;
      // franjas tipo número
      if (inRoundRect(X, Y, 195, 250, 317, 280, 12) || inRoundRect(X, Y, 195, 310, 317, 340, 12)) c = GREEN;
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const out = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, out);
  console.log('✓', file);
}
png(192, 'public/icon-192.png');
png(512, 'public/icon-512.png');
png(180, 'public/apple-touch-icon.png');
