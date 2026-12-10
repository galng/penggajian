const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const OUTPUT_DIR = path.join(__dirname, 'screenshots');

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // Helper: screenshot current page
  async function shot(name) {
    await sleep(1500);
    await page.screenshot({ path: path.join(OUTPUT_DIR, `${name}.png`), fullPage: true });
    console.log(`📸 ${name}`);
  }

  // Helper: click tab/submenu by text
  async function clickTab(text) {
    try {
      const clicked = await page.evaluate((t) => {
        const buttons = document.querySelectorAll('.tab-btn, .tab-btn-modern, button');
        for (const btn of buttons) {
          if (btn.textContent.trim().toLowerCase().includes(t.toLowerCase())) {
            btn.click();
            return true;
          }
        }
        return false;
      }, text);
      if (clicked) await sleep(1500);
      return clicked;
    } catch { return false; }
  }

  // ========== 1. PUBLIC PAGES ==========
  console.log('\n=== PUBLIC PAGES ===');
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0', timeout: 15000 });
  await shot('01-landing');

  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0', timeout: 15000 });
  await shot('02-login');

  // ========== 2. LOGIN ==========
  console.log('\n=== LOGIN ===');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(1500);
  try {
    await page.waitForSelector('input[type="email"]', { timeout: 5000 });
    await page.click('input[type="email"]');
    await page.type('input[type="email"]', 'admin@penggajian.com', { delay: 30 });
    await page.click('input[type="password"]');
    await page.type('input[type="password"]', 'Penggajian2026!', { delay: 30 });
    await sleep(500);
    await page.click('button[type="submit"]');
    await sleep(4000);
    console.log(`URL: ${page.url()}`);
  } catch (e) { console.log('Login error:', e.message); }

  // ========== 3. MAIN PAGES ==========
  console.log('\n=== MAIN PAGES ===');
  const mainPages = [
    ['/dashboard', '03-dashboard'],
    ['/gaji', '04-gaji'],
    ['/pegawai', '05-pegawai'],
    ['/grade-gaji', '06-grade-gaji'],
    ['/pph21', '07-pph21'],
    ['/thr', '08-thr'],
    ['/bpjs', '09-bpjs'],
    ['/produktivitas', '10-produktivitas'],
    ['/lembur', '11-lembur'],
    ['/insentif', '12-insentif'],
    ['/slip-gaji', '13-slip-gaji'],
    ['/pinjaman', '14-pinjaman'],
    ['/lainnya', '15-lainnya'],
    ['/pin-setup', '16-pin-setup'],
    ['/2fa-setup', '17-2fa-setup'],
    ['/sesi', '18-sesi'],
    ['/audit-log', '19-audit-log'],
    ['/profil', '20-profil'],
  ];

  for (const [route, name] of mainPages) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle0', timeout: 15000 });
    await shot(name);
  }

  // ========== 4. GRADE GAJI SUB-MENUS ==========
  console.log('\n=== GRADE GAJI SUB-MENUS ===');
  await page.goto(`${BASE_URL}/grade-gaji`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const gradeSubMenus = [
    ['grade-pegawai', '06a-grade-pegawai'],
    ['struktur-gaji', '06b-struktur-gaji'],
    ['komponen-penghasilan', '06c-komponen-penghasilan'],
    ['komponen-potongan', '06d-komponen-potongan'],
    ['formula', '06e-formula'],
    ['kenaikan-gaji', '06f-kenaikan-gaji'],
    ['histori-gaji', '06g-histori-gaji'],
    ['simulasi', '06h-simulasi'],
    ['mapping-grade', '06i-mapping-grade'],
    ['benefit', '06j-benefit'],
    ['approval', '06k-approval'],
    ['salary-planning', '06l-salary-planning'],
    ['dashboard', '06m-dashboard-grade'],
  ];

  for (const [menuText, name] of gradeSubMenus) {
    const clicked = await clickTab(menuText);
    if (clicked) {
      await shot(name);
    } else {
      console.log(`⚠️ Could not find tab: ${menuText}`);
    }
  }

  // ========== 5. BPJS TABS ==========
  console.log('\n=== BPJS TABS ===');
  await page.goto(`${BASE_URL}/bpjs`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const bpjsTabs = [
    ['data', '09a-bpjs-data'],
    ['perhitungan', '09b-bpjs-perhitungan'],
    ['detail', '09c-bpjs-detail'],
    ['export', '09d-bpjs-export'],
    ['import', '09e-bpjs-import'],
    ['approval', '09f-bpjs-approval'],
    ['riwayat', '09g-bpjs-riwayat'],
    ['setting', '09h-bpjs-setting'],
  ];

  for (const [tabText, name] of bpjsTabs) {
    const clicked = await clickTab(tabText);
    if (clicked) {
      await shot(name);
    } else {
      console.log(`⚠️ Could not find tab: ${tabText}`);
    }
  }

  // ========== 6. MORE PAGE TABS ==========
  console.log('\n=== MORE PAGE TABS ===');
  await page.goto(`${BASE_URL}/lainnya`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const moreTabs = [
    ['pengaturan', '15a-more-pengaturan'],
    ['landing', '15b-more-landing'],
    ['users', '15c-more-users'],
    ['audit-log', '15d-more-audit'],
    ['hak akses', '15e-more-role-perms'],
  ];

  for (const [tabText, name] of moreTabs) {
    const clicked = await clickTab(tabText);
    if (clicked) {
      await shot(name);
    } else {
      console.log(`⚠️ Could not find tab: ${tabText}`);
    }
  }

  // ========== 7. EMPLOYEE DETAIL TABS (open modal first) ==========
  console.log('\n=== EMPLOYEE DETAIL ===');
  await page.goto(`${BASE_URL}/pegawai`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  // Try to click first "Edit" or "Detail" button to open modal
  try {
    const opened = await page.evaluate(() => {
      const btns = document.querySelectorAll('button');
      for (const btn of btns) {
        const t = btn.textContent.trim().toLowerCase();
        if (t === 'edit' || t === 'detail' || t === 'lihat') { btn.click(); return true; }
      }
      return false;
    });
    if (opened) {
      await sleep(2000);
      await shot('05a-pegawai-detail');

      // Click through detail tabs
      const detailTabs = ['alamat', 'kepegawaian', 'organisasi', 'gradegaji', 'rekening'];
      for (const tab of detailTabs) {
        const clicked = await clickTab(tab);
        if (clicked) await shot(`05b-pegawai-${tab}`);
      }
    }
  } catch (e) { console.log('Employee detail error:', e.message); }

  // ========== 8. PRODUCTIVITY TABS ==========
  console.log('\n=== PRODUCTIVITY TABS ===');
  await page.goto(`${BASE_URL}/produktivitas`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const prodTabs = [
    ['absensi', '10a-produktivitas-absensi'],
    ['insentif', '10b-produktivitas-insentif'],
  ];

  for (const [tabText, name] of prodTabs) {
    const clicked = await clickTab(tabText);
    if (clicked) await shot(name);
  }

  // ========== 9. PPH21 TABS ==========
  console.log('\n=== PPH21 TABS ===');
  await page.goto(`${BASE_URL}/pph21`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const pph21Tabs = [
    ['setting', '07a-pph21-setting'],
    ['riwayat', '07b-pph21-riwayat'],
  ];

  for (const [tabText, name] of pph21Tabs) {
    const clicked = await clickTab(tabText);
    if (clicked) await shot(name);
  }

  // ========== 10. SALARY PAGE TABS ==========
  console.log('\n=== SALARY PAGE TABS ===');
  await page.goto(`${BASE_URL}/gaji`, { waitUntil: 'networkidle0', timeout: 15000 });
  await sleep(2000);

  const salaryTabs = [
    ['pending', '04a-gaji-pending'],
    ['processed', '04b-gaji-processed'],
  ];

  for (const [tabText, name] of salaryTabs) {
    const clicked = await clickTab(tabText);
    if (clicked) await shot(name);
  }

  await browser.close();
  console.log('\n✅ All screenshots completed!');
}

main().catch(console.error);
