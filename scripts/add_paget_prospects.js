const fs = require('fs');
const path = require('path');

const TEAM = path.resolve(__dirname, '..');

const newAccounts = [
  {name:"Coalroc Contractors",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"41 Michelmore Street, Paget QLD 4740",phone:"07 4944 5700"},
  {name:"CQMS Razer",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"36 Enterprise Street, Paget QLD 4740",phone:"07 4963 9800"},
  {name:"Epiroc Australia - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"24 Dozer Drive, Paget QLD 4740",phone:"07 4968 1300"},
  {name:"Force Equipment",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"31 Caterpillar Drive, Paget QLD 4740",phone:"07 4952 1000"},
  {name:"Wisely Group",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"2 Interlink Court, Paget QLD 4740",phone:"1300 947 359"},
  {name:"Downer Group - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"17 Southgate Drive, Paget QLD 4740",phone:"1800 369 637"},
  {name:"BTP Parts",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"191 Connors Road, Paget QLD 4740",phone:"07 4952 9600"},
  {name:"Nepean Longwall",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"Cnr Southgate Dr & Maggiolo Dr, Paget QLD 4740",phone:"07 4944 5500"},
  {name:"3D Engineering Services",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"49-57 Commercial Avenue, Paget QLD 4740",phone:"07 4998 5484"},
  {name:"DGH Engineering - Paget",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"14-18 Boundary Road, Paget QLD 4740",phone:"07 4968 2900"},
  {name:"All Metal Solutions",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"7-9 Southgate Drive, Paget QLD 4740",phone:"07 4952 2255"},
  {name:"Forge Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"19b John Vella Drive, Paget QLD 4740",phone:"07 4952 6888"},
  {name:"Origin Group",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"38-40 Centurion Drive, Paget QLD 4740",phone:"07 4959 3100"},
  {name:"Paget Welding & Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"83 Connors Road, Paget QLD 4740",phone:"07 4952 1011"},
  {name:"ABC Heavy Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"35 Commercial Avenue, Paget QLD 4740",phone:"07 4952 3444"},
  {name:"Mackay Harbour Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"11 Iridium Drive, Paget QLD 4740",phone:"07 4951 1422"},
  {name:"Central Qld Production & Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"12 John Vella Drive, Paget QLD 4740",phone:"07 4952 5101"},
  {name:"MADD Industries",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"7 Ginger Street, Paget QLD 4740",phone:"07 4952 6012"},
  {name:"Sacca Heavy Repairs",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"87-93 Boundary Road East, Paget QLD 4740",phone:"07 4952 3251"},
  {name:"Absolute Enterprises",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"22-30 Transport Avenue, Paget QLD 4740",phone:"07 4952 5022"},
  {name:"Stegrah Mobile Maintenance",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"4 Elvin Street, Paget QLD 4740",phone:"07 4960 1639"},
  {name:"Haynes Mechanical",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"51-53 Southgate Drive, Paget QLD 4740",phone:"07 4952 9700"},
  {name:"Torque Enterprises",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"6 Dozer Drive, Paget QLD 4740",phone:"07 4952 5081"},
  {name:"AJ Flamecontrol",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"6/25 Transport Avenue, Paget QLD 4740",phone:"07 4955 4054"},
  {name:"CQ Hydraulics",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"15 Ginger Street, Paget QLD 4740",phone:"07 4952 5621"},
  {name:"Sammut Harvester & Hydraulics",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"48 Central Park Drive, Paget QLD 4740",phone:"07 4952 4450"},
  {name:"Tincone Industrial Services",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"247 Boundary Road East, Paget QLD 4740",phone:"07 4998 5290"},
  {name:"Bridgestone Mining Solutions - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"127-131 Connors Road, Paget QLD 4740",phone:"07 4963 9200"},
  {name:"ESS Engineering - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"1 Progress Street, Paget QLD 4740",phone:"07 4952 2994"},
  {name:"BlastOne - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"17 Success Street, Paget QLD 4740",phone:"07 4968 4000"},
  {name:"Universal Cranes NQ",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"135-139 Diesel Drive, Paget QLD 4740",phone:"07 4952 6998"},
  {name:"NQ Group Heavy Haulage",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"263 Connors Road, Paget QLD 4740",phone:"07 4952 3450"},
  {name:"Rapid Electrical - Paget",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"58 Elvin Street, Paget QLD 4740",phone:"07 4951 4799"},
  {name:"Southern Cross Industrial Group",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"24-32 Interlink Court, Paget QLD 4740",phone:"07 4842 9800"},
  {name:"NB Industries",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"24 Iridium Drive, Paget QLD 4740",phone:"07 4952 3931"},
  {name:"D.A.C Mining Services",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"Unit 5, 20 Caterpillar Drive, Paget QLD 4740",phone:"07 4863 4760"},
  {name:"CQ Field Mining Services",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"19 Connors Road, Paget QLD 4740",phone:"07 4952 6557"},
  {name:"Independent Mining Services",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"33 Diesel Drive, Paget QLD 4740",phone:"07 4952 3310"},
  {name:"Anything Earthmoving",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"19 Interlink Court, Paget QLD 4740",phone:"07 4952 6866"},
  {name:"BDS Mechanical Repairs",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"17 Southgate Drive, Paget QLD 4740",phone:"07 4952 3667"},
  {name:"Cove Engineering",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"1/8 Iridium Drive, Paget QLD 4740",phone:"07 4952 5242"},
  {name:"HMA Greenbank",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"22-30 Southgate Drive, Paget QLD 4740",phone:"07 4998 6900"},
  {name:"SIMCO Mining Products",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"2 Platinum Court, Paget QLD 4740",phone:"07 4952 5855"},
  {name:"Interlloy - Mackay",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"20 John Vella Drive, Paget QLD 4740",phone:"07 4952 5000"},
  {name:"Complete Tyre Management",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"27-29 Connors Road, Paget QLD 4740",phone:"07 4952 3014"},
  {name:"Precise Corporation (PTC)",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"Cnr Success St & Boundary Rd, Paget QLD 4740",phone:"07 4998 5555"},
  {name:"Field Engineers",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"Unit 8, 38-42 Margaret Vella Drive, Paget QLD 4740",phone:"1300 854 782"},
  {name:"PBC Compliancing",city:"Paget",state:"QLD",lastActivity:"",cluster:10,address:"17 Ginger Street, Paget QLD 4740",phone:"0438 590 038"},
];

// Patch accounts.html
const accountsPath = path.join(TEAM, 'accounts.html');
let html = fs.readFileSync(accountsPath, 'utf8');

// Find the end of ACCOUNTS_BASE array: the first `}];` after `const ACCOUNTS_BASE`
const baseStart = html.indexOf('const ACCOUNTS_BASE');
if (baseStart === -1) { console.error('Could not find ACCOUNTS_BASE'); process.exit(1); }

const arrayEnd = html.indexOf('}];', baseStart);
if (arrayEnd === -1) { console.error('Could not find end of ACCOUNTS_BASE array'); process.exit(1); }

// Insert before the `];`
const insertStr = ',' + newAccounts.map(a => JSON.stringify(a)).join(',');
html = html.slice(0, arrayEnd + 1) + insertStr + html.slice(arrayEnd + 1);
fs.writeFileSync(accountsPath, html, 'utf8');
console.log('accounts.html: Added ' + newAccounts.length + ' new Paget prospects (' + (baseStart) + ')');
console.log('Total accounts now searchable in accounts.html');
