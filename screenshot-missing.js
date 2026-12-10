const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const OUTPUT_DIR = path.join(__dirname, 'screenshots');

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  async function shot(name) {
    await sleep(1500);
    await page.screenshot({ path: path.join(OUTPUT_DIR, `${name}.png`), fullPage: true });
    console.log(`📸 ${name}`);
  }

  async function clickByText(text) {
    return await page.evaluate((t) => {
      const els = document.querySelectorAll('button, .tab-btn, a, [role="tab"]');
      for (const el of els) {
        if (el.textContent.trim().toLowerCase().includes(t.toLowerCase())) {
          el.click();
          return true;
        }
      }
      return false;
    }, text);
  }

  // Login
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(1500);
  await page.click('input[type="email"]');
  await page.type('input[type="email"]', 'admin@penggajian.com', { delay: 30 });
  await page.click('input[type="password"]');
  await page.type('input[type="password"]', 'Penggajian2026!', { delay: 30 });
  await sleep(500);
  await page.click('button[type="submit"]');
  await sleep(4000);

  // Grade Gaji missing sub-menus (use label text)
  console.log('\n=== GRADE GAJI MISSING ===');
  await page.goto(`${BASE_URL}/grade-gaji`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const gradeMissing = [
    ['Grade Pegawai', '06a-grade-pegawai'],
    ['Struktur Gaji', '06b-struktur-gaji'],
    ['Komponen Penghasilan', '06c-komponen-penghasilan'],
    ['Komponen Potongan', '06d-komponen-potongan'],
    ['Kenaikan Gaji', '06f-kenaikan-gaji'],
    ['Histori Gaji', '06g-histori-gaji'],
    ['Mapping Grade', '06i-mapping-grade'],
    ['Salary Planning', '06l-salary-planning'],
  ];

  for (const [label, name] of gradeMissing) {
    const ok = await clickByText(label);
    if (ok) { await sleep(1500); await shot(name); }
    else console.log(`⚠️ Not found: ${label}`);
  }

  // More Page missing tabs
  console.log('\n=== MORE PAGE MISSING ===');
  await page.goto(`${BASE_URL}/lainnya`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const moreMissing = [
    ['Manajemen Pengguna', '15c-more-users'],
    ['Audit Log', '15d-more-audit'],
  ];

  for (const [label, name] of moreMissing) {
    const ok = await clickByText(label);
    if (ok) { await sleep(1500); await shot(name); }
    else console.log(`⚠️ Not found: ${label}`);
  }

  // Salary page tabs
  console.log('\n=== SALARY TABS ===');
  await page.goto(`${BASE_URL}/gaji`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const salaryTabs = [
    ['Pending', '04a-gaji-pending'],
    ['Processed', '04b-gaji-processed'],
  ];
  for (const [label, name] of salaryTabs) {
    const ok = await clickByText(label);
    if (ok) { await sleep(1500); await shot(name); }
  }

  // PPH21 riwayat
  console.log('\n=== PPH21 RIWAYAT ===');
  await page.goto(`${BASE_URL}/pph21`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);
  const ok = await clickByText('Riwayat');
  if (ok) { await sleep(1500); await shot('07b-pph21-riwayat'); }

  await browser.close();
  console.log('\n✅ Done!');
}

main().catch(console.error);
