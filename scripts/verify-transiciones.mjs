import { chromium } from '/home/adolfo/Proyectos/recallrelay/node_modules/.pnpm/playwright-core@1.64.1/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const CAPTURES_DIR = '/home/adolfo/Proyectos/web/evolucion-web-encargo/capturas-vivo';
fs.mkdirSync(CAPTURES_DIR, { recursive: true });

const VIEWPORTS = [
  { width: 360, height: 740, name: '360x740' },
  { width: 390, height: 844, name: '390x844' },
  { width: 768, height: 1024, name: '768x1024' },
  { width: 1280, height: 720, name: '1280x720' },
  { width: 1366, height: 768, name: '1366x768' },
  { width: 1440, height: 900, name: '1440x900' },
  { width: 1536, height: 864, name: '1536x864' },
  { width: 1920, height: 1080, name: '1920x1080' },
  { width: 2560, height: 1440, name: '2560x1440' },
];

async function run() {
  console.log('Connecting to existing Vite server at http://127.0.0.1:5410/...');

  const browser = await chromium.launch({
    executablePath: '/usr/bin/brave',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--no-sandbox',
      '--no-proxy-server'
    ]
  });

  const errors = [];
  const results = {
    consoleErrors: 0,
    overflowDesktop: false,
    overflowMobile: false,
    title26Checks: [],
    count2019: [],
    count2026: [],
    violationsTrans0719in2019_desktop: 0,
    violationsTrans1926in2026_desktop: 0,
    violations2019in2026_desktop: 0,
    violationsTrans0719in2019_mobile: 0,
    violationsTrans1926in2026_mobile: 0,
    violations2019in2026_mobile: 0,
    screenshots: []
  };

  async function scrollToProgress(page, p) {
    await page.evaluate((progress) => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, maxScroll * progress);
      if (window.__tl) {
        window.__tl.progress(progress);
      }
    }, p);
    await page.waitForTimeout(250);
  }

  async function checkVisibilityLeaks(page, selector) {
    return await page.evaluate((sel) => {
      let count = 0;
      const root = document.querySelector(sel);
      if (!root) return 0;
      const rootStyle = window.getComputedStyle(root);
      if (parseFloat(rootStyle.opacity) === 0 || rootStyle.visibility === 'hidden' || rootStyle.display === 'none') {
        return 0;
      }
      const els = root.querySelectorAll('*');
      for (const el of els) {
        const style = window.getComputedStyle(el);
        if (parseFloat(style.opacity) > 0 && style.visibility !== 'hidden' && style.display !== 'none') {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 &&
              rect.bottom > 0 && rect.top < window.innerHeight &&
              rect.right > 0 && rect.left < window.innerWidth) {
            count++;
          }
        }
      }
      return count;
    }, selector);
  }

  // 6 capture steps for 2007 -> 2019
  const p07_19_steps = [0.38, 0.44, 0.50, 0.56, 0.62, 0.67];
  // 6 capture steps for 2019 -> 2026
  const p19_26_steps = [0.74, 0.79, 0.84, 0.89, 0.94, 0.99];

  // ==========================================
  // 1. DESKTOP TRANSITION TESTS (1440x900)
  // ==========================================
  console.log('\n--- 1. Testing Desktop Transitions (1440x900) ---');
  const pageDesk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  pageDesk.on('pageerror', (err) => errors.push(`[Desk Error] ${err.message}`));
  pageDesk.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[Desk Console Error] ${msg.text()}`);
  });

  await pageDesk.goto('http://127.0.0.1:5410/', { waitUntil: 'networkidle' });
  await pageDesk.waitForTimeout(400);

  // Click upgrade button to start story mode
  await pageDesk.click('#upgrade');
  await pageDesk.waitForTimeout(600);

  // 1996 -> 2007 baseline comparison shot
  await scrollToProgress(pageDesk, 0.16);
  const p96_07 = path.join(CAPTURES_DIR, 'transicion-1996-2007-baseline.png');
  await pageDesk.screenshot({ path: p96_07 });
  results.screenshots.push(p96_07);

  // Transición 2007 -> 2019: 6 Capturas Desktop
  console.log('Capturing 2007 -> 2019 Desktop (6 shots)...');
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR, `t07-19-desktop-${i + 1}.png`);
    await pageDesk.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Checkpoint counting for 2019 (6 intermediate points)
  console.log('Measuring settled pieces for 2007 -> 2019 at 6 points...');
  const checkPoints2019 = [0.44, 0.47, 0.51, 0.55, 0.58, 0.62];
  for (const cp of checkPoints2019) {
    await scrollToProgress(pageDesk, cp);
    const info = await pageDesk.evaluate(() => {
      const isSettled = (el) => {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return parseFloat(style.opacity) > 0.85 && style.visibility === 'visible' && rect.width > 0 && rect.height > 0;
      };

      const settledPieces = [];
      if (isSettled(document.querySelector('.s19 .nav19'))) settledPieces.push('nav');
      if (isSettled(document.querySelector('.s19 h2'))) settledPieces.push('headline');
      if (isSettled(document.querySelector('.s19 .copy19 p'))) settledPieces.push('paragraph');
      if (isSettled(document.querySelector('.s19 .btn19'))) settledPieces.push('button');
      if (isSettled(document.querySelector('.s19 .art19 img'))) settledPieces.push('art');
      if (isSettled(document.querySelector('.s19 article:nth-child(1)'))) settledPieces.push('card1');
      if (isSettled(document.querySelector('.s19 article:nth-child(2)'))) settledPieces.push('card2');
      if (isSettled(document.querySelector('.s19 article:nth-child(3)'))) settledPieces.push('card3');

      return { count: settledPieces.length, pieces: settledPieces };
    });
    results.count2019.push({ progress: cp, settledCount: info.count, pieces: info.pieces });
  }

  // Check for .trans-07-19 leaks at 2019 completion (p = 0.67)
  console.log('Checking for .trans-07-19 leaks at 2019 completion (Desktop)...');
  await scrollToProgress(pageDesk, 0.67);
  results.violationsTrans0719in2019_desktop = await checkVisibilityLeaks(pageDesk, '.trans-07-19');

  // Transición 2019 -> 2026: 6 Capturas Desktop
  console.log('Capturing 2019 -> 2026 Desktop (6 shots)...');
  for (let i = 0; i < p19_26_steps.length; i++) {
    const p = p19_26_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR, `t19-26-desktop-${i + 1}.png`);
    await pageDesk.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Checkpoint counting for 2026 (6 intermediate points)
  console.log('Measuring settled pieces for 2019 -> 2026 at 6 points...');
  const checkPoints2026 = [0.75, 0.78, 0.82, 0.88, 0.91, 0.95];
  for (const cp of checkPoints2026) {
    await scrollToProgress(pageDesk, cp);
    const info = await pageDesk.evaluate(() => {
      const isSettled = (el) => {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return parseFloat(style.opacity) > 0.85 && style.visibility === 'visible' && rect.width > 0 && rect.height > 0;
      };

      const settledPieces = [];
      if (isSettled(document.querySelector('#globe'))) settledPieces.push('globe');
      if (isSettled(document.querySelector('.s26 .eras'))) settledPieces.push('eras');
      if (isSettled(document.querySelector('.s26 .btn-src'))) settledPieces.push('actions');
      const solidChars = document.querySelectorAll('.s26 .title26 .ch:not(.scaffold):not(.outline)').length;
      if (solidChars >= 8) settledPieces.push(`title(${solidChars}chars)`);
      if (isSettled(document.querySelector('.s26 .r-w95')) || isSettled(document.querySelector('.s26 .r-gif'))) settledPieces.push('relics');
      if (isSettled(document.querySelector('.s26 .lede26'))) settledPieces.push('lede');
      if (isSettled(document.querySelector('.s26 .cue26'))) settledPieces.push('cue');

      return { count: settledPieces.length, pieces: settledPieces };
    });
    results.count2026.push({ progress: cp, settledCount: info.count, pieces: info.pieces });
  }

  // Check for .trans-19-26 leaks and #s19 leaks at 2026 completion (p = 1.0)
  console.log('Checking for .trans-19-26 and 2019 visibility leaks at 2026 completion (Desktop)...');
  await scrollToProgress(pageDesk, 1.0);
  results.violationsTrans1926in2026_desktop = await checkVisibilityLeaks(pageDesk, '.trans-19-26');
  results.violations2019in2026_desktop = await checkVisibilityLeaks(pageDesk, '#s19');

  const overflowDesk = await pageDesk.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  results.overflowDesktop = overflowDesk;
  await pageDesk.close();

  // ==========================================
  // 2. MOBILE TRANSITION TESTS (390x844)
  // ==========================================
  console.log('\n--- 2. Testing Mobile Transitions (390x844) ---');
  const pageMob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pageMob.on('pageerror', (err) => errors.push(`[Mob Error] ${err.message}`));
  pageMob.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[Mob Console Error] ${msg.text()}`);
  });

  await pageMob.goto('http://127.0.0.1:5410/', { waitUntil: 'networkidle' });
  await pageMob.waitForTimeout(400);

  // Click upgrade button
  await pageMob.click('#upgrade');
  await pageMob.waitForTimeout(600);

  // Transición 2007 -> 2019: 6 Capturas Mobile
  console.log('Capturing 2007 -> 2019 Mobile (6 shots)...');
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageMob, p);
    const shotPath = path.join(CAPTURES_DIR, `t07-19-mobile-${i + 1}.png`);
    await pageMob.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Check for .trans-07-19 leaks at 2019 completion (Mobile)
  console.log('Checking for .trans-07-19 leaks at 2019 completion (Mobile)...');
  await scrollToProgress(pageMob, 0.67);
  results.violationsTrans0719in2019_mobile = await checkVisibilityLeaks(pageMob, '.trans-07-19');

  // Transición 2019 -> 2026: 6 Capturas Mobile
  console.log('Capturing 2019 -> 2026 Mobile (6 shots)...');
  for (let i = 0; i < p19_26_steps.length; i++) {
    const p = p19_26_steps[i];
    await scrollToProgress(pageMob, p);
    const shotPath = path.join(CAPTURES_DIR, `t19-26-mobile-${i + 1}.png`);
    await pageMob.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Check for .trans-19-26 leaks and #s19 leaks at 2026 completion (Mobile)
  console.log('Checking for .trans-19-26 and 2019 visibility leaks at 2026 completion (Mobile)...');
  await scrollToProgress(pageMob, 1.0);
  results.violationsTrans1926in2026_mobile = await checkVisibilityLeaks(pageMob, '.trans-19-26');
  results.violations2019in2026_mobile = await checkVisibilityLeaks(pageMob, '#s19');

  const overflowMob = await pageMob.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  results.overflowMobile = overflowMob;
  await pageMob.close();

  // ==========================================
  // 3. 2026 FINAL & TITLE CHECKS IN 9 SIZES
  // ==========================================
  console.log('\n--- 3. Testing 2026 Final & Title Clearance in 9 Viewports ---');
  for (const vp of VIEWPORTS) {
    const p = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    p.on('pageerror', (err) => errors.push(`[${vp.name} Error] ${err.message}`));
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[${vp.name} Console Error] ${msg.text()}`);
    });

    await p.goto('http://127.0.0.1:5410/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    await p.click('#upgrade');
    await p.waitForTimeout(500);
    await scrollToProgress(p, 1.0);

    const check = await p.evaluate((dim) => {
      const chars = Array.from(document.querySelectorAll('.s26 .title26 .ch'));
      const lines = Array.from(document.querySelectorAll('.s26 .title26 .line'));
      const globe = document.querySelector('#globe');
      const globeRect = globe ? globe.getBoundingClientRect() : null;

      let minLeft = Infinity;
      let maxRight = -Infinity;
      let minTop = Infinity;
      let maxBottom = -Infinity;

      chars.forEach((c) => {
        const r = c.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (r.left < minLeft) minLeft = r.left;
          if (r.right > maxRight) maxRight = r.right;
          if (r.top < minTop) minTop = r.top;
          if (r.bottom > maxBottom) maxBottom = r.bottom;
        }
      });

      // Line overlap check
      let lineOverlap = false;
      for (let i = 0; i < lines.length - 1; i++) {
        const r1 = lines[i].getBoundingClientRect();
        const r2 = lines[i + 1].getBoundingClientRect();
        if (r1.bottom > r2.top + 1) { // 1px threshold for subpixel
          lineOverlap = true;
        }
      }

      // Title - globe overlap check on desktop
      let globeOverlap = false;
      if (dim.width > 720 && globeRect) {
        if (maxRight > globeRect.left + 20) {
          globeOverlap = true;
        }
      }

      return {
        charsCount: chars.length,
        minLeft,
        maxRight,
        minTop,
        maxBottom,
        marginL: minLeft,
        marginR: dim.width - maxRight,
        marginT: minTop,
        marginB: dim.height - maxBottom,
        lineOverlap,
        globeOverlap,
        validMargins: minLeft >= 24 && (dim.width - maxRight) >= 24 && minTop >= 24 && (dim.height - maxBottom) >= 24
      };
    }, vp);

    const shotPath = path.join(CAPTURES_DIR, `final-2026-${vp.name}.png`);
    await p.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);

    results.title26Checks.push({ viewport: vp.name, ...check });
    console.log(`  ${vp.name.padEnd(10)}: mL=${check.marginL.toFixed(1)}px, mR=${check.marginR.toFixed(1)}px, mT=${check.marginT.toFixed(1)}px, mB=${check.marginB.toFixed(1)}px | lineOverlap=${check.lineOverlap} | globeOverlap=${check.globeOverlap} | valid=${check.validMargins && !check.lineOverlap && !check.globeOverlap}`);

    await p.close();
  }

  await browser.close();

  results.consoleErrors = errors.length;

  console.log('\n================ VERIFICATION SUMMARY ================');
  console.log(`Console Errors: ${results.consoleErrors}`);
  console.log(`Desktop Overflow: ${results.overflowDesktop}`);
  console.log(`Mobile Overflow: ${results.overflowMobile}`);
  console.log(`Trans-07-19 Leaks in 2019 (Desktop): ${results.violationsTrans0719in2019_desktop}`);
  console.log(`Trans-07-19 Leaks in 2019 (Mobile): ${results.violationsTrans0719in2019_mobile}`);
  console.log(`Trans-19-26 Leaks in 2026 (Desktop): ${results.violationsTrans1926in2026_desktop}`);
  console.log(`Trans-19-26 Leaks in 2026 (Mobile): ${results.violationsTrans1926in2026_mobile}`);
  console.log(`2019 Leaks in 2026 (Desktop): ${results.violations2019in2026_desktop}`);
  console.log(`2019 Leaks in 2026 (Mobile): ${results.violations2019in2026_mobile}`);
  console.log('Settled pieces 2007 -> 2019:');
  results.count2019.forEach((c) => console.log(`  p=${c.progress}: ${c.settledCount} pieces (${c.pieces.join(', ')})`));
  console.log('Settled pieces 2019 -> 2026:');
  results.count2026.forEach((c) => console.log(`  p=${c.progress}: ${c.settledCount} pieces (${c.pieces.join(', ')})`));
  console.log(`Total screenshots generated: ${results.screenshots.length}`);
  console.log('======================================================\n');

  fs.writeFileSync(
    path.join(CAPTURES_DIR, 'results.json'),
    JSON.stringify(results, null, 2),
    'utf-8'
  );

  // Assertions
  if (results.consoleErrors > 0) throw new Error(`Found ${results.consoleErrors} console errors: ${errors.join('; ')}`);
  if (results.overflowDesktop) throw new Error('Desktop horizontal overflow detected!');
  if (results.overflowMobile) throw new Error('Mobile horizontal overflow detected!');
  if (results.violationsTrans0719in2019_desktop > 0 || results.violationsTrans0719in2019_mobile > 0) {
    throw new Error('Found leaking .trans-07-19 elements when 2019 is complete!');
  }
  if (results.violationsTrans1926in2026_desktop > 0 || results.violationsTrans1926in2026_mobile > 0) {
    throw new Error('Found leaking .trans-19-26 elements when 2026 is complete!');
  }
  if (results.violations2019in2026_desktop > 0 || results.violations2019in2026_mobile > 0) {
    throw new Error('Found leaking 2019 elements when 2026 is complete!');
  }

  for (const c of results.title26Checks) {
    if (!c.validMargins) {
      throw new Error(`Viewport ${c.viewport} failed 24px margin rule: mL=${c.marginL}, mR=${c.marginR}, mT=${c.marginT}, mB=${c.marginB}`);
    }
    if (c.lineOverlap) {
      throw new Error(`Viewport ${c.viewport} has overlapping lines in .title26!`);
    }
    if (c.globeOverlap) {
      throw new Error(`Viewport ${c.viewport} has .title26 overlapping #globe!`);
    }
  }

  console.log('ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error('Verification Script Failed:', err);
  process.exit(1);
});
