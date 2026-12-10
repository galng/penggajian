const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const OUTPUT_DIR = path.join(__dirname, 'screenshots');

const pages = [
  { path: '/', name: '01-landing' },
  { path: '/login', name: '02-login' },
  // After login:
  { path: '/dashboard', name: '03-dashboard', auth: true },
  { path: '/gaji', name: '04-gaji', auth: true },
  { path: '/pegawai', name: '05-pegawai', auth: true },
  { path: '/grade-gaji', name: '06-grade-gaji', auth: true },
  { path: '/pph21', name: '07-pph21', auth: true },
  { path: '/thr', name: '08-thr', auth: true },
  { path: '/bpjs', name: '09-bpjs', auth: true },
  { path: '/produktivitas', name: '10-produktivitas', auth: true },
  { path: '/lembur', name: '11-lembur', auth: true },
  { path: '/insentif', name: '12-insentif', auth: true },
  { path: '/slip-gaji', name: '13-slip-gaji', auth: true },
  { path: '/pinjaman', name: '14-pinjaman', auth: true },
  { path: '/lainnya', name: '15-lainnya', auth: true },
  { path: '/pin-setup', name: '16-pin-setup', auth: true },
  { path: '/2fa-setup', name: '17-2fa-setup', auth: true },
  { path: '/sesi', name: '18-sesi', auth: true },
  { path: '/audit-log', name: '19-audit-log', auth: true },
  { path: '/profil', name: '20-profil', auth: true },
];

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  // Create output directory
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // Screenshot non-auth pages first
  for (const p of pages.filter(p => !p.auth)) {
    console.log(`📸 Screenshot: ${p.name} (${p.path})`);
    await page.goto(`${BASE_URL}${p.path}`, { waitUntil: 'networkidle0', timeout: 15000 });
    await sleep(1500);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${p.name}.png`),
      fullPage: true,
    });
  }

  // Login
  console.log('🔐 Logging in...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(1500);

  // Try to find and fill login form
  try {
    // Wait for the form to be visible
    await page.waitForSelector('input[type="email"]', { timeout: 5000 });
    await page.waitForSelector('input[type="password"]', { timeout: 5000 });

    const emailInput = await page.$('input[type="email"]');
    const passwordInput = await page.$('input[type="password"]');

    if (emailInput && passwordInput) {
      await emailInput.click();
      await emailInput.type('admin@penggajian.com', { delay: 50 });
      await passwordInput.click();
      await passwordInput.type('Penggajian2026!', { delay: 50 });
      await sleep(500);

      // Find and click submit button (type="submit")
      const submitBtn = await page.$('button[type="submit"]');
      if (submitBtn) {
        await submitBtn.click();
        await sleep(4000);
      }
    }
  } catch (e) {
    console.log('Login error:', e.message);
  }

  // Check if logged in
  const currentUrl = page.url();
  console.log(`Current URL after login: ${currentUrl}`);
  
  // Check for MFA
  const mfaInput = await page.$('input[placeholder*="123456"]');
  if (mfaInput) {
    console.log('🔐 MFA required, entering code...');
    // For demo, try a common TOTP code or skip
    await mfaInput.type('000000');
    await sleep(500);
    const mfaBtn = await page.$('button[type="submit"]');
    if (mfaBtn) await mfaBtn.click();
    await sleep(3000);
    console.log(`URL after MFA: ${page.url()}`);
  }

  // Screenshot authenticated pages
  for (const p of pages.filter(p => p.auth)) {
    console.log(`📸 Screenshot: ${p.name} (${p.path})`);
    try {
      await page.goto(`${BASE_URL}${p.path}`, { waitUntil: 'networkidle0', timeout: 15000 });
      await sleep(2000);
      await page.screenshot({
        path: path.join(OUTPUT_DIR, `${p.name}.png`),
        fullPage: true,
      });
    } catch (e) {
      console.log(`Error on ${p.name}: ${e.message}`);
    }
  }

  await browser.close();
  console.log(`\n✅ Done! ${pages.length} screenshots saved to ${OUTPUT_DIR}`);
}

main().catch(console.error);
