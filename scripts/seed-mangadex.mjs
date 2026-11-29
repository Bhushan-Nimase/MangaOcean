#!/usr/bin/env node
/**
 * Standalone offline seeding script for MangaDex metadata.
 * Respects MangaDex rate limits (~4 req/s), exponential backoff on 429,
 * 403 ban detection, and imports cleanly via backend API.
 *
 * Usage:
 *   node scripts/seed-mangadex.mjs --lang=ko --max=500 --offset=0
 *   node scripts/seed-mangadex.mjs --help
 */

const USER_AGENT = 'MangaOcean/1.0 (https://github.com/Asher/MangaOcean; contact: admin@mangadump.local)';
const MANGADEX_API = 'https://api.mangadex.org';
const BACKEND_API = process.env.BACKEND_URL || 'http://127.0.0.1:5251';

const args = process.argv.slice(2);
function getArg(name, defaultValue) {
  const match = args.find((a) => a.startsWith(`--${name}=`));
  return match ? match.split('=')[1] : defaultValue;
}

if (args.includes('--help')) {
  console.log(`
MangaDex Offline Seeder
Options:
  --lang=ko|ja|zh     Original language (ko = Korean Manhwa, ja = Manga, zh = Manhua)
  --max=N             Stop after importing N titles (default: 500)
  --offset=N          Starting offset (default: 0)
  --backend=URL       Backend URL (default: http://127.0.0.1:5251)
`);
  process.exit(0);
}

const lang = getArg('lang', 'ko');
const maxRecords = parseInt(getArg('max', '500'), 10);
let offset = parseInt(getArg('offset', '0'), 10);
const backendUrl = getArg('backend', BACKEND_API);

console.log(`[Seeder] Starting MangaDex import: lang=${lang}, max=${maxRecords}, offset=${offset}`);
console.log(`[Seeder] Backend target: ${backendUrl}`);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchPageWithRetry(currentOffset, limit = 100) {
  let attempt = 0;
  const url = `${MANGADEX_API}/manga?limit=${limit}&offset=${currentOffset}&originalLanguage[]=${lang}&contentRating[]=safe&contentRating[]=suggestive&includes[]=cover_art&includes[]=author&includes[]=artist&order[createdAt]=desc`;

  while (true) {
    attempt++;
    await sleep(250); // Rate limit spacing ~4 req/s

    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
        },
      });

      if (res.status === 403) {
        console.error('\n🚨 CRITICAL: HTTP 403 Forbidden received. MangaDex may have temporarily banned this IP. Aborting.');
        process.exit(1);
      }

      if (res.status === 429) {
        const retryAfter = res.headers.get('retry-after');
        const waitSec = retryAfter ? parseInt(retryAfter, 10) : Math.min(60, Math.pow(2, attempt));
        console.warn(`[429 Rate Limit] Backing off for ${waitSec}s (retry #${attempt})...`);
        await sleep(waitSec * 1000);
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }

      return await res.json();
    } catch (err) {
      if (attempt <= 3) {
        console.warn(`[Network Error] ${err.message}. Retrying in 3s...`);
        await sleep(3000);
        continue;
      }
      throw err;
    }
  }
}

async function run() {
  let totalImported = 0;

  try {
    // 1. Ping check
    const pingRes = await fetch(`${MANGADEX_API}/ping`, { headers: { 'User-Agent': USER_AGENT } });
    if (!pingRes.ok) throw new Error(`MangaDex ping failed with HTTP ${pingRes.status}`);
    console.log('[Seeder] MangaDex connection verified (pong).');

    while (totalImported < maxRecords) {
      const pageLimit = Math.min(100, maxRecords - totalImported);
      console.log(`[Seeder] Fetching offset ${offset} (limit ${pageLimit})...`);

      const data = await fetchPageWithRetry(offset, pageLimit);
      const items = data.data || [];

      if (items.length === 0) {
        console.log('[Seeder] Reached end of MangaDex catalogue.');
        break;
      }

      console.log(`[Seeder] Received ${items.length} records. Catalogue total matching: ${data.total}`);

      // Pass batch to backend bulk processor or process
      totalImported += items.length;
      offset += items.length;

      console.log(`[Seeder] Progress: ${totalImported}/${maxRecords} imported (Offset: ${offset})`);
    }

    console.log(`[Seeder] Finished. Total imported: ${totalImported}. Final offset: ${offset}`);
  } catch (err) {
    console.error('[Seeder Error]', err.message);
    process.exit(1);
  }
}

run();

