import { deflateSync } from 'node:zlib';
import type { Plugin } from 'vite';

/**
 * iOS shows white while a Home Screen app opens, unless it is given an image of
 * exactly the phone's screen size. These are the app's empty page, paper and
 * margin line, so opening the app looks like turning to it.
 */
const SCREENS: [width: number, height: number, scale: number][] = [
  [320, 568, 2],
  [375, 667, 2],
  [414, 896, 2],
  [375, 812, 3],
  [390, 844, 3],
  [393, 852, 3],
  [402, 874, 3],
  [414, 896, 3],
  [420, 912, 3],
  [428, 926, 3],
  [430, 932, 3],
  [440, 956, 3],
];

// Paper, and the margin line's color once it is blended with the paper. Keep in
// step with src/styles.css.
const THEMES = {
  light: { paper: [0xf7, 0xf4, 0xed], line: [0xb8, 0xbd, 0xae] },
  dark: { paper: [0x1f, 0x1c, 0x18], line: [0x55, 0x5b, 0x4c] },
};
const LINE_AT = 20;

function crc32(data: Buffer): number {
  let crc = ~0;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** A two-color PNG at one bit per pixel, which comes to about a kilobyte. */
function draw(width: number, height: number, scale: number, colors: number[]): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([1, 3, 0, 0, 0], 8);
  const row = Buffer.alloc(1 + Math.ceil(width / 8));
  for (let x = LINE_AT * scale; x < (LINE_AT + 1) * scale; x++) row[1 + (x >> 3)] |= 0x80 >> (x & 7);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(colors)),
    chunk('IDAT', deflateSync(Buffer.concat(Array<Buffer>(height).fill(row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function launchImages(): Plugin {
  const images = SCREENS.flatMap(([w, h, scale]) =>
    (['light', 'dark'] as const).map((theme) => ({
      name: `launch/${w}x${h}@${scale}-${theme}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${scale}) and (orientation: portrait) and (prefers-color-scheme: ${theme})`,
      source: () =>
        draw(w * scale, h * scale, scale, [...THEMES[theme].paper, ...THEMES[theme].line]),
    })),
  );
  return {
    name: 'launch-images',
    apply: 'build',
    generateBundle() {
      for (const { name, source } of images)
        this.emitFile({ type: 'asset', fileName: name, source: source() });
    },
    transformIndexHtml: () =>
      images.map(({ name, media }) => ({
        tag: 'link',
        attrs: { rel: 'apple-touch-startup-image', media, href: `./${name}` },
        injectTo: 'head' as const,
      })),
  };
}
