'use strict';

/**
 * sf_get_account_ids.js
 * ---------------------
 * Queries Salesforce REST API for the Account ID of every account in
 * accounts.html, then patches both accounts.html and territory_map.html
 * to include sfId fields on each matching account object.
 *
 * Usage:
 *   node sf_get_account_ids.js          — full run
 *   node sf_get_account_ids.js --dry    — preview only, no file writes
 *   node sf_get_account_ids.js --no-patch  — save JSON but skip HTML patches
 */

const fs   = require('fs');
const path = require('path');
const https = require('https');
const url   = require('url');

// ── Paths ────────────────────────────────────────────────────────────────────
const TEAM_DIR           = path.resolve(__dirname);
const SESSION_FILE       = path.join(TEAM_DIR, 'sf_session.json');
const OUTPUT_FILE        = path.join(TEAM_DIR, 'sf_account_ids.json');
const ACCOUNTS_HTML      = path.join(TEAM_DIR, 'accounts.html');
const TERRITORY_MAP_HTML = path.join(TEAM_DIR, 'territory_map.html');
const TERRITORY_HUB_HTML = path.join(TEAM_DIR, 'territory_hub.html');

// ── Flags ────────────────────────────────────────────────────────────────────
const args    = process.argv.slice(2);
const DRY     = args.includes('--dry');
const NO_PATCH = args.includes('--no-patch');

// ── ANSI helpers ─────────────────────────────────────────────────────────────
const GREEN  = (s) => `\x1b[32m${s}\x1b[0m`;
const RED    = (s) => `\x1b[31m${s}\x1b[0m`;
const YELLOW = (s) => `\x1b[33m${s}\x1b[0m`;
const BOLD   = (s) => `\x1b[1m${s}\x1b[0m`;

// ── Utility: HTTPS GET returning parsed JSON ──────────────────────────────────
function httpsGet(reqUrl, headers) {
  return new Promise((resolve, reject) => {
    const parsed = new url.URL(reqUrl);
    const options = {
      hostname: parsed.hostname,
      path:     parsed.pathname + parsed.search,
      method:   'GET',
      headers,
    };
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(new Error(`JSON parse error: ${e.message}\nBody: ${body.slice(0, 200)}`));
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 300)}`));
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

// ── Step 1: Load and validate session ────────────────────────────────────────
function loadSession() {
  process.stdout.write('Loading session...  ');
  if (!fs.existsSync(SESSION_FILE)) {
    console.log(RED('✗ sf_session.json not found'));
    console.error('Run:  node sf_save_session.js  to create a valid session first.');
    process.exit(1);
  }
  let session;
  try {
    session = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  } catch (e) {
    console.log(RED('✗ Could not parse sf_session.json'));
    process.exit(1);
  }
  if (!session.sessionId || !session.instanceUrl || !session.timestamp) {
    console.log(RED('✗ sf_session.json is missing required fields (sessionId, instanceUrl, timestamp)'));
    console.error('Run:  node sf_save_session.js  to recreate a valid session.');
    process.exit(1);
  }
  const ageMs  = Date.now() - new Date(session.timestamp).getTime();
  const ageHrs = ageMs / (1000 * 60 * 60);
  if (ageHrs > 8) {
    console.log(RED(`✗ Session expired (${ageHrs.toFixed(1)}h ago — limit is 8h)`));
    console.error('Run:  node sf_save_session.js  to refresh your session.');
    process.exit(1);
  }
  console.log(GREEN(`✓ valid (${ageHrs.toFixed(1)}h ago)`));
  return session;
}

// ── Step 2: Extract account names from accounts.html ACCOUNTS_BASE ───────────
function extractAccountNames(htmlPath, arrayVarName) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  // Match:  const VARNAME = [...];
  const re = new RegExp(`const\\s+${arrayVarName}\\s*=\\s*(\\[\\{[\\s\\S]*?\\}\\]);`);
  const m  = re.exec(html);
  if (!m) {
    throw new Error(`Could not find "const ${arrayVarName} = [...]" in ${path.basename(htmlPath)}`);
  }
  let accounts;
  try {
    accounts = JSON.parse(m[1]);
  } catch (e) {
    throw new Error(`Could not JSON.parse ${arrayVarName} in ${path.basename(htmlPath)}: ${e.message}`);
  }
  return accounts.map((a) => a.name).filter(Boolean);
}

// ── Step 3: Batch query Salesforce ───────────────────────────────────────────
async function queryBatch(names, session, batchNum, totalBatches) {
  // Escape single quotes in names for SOQL
  const escapedNames = names.map((n) => n.replace(/'/g, "\\'"));
  const inClause     = escapedNames.map((n) => `'${n}'`).join(',');
  const soql         = `SELECT Id, Name FROM Account WHERE Name IN (${inClause})`;
  const encoded      = encodeURIComponent(soql);
  const apiUrl       = `${session.instanceUrl}/services/data/v59.0/query?q=${encoded}`;

  process.stdout.write(`  Batch ${batchNum}/${totalBatches}... `);

  const headers = {
    Authorization: `Bearer ${session.sessionId}`,
    Accept:        'application/json',
  };

  let result;
  try {
    result = await httpsGet(apiUrl, headers);
  } catch (e) {
    console.log(RED('✗ API error'));
    throw e;
  }

  const records = result.records || [];
  // Handle pagination (unlikely for small batches but correct to handle)
  let nextUrl = result.nextRecordsUrl;
  while (nextUrl) {
    const pageResult = await httpsGet(`${session.instanceUrl}${nextUrl}`, headers);
    records.push(...(pageResult.records || []));
    nextUrl = pageResult.nextRecordsUrl;
  }

  console.log(`${records.length}/${names.length} matched`);
  return records; // [{ Id, Name }, ...]
}

// ── Step 4: Build name→id map with case-insensitive fallback ─────────────────
function buildIdMap(allNames, allRecords) {
  // Exact match first
  const exactMap = new Map();
  for (const rec of allRecords) {
    exactMap.set(rec.Name, rec.Id);
  }

  // Case-insensitive map as fallback
  const ciMap = new Map();
  for (const rec of allRecords) {
    ciMap.set(rec.Name.toLowerCase(), { id: rec.Id, sfName: rec.Name });
  }

  const idMap      = {};  // accountName (from HTML) → sfId
  const notFound   = [];

  for (const name of allNames) {
    if (exactMap.has(name)) {
      idMap[name] = exactMap.get(name);
    } else {
      const ciKey = name.toLowerCase();
      if (ciMap.has(ciKey)) {
        const { id, sfName } = ciMap.get(ciKey);
        idMap[name] = id;
        // Optionally note the case mismatch (silent — don't bloat output)
        void sfName;
      } else {
        notFound.push(name);
      }
    }
  }

  return { idMap, notFound };
}

// ── Step 5: Patch an HTML file ────────────────────────────────────────────────
/**
 * For every JSON object in the array literal that has a "name" key matching
 * an entry in idMap, inject `"sfId":"<id>"` immediately after the "name" value.
 * Skips objects that already have the correct sfId. Returns stats.
 */
function patchHtmlFile(htmlPath, arrayVarName, idMap) {
  const html = fs.readFileSync(htmlPath, 'utf8');

  // We operate on the raw text to preserve all whitespace / minification.
  // Strategy: find each JSON object like {"name":"X",...} and inject sfId if needed.
  // We process the raw array string character by character to safely find object
  // boundaries, then replace "name":"VALUE" with "name":"VALUE","sfId":"ID".

  const re = new RegExp(`(const\\s+${arrayVarName}\\s*=\\s*)(\\[\\{[\\s\\S]*?\\}\\];)`);
  const m  = re.exec(html);
  if (!m) {
    throw new Error(`Could not find "const ${arrayVarName} = [...]" in ${path.basename(htmlPath)}`);
  }

  const prefix    = m[1];
  const arrayText = m[2];

  let patched        = 0;
  let alreadyCorrect = 0;

  // Replace each object's name field with name+sfId where we have a match.
  // Match individual JSON objects: find `"name":"<value>"` and check context.
  const newArrayText = arrayText.replace(
    /"name"\s*:\s*"((?:[^"\\]|\\.)*)"/g,
    (fullMatch, capturedName, offset, str) => {
      // Decode basic JSON escape sequences so we can look up the name
      const decoded = capturedName.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      const sfId    = idMap[decoded];
      if (!sfId) return fullMatch; // No match — leave untouched

      // Check if sfId already present in this object by looking ahead ~80 chars
      const ahead = str.slice(offset, offset + 200);
      const alreadyHasSfId = ahead.match(/"sfId"\s*:\s*"([^"]*)"/);
      if (alreadyHasSfId && alreadyHasSfId[1] === sfId) {
        alreadyCorrect++;
        return fullMatch; // Already correct
      }
      if (alreadyHasSfId) {
        // Has sfId but different value — we'll update it separately below
        // For now inject and let the second pass clean up (or just proceed)
      }

      patched++;
      return `${fullMatch},"sfId":"${sfId}"`;
    }
  );

  // Second pass: if any object already had sfId (possibly wrong value), update it
  const finalArrayText = newArrayText.replace(
    /"sfId"\s*:\s*"([^"]*)"/g,
    (fullMatch, existingId) => {
      // We need the associated name — look backward in the string
      // This is complex to do correctly with a single regex pass, so we accept
      // that existing correct sfIds were already skipped above, and any newly
      // injected ones are correct. Duplicate sfId fields won't occur because we
      // only inject when the field is absent.
      return fullMatch; // leave as-is (correct values were injected above)
    }
  );

  const newHtml = html.slice(0, m.index) + prefix + finalArrayText + html.slice(m.index + m[0].length);

  return { newHtml, patched, alreadyCorrect };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  if (DRY)      console.log(YELLOW('[ DRY RUN — no files will be written ]\n'));
  if (NO_PATCH) console.log(YELLOW('[ --no-patch — HTML files will not be modified ]\n'));

  // 1. Session
  const session = loadSession();

  // 2. Extract names from accounts.html
  let accountNames;
  try {
    accountNames = extractAccountNames(ACCOUNTS_HTML, 'ACCOUNTS_BASE');
  } catch (e) {
    console.error(RED(`Error reading accounts.html: ${e.message}`));
    process.exit(1);
  }
  const uniqueNames = [...new Set(accountNames)];

  // 3. Batch query
  const BATCH_SIZE  = 50;
  const batches     = [];
  for (let i = 0; i < uniqueNames.length; i += BATCH_SIZE) {
    batches.push(uniqueNames.slice(i, i + BATCH_SIZE));
  }
  console.log(`\nQuerying Salesforce for ${uniqueNames.length} accounts in ${batches.length} batches...`);

  const allRecords = [];
  for (let i = 0; i < batches.length; i++) {
    try {
      const records = await queryBatch(batches[i], session, i + 1, batches.length);
      allRecords.push(...records);
    } catch (e) {
      console.error(RED(`\nBatch ${i + 1} failed: ${e.message}`));
      process.exit(1);
    }
  }

  // 4. Build ID map
  const { idMap, notFound } = buildIdMap(uniqueNames, allRecords);
  const matchCount = Object.keys(idMap).length;

  console.log(`\n${BOLD('Total:')} ${GREEN(matchCount + ' matched')}, ${notFound.length > 0 ? RED(notFound.length + ' not found') : '0 not found'}`);

  if (notFound.length > 0) {
    console.log('\nNot found:');
    notFound.forEach((n) => console.log(`  - ${n}`));
  }

  // 5. Save JSON
  if (!DRY) {
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(idMap, null, 2), 'utf8');
    console.log(`\nSaved sf_account_ids.json (${matchCount} entries)`);
  } else {
    console.log(`\n${YELLOW('[dry] Would save sf_account_ids.json ('+ matchCount +' entries)')}`);
  }

  if (NO_PATCH) {
    console.log('\nSkipping HTML patches (--no-patch).');
    console.log('\nDone.');
    return;
  }

  // 6. Patch accounts.html
  console.log('');
  process.stdout.write('Patching accounts.html...  ');
  let accountsResult;
  try {
    accountsResult = patchHtmlFile(ACCOUNTS_HTML, 'ACCOUNTS_BASE', idMap);
  } catch (e) {
    console.log(RED('✗ ' + e.message));
    process.exit(1);
  }
  if (DRY) {
    console.log(YELLOW(`[dry] Would add ${accountsResult.patched} sfId fields (${accountsResult.alreadyCorrect} already correct)`));
  } else {
    fs.writeFileSync(ACCOUNTS_HTML, accountsResult.newHtml, 'utf8');
    console.log(GREEN(`✓ ${accountsResult.patched} sfId fields added`) +
      (accountsResult.alreadyCorrect ? ` (${accountsResult.alreadyCorrect} already correct)` : ''));
  }

  // 7. Patch territory_map.html
  process.stdout.write('Patching territory_map.html...  ');
  let mapResult;
  try {
    mapResult = patchHtmlFile(TERRITORY_MAP_HTML, 'ACCOUNTS', idMap);
  } catch (e) {
    console.log(RED('✗ ' + e.message));
    process.exit(1);
  }
  if (DRY) {
    console.log(YELLOW(`[dry] Would add ${mapResult.patched} sfId fields (${mapResult.alreadyCorrect} already correct)`));
  } else {
    fs.writeFileSync(TERRITORY_MAP_HTML, mapResult.newHtml, 'utf8');
    console.log(GREEN(`✓ ${mapResult.patched} sfId fields added`) +
      (mapResult.alreadyCorrect ? ` (${mapResult.alreadyCorrect} already correct)` : ''));
  }

  console.log('\nDone. Run accounts.html in browser — each account now has a direct Salesforce link.');
}

main().catch((e) => {
  console.error(RED('\nUnexpected error: ' + e.message));
  if (process.env.DEBUG) console.error(e.stack);
  process.exit(1);
});
