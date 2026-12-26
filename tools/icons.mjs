// Minimalist parcel box icon for kr-delivery-box.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x2f5745;
  const box = 0xf5f3ec;
  const line = 0x2f5745;
  const tape = 0xd3cec0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      let color = bg;
      // Outer parcel square
      const inBox = nx >= 0.24 && nx <= 0.76 && ny >= 0.26 && ny <= 0.76;
      if (inBox) {
        color = box;
        // Horizontal seam (lid)
        if (Math.abs(ny - 0.39) < 0.018) color = line;
        // Vertical center tape strip on lid
        if (ny <= 0.39 && Math.abs(nx - 0.5) < 0.065) color = tape;
        if (ny > 0.39 && ny <= 0.52 && Math.abs(nx - 0.5) < 0.065) color = tape;
        // Small shipping label on bottom-right
        if (nx >= 0.54 && nx <= 0.70 && ny >= 0.58 && ny <= 0.69) color = line;
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
