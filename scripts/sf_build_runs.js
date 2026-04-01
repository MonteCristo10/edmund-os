/**
 * sf_build_runs.js — Salesforce Sales Runsheet Bulk Creator
 *
 * REQUIRES: Run `node sf_save_session.js` first to login + save session.
 *
 * Usage:
 *   node sf_build_runs.js --dry --run 2   (test Run 2 without creating records)
 *   node sf_build_runs.js --run 2         (create Run 2 only)
 *   node sf_build_runs.js                 (create all 26 runs / ~340 events)
 *   node sf_build_runs.js --fields        (query Event field API names and exit)
 */

const fetch = require('node-fetch');
const fs    = require('fs');
const path  = require('path');

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const SESSION_FILE = path.join(__dirname, 'sf_session.json');
const API_VERSION  = 'v59.0';
const TZ_OFFSET    = '+10:00'; // Australia/Brisbane (AEST, no DST)

const args     = process.argv.slice(2);
const DRY_RUN  = args.includes('--dry');
const ONLY_RUN = args.includes('--run')    ? parseInt(args[args.indexOf('--run') + 1]) : null;
const FIELDS   = args.includes('--fields');

// ─── ACCOUNT DATA ─────────────────────────────────────────────────────────────
const F = { OVERDUE: 'overdue', NEW: 'new', PRIORITY: 'priority' };
function acct(name, flag) { return flag ? { name, flag } : { name }; }

const CL = {
  c3: [
    acct('Action Drill & Blast Caboolture'),
    acct('QLD Civil & General', F.OVERDUE),
    acct('GOODLINE Brisbane', F.OVERDUE),
    acct('Diggers & Dirt Auto Electrical', F.OVERDUE),
    acct('JMS Group Kawana'),
    acct('Weir Minerals Coolum Beach'),
    acct('Allianz Drilling Noosaville'),
    acct('MacKellar Group Nambour'),
    acct('Pat Hogan Electrical (PHE) Glanmire'),
  ],
  c4: [
    acct('SFI Australia Toowoomba'),
    acct('Savanna Energy'),
    acct('ENSIGN Australia', F.OVERDUE),
    acct('BUMA Meandu Mine'),
    acct('Boral Quarries Lawnton'),
    acct('Kogan Creek Mine'),
    acct('New Wilkie Energy'),
    acct('Yancoal CAMEBY DOWNS'),
    acct('MONADELPHOUS Chinchilla'),
    acct('Blackform Contracting'),
    acct('Nat Schmeider Chinchilla', F.NEW),
    acct('Sojitz Gregory Mining'),
    acct('Sojitz Meteor Downs South'),
  ],
  c5: [
    acct('Tasman Oil Tools Roma'),
    acct('Rayham Engineering Roma'),
    acct('Sharpe Engineering Roma'),
    acct('Exo Drill Roma'),
    acct('Wellpro Services Roma'),
    acct('Vertech Group Roma'),
    acct('Unico Australia Roma'),
    acct('Hofco Oilfield Services'),
    acct('Iron360 Oilfield Engineering'),
    acct('Cactus Wellhead Roma'),
    acct('Halliburton Roma'),
    acct('Coho Resources Roma'),
    acct('Wild Desert Oil & Gas'),
    acct('SANTOS Roma'),
    acct('Weatherford Australia'),
    acct('SLB Operations Base Roma'),
    acct('Upstream Production Services'),
  ],
  c6: [
    acct('Caneland Engineering Bundaberg'),
    acct('AMA Maintenance Alliance Biloela', F.OVERDUE),
    acct('FGCM Biloela', F.OVERDUE),
    acct('Batchfire Callide Management'),
    acct('Aeris Resources Cracow Mine'),
    acct('ORICA GLADSTONE', F.NEW),
    acct('Alpha HPA Gladstone'),
    acct('Wiggins Island Coal Terminal'),
    acct('BH Mining'),
    acct('Xtreme Engineering'),
    acct('Santos GLNG Gladstone'),
    acct('KAEFER Gladstone'),
    acct('ICE Engineering Gladstone'),
    acct('IMIS Gladstone'),
    acct('Fenner Gladstone'),
    acct('UGL Gladstone'),
    acct('MONADELPHOUS Gladstone'),
    acct('CONOCO PHILLIPS APLNG', F.OVERDUE),
    acct('SYNC LIFT'),
    acct('QNP Queensland Nitrates', F.OVERDUE),
  ],
  c7: [
    acct('Weir Minerals Rockhampton'),
    acct("JEFF'S WELDING North Rockhampton", F.OVERDUE),
    acct('Chauvel Industrial Services'),
    acct('Walton Mine Services', F.OVERDUE),
    acct('Coldwell Drilling', F.OVERDUE),
    acct('Qmag Rockhampton'),
    acct('Chj Engineering Yeppoon'),
    acct('All Industries Group Yeppoon'),
    acct('Chad Gibbons Yeppoon'),
    acct('FLEET INDUSTRIES Yeppoon'),
    acct('Heritage Minerals Mt Morgan'),
  ],
  c8: [
    acct('ABM Contractors Emerald'),
    acct('MCC Group Emerald'),
    acct('DGH Emerald', F.OVERDUE),
    acct('Sentinel Group Emerald'),
    acct('TS Global Emerald'),
    acct('ENSHAM RESOURCES', F.OVERDUE),
    acct('Fenner Emerald'),
    acct('Capricorn Mining'),
    acct('4T Consultants Emerald'),
    acct('Kestrel Coal'),
    acct('GOODLINE EMERALD', F.OVERDUE),
    acct('Central Highland Mining Services'),
    acct('CENTRAL HIGHLANDS FABRICATION'),
    acct('Walagullaby Welding Clermont'),
    acct('Harms Pipe Welding Clermont'),
    acct('Bennett Contracting Clermont'),
    acct('TerraCom Clermont'),
    acct('Glencore Coal Clermont'),
    acct('Glencore Coal Rolleston'),
  ],
  c9: [
    acct('Coronado Curragh Mine Blackwater', F.OVERDUE),
    acct('Anglo Coal Dawson Mine Moura'),
    acct('Anglo Coal Capcoal — AQM Aquila'),
    acct('Anglo Coal Capcoal — GCM German Creek'),
    acct('Anglo Coal Capcoal — LLM Lake Lindsay'),
    acct('Anglo Coal Capcoal — GTM Grass Tree'),
    acct('Realm Resources Foxleigh Mine'),
    acct('Middlemount Coal Mine'),
    acct('Glencore Oaky Creek'),
  ],
  c10: [
    acct('DAC Mining Services Eton', F.OVERDUE),
    acct('All Blast & Paint Services Bakers Creek'),
    acct('PCR Polyweld North Mackay'),
    acct('High Amp Maintenance'),
    acct('Golding Mackay'),
    acct('Comlek Group'),
    acct('Action Drill & Blast Mackay'),
    acct('Valmar Engineering Paget'),
    acct('Sandvik Mackay'),
    acct('D&T Hardchrome'),
    acct('D&T Hydraulics'),
    acct('Drillpro Mackay'),
    acct('TS Global Mackay'),
    acct('Pirtek Mackay'),
    acct('Somerset International'),
    acct('H-E Parts Mackay'),
    acct('Extreme Excavators'),
    acct('Hardcore Hydraulics'),
    acct('P.I Technical Services'),
    acct('Austin Engineering Mackay'),
    acct('AUSGROUP Industrial Services'),
    acct('MONADELPHOUS Mackay', F.OVERDUE),
    acct('Sirus Mining Solutions'),
    acct('Colemine Industries'),
    acct('Statick Mackay', F.OVERDUE),
    acct('D&D Industries Mirani', F.NEW),
  ],
  c11: [
    acct('Bravus Mining ADANI Belyando'),
    acct('Durack Civil Moranbah', F.OVERDUE),
    acct('Ausdrill Moranbah'),
    acct('Macmahon Mining/TMM Coppabella'),
    acct('South 32 Eagle Downs Winchester'),
  ],
  c1c2: [
    acct('Tri-Star Petroleum'),
    acct('Anglo American'),
    acct('Bowen Coking Coal'),
    acct('Idemitsu'),
    acct('Peabody Energy'),
    acct('MONADELPHOUS Brisbane'),
    acct('Metso Outotec'),
    acct('PHE HQ'),
    acct('Ampol Refineries'),
    acct('Rema Tip Top'),
    acct('Sandvik Brisbane'),
    acct('THIESS HQ', F.OVERDUE),
    acct('DRA Operations'),
    acct('Glencore HQ'),
    acct('Sitech Construction'),
    acct('GR Engineering'),
    acct('Harmony Gold'),
    acct('Aeris Resources Brisbane'),
    acct('Buma Australia'),
    acct('SEDGMAN'),
    acct('Viva Energy'),
    acct('Contract Resources'),
    acct('SOJITZ BLUE', F.OVERDUE),
    acct('Central Petroleum'),
    acct('Petros Solutions'),
    acct('Omega Oil & Gas', F.NEW),
    acct('X DDH1 Drilling'),
    acct('Brynes & Co/Western Auger'),
    acct('Mineral Technologies Carrara', F.PRIORITY),
    acct('Mineral Technologies HO Nerang'),
    acct('Roc-Drill Wacol', F.OVERDUE),
    acct('Mill Reline Technology Yatala', F.OVERDUE),
    acct('H-E Parts Yatala', F.OVERDUE),
    acct('Mining Wear Parts Yatala', F.OVERDUE),
    acct('New Hope Coal Acland'),
    acct('YABARBA QUARRY'),
  ],
};

const RUNS = [
  { num:1,  cycle:1, title:'Cluster 4 — Darling Downs / Toowoomba',               date:'2026-04-06', accounts: CL.c4 },
  { num:2,  cycle:1, title:'Cluster 5 — Roma / Surat Basin',                      date:'2026-04-13', accounts: CL.c5 },
  { num:3,  cycle:1, title:'Cluster 3 — Sunshine Coast / Noosa / Gympie',         date:'2026-04-20', accounts: CL.c3 },
  { num:4,  cycle:1, title:'Cluster 6 — Bundaberg / Biloela / Gladstone',         date:'2026-05-04', accounts: CL.c6 },
  { num:5,  cycle:1, title:'Cluster 7 — Rockhampton / Yeppoon / Mt Morgan',       date:'2026-05-11', accounts: CL.c7 },
  { num:6,  cycle:1, title:'Cluster 8 — Emerald / Capella / Clermont',            date:'2026-06-01', accounts: CL.c8 },
  { num:7,  cycle:1, title:'Cluster 9 — Middlemount / Moura / Blackwater',        date:'2026-06-08', accounts: CL.c9 },
  { num:8,  cycle:1, title:'Cluster 10 — Mackay / Paget',                         date:'2026-06-15', accounts: CL.c10 },
  { num:9,  cycle:1, title:'Cluster 11 — Moranbah / Isaac / Belyando',            date:'2026-07-06', accounts: CL.c11 },
  { num:10, cycle:1, title:'Clusters 1+2 — Brisbane Metro + South / GC',          date:'2026-07-13', accounts: CL.c1c2 },
  { num:11, cycle:2, title:'Cluster 4 — Darling Downs (2nd Cycle)',               date:'2026-08-03', accounts: CL.c4 },
  { num:12, cycle:2, title:'Cluster 5 — Roma / Surat Basin (2nd Cycle)',          date:'2026-08-10', accounts: CL.c5 },
  { num:13, cycle:2, title:'Cluster 6 — Gladstone / Biloela (2nd Cycle)',         date:'2026-08-24', accounts: CL.c6 },
  { num:14, cycle:2, title:'Cluster 7 — Rockhampton / Yeppoon (2nd Cycle)',       date:'2026-09-07', accounts: CL.c7 },
  { num:15, cycle:2, title:'Cluster 8 — Emerald / Capella / Clermont (2nd Cycle)',date:'2026-09-14', accounts: CL.c8 },
  { num:16, cycle:2, title:'Cluster 3 — Sunshine Coast (2nd Cycle)',              date:'2026-09-21', accounts: CL.c3 },
  { num:17, cycle:2, title:'Cluster 9 — Blackwater / Moura / Middlemount (2nd)',  date:'2026-10-05', accounts: CL.c9 },
  { num:18, cycle:2, title:'Cluster 10 — Mackay / Paget (2nd Cycle)',             date:'2026-10-12', accounts: CL.c10 },
  { num:19, cycle:2, title:'Cluster 11 — Moranbah / Isaac (2nd Cycle)',           date:'2026-10-19', accounts: CL.c11 },
  { num:20, cycle:2, title:'Clusters 1+2 — Brisbane Metro + South (2nd Cycle)',   date:'2026-10-26', accounts: CL.c1c2 },
  { num:21, cycle:3, title:'Cluster 4 — Darling Downs (3rd Cycle)',               date:'2026-11-02', accounts: CL.c4 },
  { num:22, cycle:3, title:'Cluster 5 — Roma (3rd Cycle)',                        date:'2026-11-09', accounts: CL.c5 },
  { num:23, cycle:3, title:'Cluster 6 — Gladstone / Biloela (3rd Cycle)',         date:'2026-11-16', accounts: CL.c6 },
  { num:24, cycle:3, title:'Cluster 7 — Rockhampton / Yeppoon (3rd Cycle)',       date:'2026-11-23', accounts: CL.c7 },
  { num:25, cycle:3, title:'Cluster 8 — Emerald / Clermont (3rd Cycle)',          date:'2026-12-07', accounts: CL.c8 },
  { num:26, cycle:3, title:'Cluster 1 — Brisbane Metro (Year-End)',               date:'2026-12-14', accounts: CL.c1c2 },
];

function getObjective(flag, cycle) {
  if (flag === F.PRIORITY) return 'PRIORITY re-engagement — critical account, long gap since last contact. Rebuild relationship, understand current tool requirements, present Milwaukee value proposition and new product range.';
  if (flag === F.OVERDUE)  return 'Re-engagement visit — account overdue. Rebuild relationship, understand current needs, introduce new Milwaukee products and active promotions.';
  if (flag === F.NEW)      return 'New account — first contact. Introduce Brock Giumelli / Milwaukee Tool Australia, understand business operations and current tool suppliers, identify product opportunities.';
  if (cycle === 3)         return 'Year-end visit — drive Q4 order commitments, secure December purchases before Christmas shutdown, maintain key account relationships.';
  if (cycle === 2)         return 'Follow-up sales runsheet — advance open quotes and product trials from previous visit, push for order commitments, deepen account relationship.';
  return 'Scheduled sales runsheet visit — review current stock levels, introduce new Milwaukee products and promotions, identify upcoming project requirements and opportunities.';
}

// ─── REST HELPERS ─────────────────────────────────────────────────────────────
function sfHeaders(sessionId) {
  return { 'Authorization': `Bearer ${sessionId}`, 'Content-Type': 'application/json' };
}

async function sfQuery(sessionId, instanceUrl, soql) {
  const r = await fetch(`${instanceUrl}/services/data/${API_VERSION}/query?q=${encodeURIComponent(soql)}`, {
    headers: sfHeaders(sessionId)
  });
  return r.json();
}

async function sfDescribe(sessionId, instanceUrl, sobject) {
  const r = await fetch(`${instanceUrl}/services/data/${API_VERSION}/sobjects/${sobject}/describe`, {
    headers: sfHeaders(sessionId)
  });
  return r.json();
}

async function sfPost(sessionId, instanceUrl, sobject, body) {
  if (DRY_RUN) {
    console.log(`  [DRY] ${sobject}: ${JSON.stringify(body).slice(0, 130)}`);
    return { id: 'DRY_ID', success: true };
  }
  const r = await fetch(`${instanceUrl}/services/data/${API_VERSION}/sobjects/${sobject}`, {
    method: 'POST',
    headers: sfHeaders(sessionId),
    body: JSON.stringify(body)
  });
  return r.json();
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
(async () => {
  // Load saved session
  if (!fs.existsSync(SESSION_FILE)) {
    console.error('No session file found. Run `node sf_save_session.js` first.');
    process.exit(1);
  }
  const { sessionId, instanceUrl } = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  console.log(`Session loaded from sf_session.json`);
  console.log(DRY_RUN ? '=== DRY RUN — no records will be created ===' : '=== LIVE — records WILL be created ===');
  if (ONLY_RUN) console.log(`=== Run ${ONLY_RUN} only ===\n`);

  // Test session
  const meResult = await sfQuery(sessionId, instanceUrl, `SELECT Id, Name FROM User WHERE Username = 'bgiumelli@ttibrands.com.au'`);
  if (meResult.errorCode) {
    console.error('Session invalid:', meResult.message);
    console.error('Run `node sf_save_session.js` to refresh.');
    process.exit(1);
  }
  console.log('Session OK. Connected as:', meResult.records[0]?.Name || 'Brock Giumelli');

  // ── Query Event field names ────────────────────────────────────────────────
  if (FIELDS) {
    console.log('\nQuerying Event field API names...');
    const desc = await sfDescribe(sessionId, instanceUrl, 'Event');
    console.log('Event fields:');
    desc.fields.forEach(f => {
      console.log(`  ${f.name.padEnd(40)} ${f.label.padEnd(40)} ${f.type}`);
    });
    return;
  }

  // ── Get RecordType ID ──────────────────────────────────────────────────────
  console.log('\nQuerying RecordTypes for Event...');
  const rtResult = await sfQuery(sessionId, instanceUrl, `SELECT Id, Name FROM RecordType WHERE SObjectType = 'Event'`);
  let RECORD_TYPE_ID = null;

  if (rtResult.records && rtResult.records.length) {
    console.log('Event RecordTypes:');
    rtResult.records.forEach(rt => console.log(`  [${rt.Id}] ${rt.Name}`));
    const rt = rtResult.records.find(r => r.Name.toLowerCase().includes('runsheet') || r.Name.toLowerCase().includes('run sheet'));
    if (rt) {
      RECORD_TYPE_ID = rt.Id;
      console.log(`Using: ${rt.Name} (${rt.Id})`);
    } else {
      console.log('No Runsheet RecordType found. Will create without RecordTypeId.');
    }
  }

  console.log(`Using: Objective__c, Activity_Record_Type__c = 'Sales Runsheet', Act_sub_type_Industrial__c = 'Sales Call'`);

  // ── Build account ID map ───────────────────────────────────────────────────
  const runsToProcess = ONLY_RUN ? RUNS.filter(r => r.num === ONLY_RUN) : RUNS;
  const allNames = [...new Set(runsToProcess.flatMap(r => r.accounts.map(a => a.name)))];
  console.log(`\nQuerying ${allNames.length} account names...`);

  const accountIdMap = {};
  const BATCH = 50;
  for (let i = 0; i < allNames.length; i += BATCH) {
    const batch = allNames.slice(i, i + BATCH);
    const inClause = batch.map(n => `'${n.replace(/'/g, "\\'")}'`).join(', ');
    const qr = await sfQuery(sessionId, instanceUrl, `SELECT Id, Name FROM Account WHERE Name IN (${inClause})`);
    if (qr.records) qr.records.forEach(acc => { accountIdMap[acc.Name] = acc.Id; });
  }
  const found  = Object.keys(accountIdMap).length;
  const missed = allNames.filter(n => !accountIdMap[n]);
  console.log(`Found ${found}/${allNames.length} accounts.`);
  if (missed.length) {
    console.log(`Not in SF (${missed.length}): ${missed.join(', ')}`);
  }

  // ── Create events ──────────────────────────────────────────────────────────
  let created = 0, errors = 0;
  const failed = [];

  for (const run of runsToProcess) {
    console.log(`\n--- Run ${run.num}: ${run.title} (${run.date}) ---`);
    for (const a of run.accounts) {
      const subject   = `Sales Runsheet — ${a.name}`;
      const objective = getObjective(a.flag, run.cycle);
      const startDT   = `${run.date}T06:00:00${TZ_OFFSET}`;
      const endDT     = `${run.date}T07:00:00${TZ_OFFSET}`;
      const whatId    = accountIdMap[a.name] || null;

      const body = {
        Subject: subject,
        StartDateTime: startDT,
        EndDateTime: endDT,
        Objective__c: objective,
        Activity_Record_Type__c: 'Sales Runsheet',
        Act_sub_type_Industrial__c: 'Sales Call',
        ...(whatId ? { WhatId: whatId } : {}),
        ...(RECORD_TYPE_ID ? { RecordTypeId: RECORD_TYPE_ID } : {}),
      };

      process.stdout.write(`  ${a.name.padEnd(45)} `);
      const result = await sfPost(sessionId, instanceUrl, 'Event', body);

      if (result.success || result.id) {
        const idStr = DRY_RUN ? '' : ` [${result.id}]`;
        console.log(`✓${idStr}`);
        created++;
      } else {
        const msg = Array.isArray(result) ? result.map(e => e.message).join('; ') : JSON.stringify(result);
        console.log(`✗ ${msg.slice(0, 80)}`);
        failed.push({ run: run.num, account: a.name, error: msg });
        errors++;
      }

      if (!DRY_RUN) await new Promise(r => setTimeout(r, 150));
    }
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════');
  console.log(` ${DRY_RUN ? '[DRY RUN] ' : ''}${created} events ${DRY_RUN ? 'would be' : 'CREATED'}, ${errors} errors`);
  if (missed.length) console.log(` ${missed.length} accounts not found in SF (created without Related To)`);
  console.log('═══════════════════════════════════════════');
  if (failed.length) {
    console.log('\nFailed:');
    failed.forEach(f => console.log(`  Run ${f.run} — ${f.account}: ${f.error}`));
  }
})().catch(e => {
  console.error('Fatal:', e.message);
  process.exit(1);
});
