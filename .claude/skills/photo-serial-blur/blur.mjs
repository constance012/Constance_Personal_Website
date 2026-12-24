// Finds and hides stickers in photos. Run it from the project folder, because it uses the project's sharp.
//   node blur.mjs look <photo> <x> <y> <width> <height> <result.jpg>   enlarges a part of a photo
//   node blur.mjs blur <jobs.json> <check.jpg>                         blurs the listed areas
// The photos themselves are never changed. The format of jobs.json is in SKILL.md.
import { createRequire } from 'node:module';
import { access, mkdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const sharp = createRequire(join(process.cwd(), 'package.json'))('sharp');

/** The pixels as you see them: turned upright, without transparency. */
const readPixels = (photo) => sharp(photo).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });

function isInside(area, x, y) {
  let inside = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, ay] = area[i];
    const [bx, by] = area[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** The rectangle around some corners, kept within the photo. */
function boundsOf(corners, width, height, margin = 0) {
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const left = Math.max(0, Math.floor(Math.min(...xs)) - margin);
  const top = Math.max(0, Math.floor(Math.min(...ys)) - margin);
  return {
    left,
    top,
    width: Math.min(width, Math.ceil(Math.max(...xs)) + margin) - left,
    height: Math.min(height, Math.ceil(Math.max(...ys)) + margin) - top,
  };
}

/** Blurs one area using only its own colors, so nothing around it bleeds in or out. */
function blurArea(pixels, patch, photoWidth, photoHeight, area, strength) {
  const { left, top, width, height } = boundsOf(area, photoWidth, photoHeight);
  const reach = Math.ceil(strength * 2.5);
  const weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * strength ** 2)));
  let sums = new Float64Array(width * height * 4); // red, green, blue, total weight
  const inside = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isInside(area, x + left + 0.5, y + top + 0.5)) continue;
      const at = y * width + x;
      const from = ((y + top) * photoWidth + x + left) * 3;
      inside[at] = 1;
      sums.set([pixels[from], pixels[from + 1], pixels[from + 2], 1], at * 4);
    }
  }
  for (const [stepX, stepY] of [[1, 0], [0, 1]]) {
    const next = new Float64Array(sums.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const to = (y * width + x) * 4;
        for (let offset = -reach; offset <= reach; offset++) {
          const nearX = x + offset * stepX;
          const nearY = y + offset * stepY;
          if (nearX < 0 || nearY < 0 || nearX >= width || nearY >= height) continue;
          const from = (nearY * width + nearX) * 4;
          for (let channel = 0; channel < 4; channel++) next[to + channel] += sums[from + channel] * weights[offset + reach];
        }
      }
    }
    sums = next;
  }
  inside.forEach((isIn, at) => {
    if (!isIn) return;
    const to = ((Math.floor(at / width) + top) * photoWidth + (at % width) + left) * 4;
    for (let channel = 0; channel < 3; channel++) patch[to + channel] = Math.round(sums[at * 4 + channel] / sums[at * 4 + 3]);
    patch[to + 3] = 255;
  });
}

async function blurPhoto({ input, output, areas, strength = 40 }) {
  if (resolve(input) === resolve(output)) throw new Error(`${input}: the copy needs another name.`);
  if (await access(output).then(() => true, () => false)) console.warn(`Replacing an earlier copy: ${output}`);
  const { data, info } = await readPixels(input);
  const { width, height } = info;
  const patch = Buffer.alloc(width * height * 4);
  for (const area of areas) {
    if (area.length < 3) throw new Error(`${input}: an area needs at least 3 corners.`);
    if (area.some(([x, y]) => x < 0 || y < 0 || x > width || y > height)) throw new Error(`${input}: a corner is outside the photo.`);
    blurArea(data, patch, width, height, area, strength);
  }
  await mkdir(dirname(output), { recursive: true });
  const layer = await sharp(patch, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
  // Hidden data, such as the place where the photo was taken, is not copied.
  await sharp(input).rotate().composite([{ input: layer }]).keepIccProfile().jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(output);
  const saved = await sharp(output).metadata();
  console.log(`${output}: ${saved.width}x${saved.height}, hidden data: ${saved.exif ? 'YES' : 'none'}`);

  // Before and after, side by side.
  const view = boundsOf(areas.flat(), width, height, 60);
  return Promise.all(
    [input, output].map(async (photo) => {
      const upright = await sharp(photo).rotate().toBuffer();
      return sharp(upright).extract(view).resize(900, 700, { fit: 'contain' }).png().toBuffer();
    }),
  );
}

const [, , command, ...options] = process.argv;
if (command === 'look') {
  const [photo, ...rest] = options;
  const [left, top, width, height] = rest.map(Number);
  const upright = await sharp(photo).rotate().toBuffer();
  await sharp(upright).extract({ left, top, width, height }).jpeg({ quality: 92 }).toFile(rest[4]);
} else if (command === 'blur') {
  const jobs = JSON.parse(await readFile(options[0], 'utf8'));
  const rows = [];
  for (const job of jobs) rows.push(await blurPhoto(job)); // one at a time, because full-size photos need a lot of memory
  await sharp({ create: { width: 1810, height: 710 * rows.length, channels: 3, background: '#f0f' } })
    .composite(rows.flatMap((pair, row) => pair.map((input, side) => ({ input, left: side * 910, top: row * 710 }))))
    .jpeg({ quality: 90 })
    .toFile(options[1]);
} else {
  throw new Error('Use "look" or "blur". See the top of this file.');
}
