const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 600 });
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);

  console.log('Opening Salesforce...');
  await page.goto('https://ttibrandsanz.lightning.force.com');
  await page.waitForTimeout(2000);
  console.log('URL after load:', page.url());
  console.log('Title:', await page.title());

  // Screenshot to see login page
  await page.screenshot({ path: 'C:\\Users\\Zatara\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\sf_login.png' });
  console.log('Screenshot saved to Team Inbox/Claude/sf_login.png');

  // Check if there's a Microsoft/Azure SSO button
  const buttons = await page.locator('button, a, input[type=submit]').allTextContents();
  console.log('Buttons/links on page:', buttons.filter(t => t.trim()).slice(0, 20));

  // Check for "Sign in with Microsoft" or similar
  const azureBtn = page.locator('text=/microsoft|azure|sso|single sign/i').first();
  const hasAzure = await azureBtn.count();
  console.log('Azure/SSO button found:', hasAzure > 0);

  if (hasAzure) {
    console.log('Clicking SSO button...');
    await azureBtn.click();
    await page.waitForTimeout(3000);
    console.log('URL after SSO click:', page.url());
    await page.screenshot({ path: 'C:\\Users\\Zatara\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\sf_azure.png' });
    console.log('Azure screenshot saved');

    // Try filling Azure login
    const emailField = page.locator('input[type=email], input[name=loginfmt], #i0116').first();
    if (await emailField.count()) {
      console.log('Filling Azure email...');
      await emailField.fill('bgiumelli@ttibrands.com.au');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'C:\\Users\\Zatara\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\sf_azure2.png' });
      console.log('After email - screenshot saved');

      const pwField = page.locator('input[type=password], input[name=passwd], #i0118').first();
      if (await pwField.count()) {
        console.log('Filling password...');
        await pwField.fill('MissionB1026!@');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(4000);
        console.log('URL after password:', page.url());
        await page.screenshot({ path: 'C:\\Users\\Zatara\\OneDrive\\Desktop\\AI_Life_OS\\Team Inbox\\Claude\\sf_azure3.png' });
        console.log('After password - screenshot saved');
        console.log('Title:', await page.title());
      }
    }
  } else {
    // Try standard SF login
    console.log('No Azure button - trying standard SF login');
    const userField = await page.locator('#username').count();
    if (userField) {
      await page.fill('#username', 'bgiumelli@ttibrands.com.au');
      await page.fill('#password', 'MissionB1026!@');
      await page.click('#Login');
      await page.waitForTimeout(3000);
      console.log('URL after login:', page.url());
    }
  }

  console.log('--- Scout complete. Check screenshots in Team Inbox/Claude/ ---');
  console.log('Leave browser open - press Ctrl+C when done reviewing');
  // Keep browser open for inspection
  await page.waitForTimeout(60000);
  await browser.close();
})().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
