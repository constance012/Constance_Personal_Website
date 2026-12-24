// Reads the website spreadsheet and the photo folder from Google, and writes one file per card
// to src/generated/gpus/ for the build. Setup steps: docs/gpu-sync.md
import { createHash, createSign } from 'node:crypto';
import { appendFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const OUTPUT = 'src/generated/gpus';
const VERSION_FILE = 'public/gpu-version.txt';
const LIVE_VERSION = 'https://constance012.github.io/gpu-version.txt';
const LONGEST_SIDE = 2560;

const { GOOGLE_SERVICE_ACCOUNT_KEY, GPU_SHEET_ID, GPU_PHOTOS_FOLDER_ID, GITHUB_OUTPUT, GITHUB_REF } = process.env;

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60_000) });
  // The address is left out of the message, because build logs are public.
  if (!response.ok) throw new Error(`Google answered ${response.status} ${response.statusText}`);
  return response;
}

async function signIn({ client_email, private_key, token_uri }) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const scope = ['spreadsheets', 'drive'].map((name) => `https://www.googleapis.com/auth/${name}.readonly`).join(' ');
  const claim = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: client_email, scope, aud: token_uri, iat: now, exp: now + 3600 })}`;
  const assertion = `${claim}.${createSign('RSA-SHA256').update(claim).sign(private_key, 'base64url')}`;
  const response = await request(token_uri, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  return { headers: { Authorization: `Bearer ${(await response.json()).access_token}` } };
}

async function readRows(auth) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${GPU_SHEET_ID}/values/A1:Z2000`;
  const [headers = [], ...rows] = (await (await request(url, auth)).json()).values ?? [];
  return rows
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, (row[index] ?? '').trim()])))
    .filter((row) => row['Card ID']);
}

async function listFiles(auth, query) {
  const files = [];
  let pageToken = '';
  do {
    const parameters = new URLSearchParams({
      q: `${query} and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, md5Checksum)',
      pageSize: '1000',
      pageToken,
    });
    const page = await (await request(`https://www.googleapis.com/drive/v3/files?${parameters}`, auth)).json();
    files.push(...page.files);
    pageToken = page.nextPageToken ?? '';
  } while (pageToken);
  return files;
}

/** The file named "cover" first, then the rest by name (2 before 10). */
function sortPhotos(files) {
  const isCover = ({ name }) => /^cover(\.\w+)?$/i.test(name.trim());
  return files.sort(
    (a, b) => isCover(b) - isCover(a) || a.name.localeCompare(b.name, 'en', { numeric: true }),
  );
}

const slug = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function memory(size) {
  const [, amount, count] = size.match(/^([\d.]+)(?:\s*x\s*(\d+))?$/i) ?? [];
  if (!amount) return size;
  const text = Number(amount) < 1 ? `${Number(amount) * 1024} MB` : `${Number(amount)} GB`;
  return count ? `${count} × ${text}` : text;
}

function bus(width) {
  const [, bits, count] = width.match(/^(\d+)(?:\s*x\s*(\d+))?$/i) ?? [];
  if (!bits) return width;
  return count ? `${count} × ${bits}-bit` : `${bits}-bit`;
}

const BOX = {
  'Card only': 'No box, card only',
  'Accessories only': 'No box, accessories included',
  'Good retail box': 'Retail box in good condition',
  'Rough retail box': 'Retail box, worn',
};

const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

function toCard(row) {
  const dead = row['IO Ports Condition'].match(/^died (.+)$/i)?.[1];
  const card = {
    cardId: row['Card ID'],
    brand: row.Manufacturer,
    model: row.Model,
    variant: row.Variant,
    chipMaker: row.Brand,
    vram: [memory(row['VRAM Size (Gb)']), row['VRAM Type']].filter(Boolean).join(' '),
    memoryBus: bus(row['Memory Bus']),
    ports: row['IO Port Types'],
    condition: sentence(row['Overall Condition']),
    cooler: row['Cooler Condition'],
    portsCondition: dead ? `Not working: ${dead.replace('ALL', 'all')}` : sentence(row['IO Ports Condition']),
    box: BOX[row['Box Condition']] ?? row['Box Condition'],
  };
  return Object.fromEntries(Object.entries(card).filter(([, value]) => value));
}

async function download(auth, file) {
  const url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
  return Buffer.from(await (await request(url, auth)).arrayBuffer());
}

async function savePhoto(original, path) {
  // rotate() turns the photo upright. sharp drops all hidden data, location included.
  await sharp(original)
    .rotate()
    .resize({ width: LONGEST_SIDE, height: LONGEST_SIDE, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(path);
}

async function liveVersion() {
  const response = await fetch(`${LIVE_VERSION}?${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
  return response.ok ? (await response.text()).trim() : undefined;
}

async function main() {
  const settings = [GOOGLE_SERVICE_ACCOUNT_KEY, GPU_SHEET_ID, GPU_PHOTOS_FOLDER_ID];
  if (!settings.some(Boolean)) {
    if (GITHUB_REF === 'refs/heads/develop' && (await liveVersion())) {
      throw new Error('The Google settings are gone. Stopping, so the live collection is not emptied.');
    }
    console.log('No Google settings, so the GPU collection is left as it is.');
    return;
  }
  if (!settings.every(Boolean)) throw new Error('Some Google settings are missing. See docs/gpu-sync.md');

  const auth = await signIn(JSON.parse(GOOGLE_SERVICE_ACCOUNT_KEY));
  const [rows, folders] = await Promise.all([
    readRows(auth),
    listFiles(auth, `'${GPU_PHOTOS_FOLDER_ID}' in parents and mimeType = 'application/vnd.google-apps.folder'`),
  ]);
  if (rows.length === 0) throw new Error('The website spreadsheet has no cards.');

  const cards = await Promise.all(
    rows.map(async (row) => {
      const matching = folders.filter(({ name }) => name.trim().toLowerCase() === row['Card ID'].toLowerCase());
      const files = await Promise.all(
        matching.map(({ id }) => listFiles(auth, `'${id}' in parents and mimeType contains 'image/'`)),
      );
      return { slug: slug(row['Card ID']), data: toCard(row), files: sortPhotos(files.flat()) };
    }),
  );
  const repeated = cards.find((card, index) => cards.findIndex((other) => other.slug === card.slug) !== index);
  if (repeated) throw new Error(`Two cards share the Card ID ${repeated.data.cardId}.`);

  const version = createHash('sha256').update(JSON.stringify(cards)).digest('hex');
  const changed = version !== (await liveVersion());
  if (GITHUB_OUTPUT) await appendFile(GITHUB_OUTPUT, `changed=${changed}\n`);
  if (process.argv.includes('--only-if-changed') && !changed) {
    console.log('Nothing changed since the last update.');
    return;
  }

  // Written next to the old files and swapped in at the end, so a failure leaves the old ones.
  const draft = `${OUTPUT}.new`;
  await rm(draft, { recursive: true, force: true });
  for (const card of cards) {
    const photos = [];
    await mkdir(`${draft}/${card.slug}`, { recursive: true });
    for (const file of card.files) {
      const path = `./${card.slug}/${photos.length + 1}.jpg`;
      // A failed download stops everything and is tried again next hour. An unreadable file is skipped.
      const original = await download(auth, file);
      try {
        await savePhoto(original, `${draft}/${path}`);
        photos.push(path);
      } catch (error) {
        console.warn(`Skipped photo "${file.name}" of ${card.data.cardId}: ${error.message}`);
      }
    }
    if (photos.length === 0) {
      console.warn(`Not shown yet, because it has no photo: ${card.data.cardId}`);
      continue;
    }
    await writeFile(`${draft}/${card.slug}.json`, JSON.stringify({ ...card.data, photos }, null, 2));
    console.log(`${card.data.cardId}: ${photos.length} photo(s)`);
  }
  await rm(OUTPUT, { recursive: true, force: true });
  await rename(draft, OUTPUT);
  await mkdir('public', { recursive: true });
  await writeFile(VERSION_FILE, `${version}\n`);
}

await main();
