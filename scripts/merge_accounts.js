const XLSX = require('./node_modules/xlsx');
const fs = require('fs');

// Proper CSV parser
function parseCSV(text) {
  const lines = text.split('\n');
  const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = [];
    let cur = '', inQ = false;
    for (let c = 0; c < line.length; c++) {
      if (line[c] === '"') { inQ = !inQ; }
      else if (line[c] === ',' && !inQ) { cols.push(cur); cur = ''; }
      else { cur += line[c]; }
    }
    cols.push(cur);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx] || ''; });
    rows.push(obj);
  }
  return rows;
}

// Load CSV
const csvText = fs.readFileSync('C:/Users/brock/OneDrive/Desktop/AI_Life_OS/Team Inbox/Claude/Milwaukee/1. Projects/Sales Cycle 2026/Brock_Accounts_GoogleMaps_Import_v2.csv', 'utf8');
const csvData = parseCSV(csvText);
const csvMap = {};
csvData.forEach(r => {
  const name = (r['Name'] || '').trim();
  if (name) csvMap[name.toLowerCase()] = { phone: (r['Phone'] || '').trim(), google_address: (r['Address'] || '').trim() };
});

// Load Territory file All Accounts sheet
const tf = XLSX.readFile('C:/Users/brock/OneDrive/Desktop/AI_Life_OS/Team Inbox/Claude/Milwaukee/1. Projects/Sales Cycle 2026/Brock_Accounts_by_Territory.xlsx');
const tws = tf.Sheets['All Accounts'];
const traw = XLSX.utils.sheet_to_json(tws).slice(1);
const territoryData = traw.map(r => ({
  account_name: (r['All Accounts \u2014 Complete List  \u2014  199 Accounts'] || '').trim(),
  city: (r['__EMPTY'] || '').trim(),
  street: (r['__EMPTY_1'] || '').trim(),
  full_address: (r['__EMPTY_2'] || '').trim(),
  territory: (r['__EMPTY_3'] || '').trim(),
  revenue: r['__EMPTY_4'] || null,
  last_activity: r['__EMPTY_5'] || '',
  account_type: (r['__EMPTY_6'] || '').trim()
})).filter(r => r.account_name);

// Load Salesforce
const sfWb = XLSX.readFile('C:/Users/brock/OneDrive/Desktop/AI_Life_OS/Team Inbox/Claude/Milwaukee/1. Projects/Sales Cycle 2026/Brock_ACC_Salesforce_Export.xls');
const sws = sfWb.Sheets[sfWb.SheetNames[0]];
const sfRaw = XLSX.utils.sheet_to_json(sws);
const xlDate = n => {
  if (typeof n === 'number') {
    const d = new Date(Math.round((n - 25569) * 86400 * 1000));
    return d.toLocaleDateString('en-AU');
  }
  return n || '';
};
const sfMap = {};
sfRaw.forEach(r => {
  const name = (r['Account Name'] || '').trim();
  if (name) sfMap[name.toLowerCase()] = {
    state: (r['Physical State'] || '').trim(),
    account_owner: (r['Account Owner'] || '').trim(),
    sf_last_activity: xlDate(r['Last Activity']),
    sf_last_modified: xlDate(r['Last Modified Date'])
  };
});

// Merge
const merged = territoryData.map((acc, i) => {
  const key = acc.account_name.toLowerCase();
  const sfRec = sfMap[key] || {};
  const csvRec = csvMap[key] || {};
  const addrParts = acc.full_address.split(',').map(s => s.trim());
  const stateVal = sfRec.state || (addrParts.find(p => /^(QLD|NSW|NT|WA|SA|VIC|TAS|ACT|Queensland)$/.test(p)) || 'QLD');
  const postcodeMatch = acc.full_address.match(/\b(\d{4})\b/);
  const postcode = postcodeMatch ? postcodeMatch[1] : '';
  return {
    id: i + 1,
    account_name: acc.account_name,
    account_type: acc.account_type,
    account_owner: sfRec.account_owner || 'Brock Giumelli',
    territory: acc.territory,
    street_address: acc.street,
    city: acc.city,
    state: stateVal,
    postcode: postcode,
    full_address: acc.full_address,
    phone: csvRec.phone || '',
    revenue: acc.revenue || null,
    last_activity: acc.last_activity || sfRec.sf_last_activity || '',
    sf_last_modified: sfRec.sf_last_modified || '',
    contact_name: '',
    contact_phone: '',
    contact_email: '',
    notes: ''
  };
});

const outPath = "C:/Users/brock/OneDrive/Desktop/AI_Life_OS/Brock's Inbox/Milwaukee/accounts_master_2026.json";
fs.writeFileSync(outPath, JSON.stringify(merged, null, 2));
console.log('Written', merged.length, 'accounts to', outPath);

// Also print first 5 for verification
console.log('\nSample (first 5):');
console.log(JSON.stringify(merged.slice(0, 5), null, 2));
