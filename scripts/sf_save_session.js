/**
 * sf_save_session.js — Login to Salesforce via Azure SSO and save session
 *
 * Run this FIRST. When browser opens, approve MFA on your phone immediately.
 * Session will be saved to sf_session.json for use by sf_build_runs.js
 *
 * Usage: node sf_save_session.js
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = path.join(__dirname, 'sf_session.json');
const SF_INSTANCE  = 'https://ttibrandsanz.my.salesforce.com';
const API_VERSION  = 'v59.0';

(async () => {
  // Check for existing valid session
  if (fs.existsSync(SESSION_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
      const age = (Date.now() - saved.timestamp) / 1000 / 60 / 60;
      if (age < 7) {
        console.log(`Existing session found (${age.toFixed(1)}h old). Testing it...`);
        const fetch = require('node-fetch');
        const test = await fetch(`${SF_INSTANCE}/services/data/${API_VERSION}/query?q=SELECT+Id+FROM+User+LIMIT+1`, {
          headers: { 'Authorization': `Bearer ${saved.sessionId}` }
        }).then(r => r.json());

        if (test.records) {
          console.log('Session is still valid! No login needed.');
          console.log(`Session ID: ${saved.sessionId.slice(0, 30)}...`);
          console.log('\nYou can now run: node sf_build_runs.js');
          return;
        }
        console.log('Session expired. Logging in fresh...');
      } else {
        console.log(`Session is ${age.toFixed(1)}h old — too old. Logging in fresh...`);
      }
    } catch(e) {
      console.log('Could not read existing session. Logging in fresh...');
    }
  }

  const browser = await chromium.launch({ headless: false, slowMo: 300 });
  const context  = await browser.newContext();
  const page     = await context.newPage();
  page.setDefaultTimeout(30000);

  console.log('Opening Salesforce...');
  await page.goto('https://ttibrandsanz.lightning.force.com');
  await page.waitForTimeout(2000);

  // Azure SSO login
  const azureBtn = page.locator('text=/azure/i').first();
  if (await azureBtn.count()) {
    await azureBtn.click();
    await page.waitForTimeout(2000);

    const emailField = page.locator('input[type=email], #i0116').first();
    if (await emailField.count()) {
      await emailField.fill('bgiumelli@ttibrands.com.au');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2000);

      const pwField = page.locator('input[type=password], #i0118').first();
      if (await pwField.count()) {
        await pwField.fill('MissionB1026!@');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);
      }
    }
  }

  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   APPROVE THE MFA REQUEST ON YOUR PHONE NOW       ║');
  console.log('║   Open Microsoft Authenticator — enter number     ║');
  console.log('║   Waiting up to 3 minutes...                      ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');

  try {
    await page.waitForURL('**/lightning/**', { timeout: 180000 });
  } catch (e) {
    console.error('\nTimed out waiting for login. Run this script again and approve MFA quickly.');
    await browser.close();
    process.exit(1);
  }

  await page.waitForTimeout(3000);
  console.log('Logged in! Extracting session...');

  // Extract session ID from cookies
  const cookies = await context.cookies();
  const sidCookie = cookies.find(c => c.name === 'sid');

  if (!sidCookie) {
    // Try to get from page
    await page.goto(`${SF_INSTANCE}/secur/frontdoor.jsp`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    const cookies2 = await context.cookies();
    const sid2 = cookies2.find(c => c.name === 'sid');
    if (!sid2) {
      console.error('Could not find session cookie. Screenshot saved.');
      await page.screenshot({ path: 'C:\\Users\\Zatara\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\sf_session_fail.png' });
      await browser.close();
      process.exit(1);
    }
    sidCookie = sid2;
  }

  const sessionData = {
    sessionId: sidCookie.value,
    instanceUrl: SF_INSTANCE,
    timestamp: Date.now()
  };

  fs.writeFileSync(SESSION_FILE, JSON.stringify(sessionData, null, 2));
  console.log(`\nSession saved to sf_session.json`);
  console.log(`Session ID: ${sidCookie.value.slice(0, 30)}...`);
  console.log('\n✓ You can now close the browser and run:');
  console.log('    node sf_build_runs.js --dry --run 2    (test with Run 2 first)');
  console.log('    node sf_build_runs.js                  (create all 340 events)');

  await browser.close();
})().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
