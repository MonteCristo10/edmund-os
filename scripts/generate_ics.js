/**
 * generate_ics.js — Generate monthly ICS calendar files for Outlook
 * One all-day event per run, with accounts listed in description.
 * Output: Brock's Inbox/Milwaukee/Calendar/[Month]_2026.ics
 */

const fs   = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, "../Brock's Inbox/Milwaukee/Calendar");
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── DATA ─────────────────────────────────────────────────────────────────────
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
  { num:1,  month:'April',     cycle:1, hardDate:false, title:'Darling Downs / Toowoomba',        date:'20260406', accounts: CL.c4 },
  { num:2,  month:'April',     cycle:1, hardDate:true,  title:'Roma / Surat Basin',               date:'20260413', accounts: CL.c5 },
  { num:3,  month:'April',     cycle:1, hardDate:false, title:'Sunshine Coast / Noosa / Gympie',  date:'20260420', accounts: CL.c3 },
  { num:4,  month:'May',       cycle:1, hardDate:false, title:'Bundaberg / Biloela / Gladstone',  date:'20260504', accounts: CL.c6 },
  { num:5,  month:'May',       cycle:1, hardDate:false, title:'Rockhampton / Yeppoon',            date:'20260511', accounts: CL.c7 },
  { num:6,  month:'June',      cycle:1, hardDate:false, title:'Emerald / Capella / Clermont',     date:'20260601', accounts: CL.c8 },
  { num:7,  month:'June',      cycle:1, hardDate:false, title:'Middlemount / Moura / Blackwater', date:'20260608', accounts: CL.c9 },
  { num:8,  month:'June',      cycle:1, hardDate:false, title:'Mackay / Paget',                   date:'20260615', accounts: CL.c10 },
  { num:9,  month:'July',      cycle:1, hardDate:false, title:'Moranbah / Isaac / Belyando',      date:'20260706', accounts: CL.c11 },
  { num:10, month:'July',      cycle:1, hardDate:false, title:'Brisbane Metro + South / GC',      date:'20260713', accounts: CL.c1c2 },
  { num:11, month:'August',    cycle:2, hardDate:false, title:'Darling Downs (2nd Cycle)',         date:'20260803', accounts: CL.c4 },
  { num:12, month:'August',    cycle:2, hardDate:false, title:'Roma / Surat Basin (2nd Cycle)',    date:'20260810', accounts: CL.c5 },
  { num:13, month:'August',    cycle:2, hardDate:false, title:'Gladstone / Biloela (2nd Cycle)',   date:'20260824', accounts: CL.c6 },
  { num:14, month:'September', cycle:2, hardDate:false, title:'Rockhampton / Yeppoon (2nd Cycle)', date:'20260907', accounts: CL.c7 },
  { num:15, month:'September', cycle:2, hardDate:false, title:'Emerald / Clermont (2nd Cycle)',    date:'20260914', accounts: CL.c8 },
  { num:16, month:'September', cycle:2, hardDate:false, title:'Sunshine Coast (2nd Cycle)',        date:'20260921', accounts: CL.c3 },
  { num:17, month:'October',   cycle:2, hardDate:false, title:'Blackwater / Moura (2nd Cycle)',    date:'20261005', accounts: CL.c9 },
  { num:18, month:'October',   cycle:2, hardDate:false, title:'Mackay / Paget (2nd Cycle)',        date:'20261012', accounts: CL.c10 },
  { num:19, month:'October',   cycle:2, hardDate:false, title:'Moranbah / Isaac (2nd Cycle)',      date:'20261019', accounts: CL.c11 },
  { num:20, month:'October',   cycle:2, hardDate:false, title:'Brisbane Metro (2nd Cycle)',        date:'20261026', accounts: CL.c1c2 },
  { num:21, month:'November',  cycle:3, hardDate:false, title:'Darling Downs (3rd Cycle)',         date:'20261102', accounts: CL.c4 },
  { num:22, month:'November',  cycle:3, hardDate:false, title:'Roma (3rd Cycle)',                  date:'20261109', accounts: CL.c5 },
  { num:23, month:'November',  cycle:3, hardDate:false, title:'Gladstone / Biloela (3rd Cycle)',   date:'20261116', accounts: CL.c6 },
  { num:24, month:'November',  cycle:3, hardDate:false, title:'Rockhampton / Yeppoon (3rd Cycle)', date:'20261123', accounts: CL.c7 },
  { num:25, month:'December',  cycle:3, hardDate:false, title:'Emerald / Clermont (3rd Cycle)',    date:'20261207', accounts: CL.c8 },
  { num:26, month:'December',  cycle:3, hardDate:false, title:'Brisbane Metro (Year-End)',         date:'20261214', accounts: CL.c1c2 },
];

function flagLabel(flag) {
  if (flag === F.OVERDUE)  return ' [OVERDUE]';
  if (flag === F.NEW)      return ' [NEW]';
  if (flag === F.PRIORITY) return ' [PRIORITY]';
  return '';
}

// Next day for DTEND (all-day events need +1 day)
function nextDay(yyyymmdd) {
  const y = parseInt(yyyymmdd.slice(0,4));
  const m = parseInt(yyyymmdd.slice(4,6)) - 1;
  const d = parseInt(yyyymmdd.slice(6,8));
  const next = new Date(y, m, d + 1);
  const mm = String(next.getMonth()+1).padStart(2,'0');
  const dd = String(next.getDate()).padStart(2,'0');
  return `${next.getFullYear()}${mm}${dd}`;
}

// Format date for display: 20260406 -> 6 Apr 2026
function fmtDate(yyyymmdd) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const d = parseInt(yyyymmdd.slice(6,8));
  const m = parseInt(yyyymmdd.slice(4,6)) - 1;
  const y = yyyymmdd.slice(0,4);
  return `${d} ${months[m]} ${y}`;
}

// Fold long lines per RFC 5545 (max 75 chars, continuation lines start with space)
function foldLine(line) {
  if (line.length <= 75) return line;
  let result = '';
  let pos = 0;
  while (pos < line.length) {
    if (pos === 0) {
      result += line.slice(0, 75);
      pos = 75;
    } else {
      result += '\r\n ' + line.slice(pos, pos + 74);
      pos += 74;
    }
  }
  return result;
}

// Escape ICS text
function esc(s) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

// Unique UID generator
let uidCounter = 1;
function makeUID(runNum, suffix) {
  return `run${runNum}-${suffix}-${uidCounter++}@milwaukeetool-brock`;
}

// ─── GROUP RUNS BY MONTH ─────────────────────────────────────────────────────
const months = [...new Set(RUNS.map(r => r.month))];

let totalEvents = 0;
const files = [];

months.forEach(month => {
  const runsInMonth = RUNS.filter(r => r.month === month);
  const year = '2026';

  const events = [];

  runsInMonth.forEach(run => {
    // Build account list for description
    const accountLines = run.accounts.map((a, i) =>
      `${i+1}. ${a.name}${flagLabel(a.flag)}`
    ).join('\\n');

    const cycleLabel = run.cycle > 1 ? ` — Cycle ${run.cycle}` : '';
    const hardLabel  = run.hardDate ? ' *** HARD DATE ***' : '';
    const summary    = `Run ${run.num} — ${run.title}${cycleLabel}${hardLabel}`;
    const desc = `Milwaukee Tool — Sales Runsheet Week\\n` +
                 `${run.accounts.length} accounts\\n` +
                 `${fmtDate(run.date)}\\n\\n` +
                 `ACCOUNTS:\\n${accountLines}\\n\\n` +
                 `Enter each account as a Sales Runsheet event in Salesforce:\\n` +
                 `Start: 6:00 AM · End: 7:00 AM · Type: Sales RunSheet JSS`;

    events.push(
      `BEGIN:VEVENT`,
      foldLine(`UID:${makeUID(run.num, 'run')}`),
      `DTSTART;VALUE=DATE:${run.date}`,
      `DTEND;VALUE=DATE:${nextDay(run.date)}`,
      foldLine(`SUMMARY:${esc(summary)}`),
      foldLine(`DESCRIPTION:${esc(desc)}`),
      `CATEGORIES:Milwaukee Sales Run`,
      `STATUS:CONFIRMED`,
      `TRANSP:TRANSPARENT`,
      `END:VEVENT`
    );
    totalEvents++;
  });

  const icsLines = [
    `BEGIN:VCALENDAR`,
    `VERSION:2.0`,
    `PRODID:-//Milwaukee Tool Australia//Sales Runs 2026//EN`,
    `CALSCALE:GREGORIAN`,
    `METHOD:PUBLISH`,
    `X-WR-CALNAME:Milwaukee Sales Runs — ${month} ${year}`,
    `X-WR-TIMEZONE:Australia/Brisbane`,
    ...events,
    `END:VCALENDAR`,
  ];

  const icsContent = icsLines.join('\r\n');
  const filename   = `${month}_2026_Sales_Runs.ics`;
  const filepath   = path.join(OUT_DIR, filename);
  fs.writeFileSync(filepath, icsContent, 'utf8');
  files.push({ filename, runs: runsInMonth.map(r => `Run ${r.num}`).join(', ') });
  console.log(`✓ ${filename}  (${runsInMonth.length} runs: ${runsInMonth.map(r => `Run ${r.num}`).join(', ')})`);
});

console.log(`\n${totalEvents} calendar events across ${files.length} ICS files`);
console.log(`Saved to: Brock's Inbox/Milwaukee/Calendar/`);
console.log('\nTo import into Outlook: File → Open & Export → Import/Export → Import an iCalendar (.ics)');
