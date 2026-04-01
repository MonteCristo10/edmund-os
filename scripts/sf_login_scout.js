const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 400 });
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);

  const SCREENSHOTS = 'C:\\Users\\brock\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\';

  console.log('Opening Salesforce...');
  await page.goto('https://ttibrandsanz.lightning.force.com');
  await page.waitForTimeout(2000);

  // Click Azure SSO
  const azureBtn = page.locator('text=/azure/i').first();
  if (await azureBtn.count()) {
    console.log('Clicking Azure SSO...');
    await azureBtn.click();
    await page.waitForTimeout(2000);

    // Fill email
    const emailField = page.locator('input[type=email], input[name=loginfmt], #i0116').first();
    if (await emailField.count()) {
      await emailField.fill('bgiumelli@ttibrands.com.au');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2000);

      // Fill password
      const pwField = page.locator('input[type=password], input[name=passwd], #i0118').first();
      if (await pwField.count()) {
        await pwField.fill('MissionB1026!@');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: SCREENSHOTS + 'sf_mfa_prompt.png' });
        console.log('');
        console.log('======================================================');
        console.log('  MFA REQUIRED — CHECK YOUR AUTHENTICATOR APP NOW');
        console.log('  Approve the sign-in request on your phone.');
        console.log('  Waiting up to 3 minutes...');
        console.log('======================================================');
        console.log('');
      }
    }
  }

  // Wait up to 3 minutes for MFA approval and redirect to Salesforce
  try {
    await page.waitForURL('**/lightning/**', { timeout: 180000 });
    console.log('MFA approved! Now on Salesforce.');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: SCREENSHOTS + 'sf_home.png' });
    console.log('SF home screenshot saved.');
  } catch (e) {
    console.log('Timed out waiting for Salesforce. Current URL:', page.url());
    await page.screenshot({ path: SCREENSHOTS + 'sf_timeout.png' });
    await browser.close();
    return;
  }

  // --- SCOUT THE SALES RUNSHEET FORM ---
  console.log('\n--- Scouting Sales Runsheet form ---');

  // Navigate to New Event
  await page.goto('https://ttibrandsanz.my.salesforce.com/00U/e');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: SCREENSHOTS + 'sf_new_event_std.png' });
  console.log('New Event (standard) screenshot saved.');

  // Try Lightning new event URL
  await page.goto('https://ttibrandsanz.lightning.force.com/lightning/o/Event/new');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: SCREENSHOTS + 'sf_new_event_lightning.png' });
  console.log('New Event (Lightning) screenshot saved.');
  console.log('URL:', page.url());

  // Check for record type selector (Sales Runsheet)
  const pageText = await page.textContent('body');
  const hasSalesRunsheet = pageText.toLowerCase().includes('runsheet') || pageText.toLowerCase().includes('sales run');
  console.log('Sales Runsheet visible on page:', hasSalesRunsheet);

  // List all form labels visible
  const labels = await page.locator('label, .slds-form-element__label, legend').allTextContents();
  console.log('Form labels found:', labels.filter(l => l.trim()).slice(0, 30));

  // List all selects/inputs
  const selects = await page.locator('select').allTextContents();
  console.log('Select options:', selects.slice(0, 10));

  // Check record type picker
  const rtPicker = page.locator('text=/record type|Sales Runsheet/i').first();
  const hasRT = await rtPicker.count();
  console.log('Record type picker found:', hasRT > 0);
  if (hasRT) {
    await page.screenshot({ path: SCREENSHOTS + 'sf_record_type.png' });
    console.log('Record type picker screenshot saved.');
    // Click Sales Runsheet if visible
    const srOption = page.locator('text=/Sales Runsheet/i').first();
    if (await srOption.count()) {
      console.log('Clicking Sales Runsheet option...');
      await srOption.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: SCREENSHOTS + 'sf_runsheet_form.png' });
      console.log('Sales Runsheet form screenshot saved.');
      const formLabels = await page.locator('label, .slds-form-element__label').allTextContents();
      console.log('Sales Runsheet form labels:', formLabels.filter(l => l.trim()));
    }
  }

  // Check what button/next options exist
  const buttons = await page.locator('button').allTextContents();
  console.log('Buttons on page:', buttons.filter(b => b.trim()).slice(0, 20));

  await page.screenshot({ path: SCREENSHOTS + 'sf_scout_final.png' });
  console.log('\nAll screenshots saved to Team Inbox/Claude/');
  console.log('Review sf_new_event_lightning.png and sf_runsheet_form.png');
  console.log('\nBrowser staying open. Press Ctrl+C when done.');

  await page.waitForTimeout(120000);
  await browser.close();
})().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
