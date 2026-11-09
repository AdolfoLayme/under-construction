import { createServer } from 'vite';
import { chromium } from '/home/adolfo/Proyectos/recallrelay/node_modules/.pnpm/playwright-core@1.64.1/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const CAPTURES_DIR = '/home/adolfo/Proyectos/web/evolucion-web-encargo/capturas-transiciones';
fs.mkdirSync(CAPTURES_DIR, { recursive: true });

async function run() {
  console.log('Starting Vite server programmatically on port 5410...');
  const server = await createServer({
    server: { port: 5410, host: '127.0.0.1' }
  });
  await server.listen();
  console.log('Vite server running at http://127.0.0.1:5410/');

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
    count2019: [],
    count2026: [],
    violations2019in2026: 0,
    screenshots: []
  };

  async function scrollToProgress(page, p) {
    await page.evaluate((progress) => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, maxScroll * progress);
    }, p);
    await page.waitForTimeout(300);
  }

  // 1. DESKTOP VIEWPORT (1440x900)
  console.log('\n--- 1. Testing Desktop (1440x900) ---');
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

  // Transición 2007 -> 2019: 8 Capturas Desktop
  console.log('Capturing 2007 -> 2019 Desktop (8 shots)...');
  const p07_19_steps = [0.38, 0.42, 0.46, 0.50, 0.54, 0.58, 0.62, 0.66];
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR, `t07-19-desktop-${i + 1}.png`);
    await pageDesk.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Checkpoint counting for 2019 (6 intermediate points)
  console.log('Measuring settled pieces for 2007 -> 2019 at 6 points...');
  const checkPoints2019 = [0.43, 0.47, 0.52, 0.57, 0.62, 0.66];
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

  // Transición 2019 -> 2026: 8 Capturas Desktop
  console.log('Capturing 2019 -> 2026 Desktop (8 shots)...');
  const p19_26_steps = [0.73, 0.76, 0.79, 0.82, 0.85, 0.88, 0.91, 0.95];
  for (let i = 0; i < p19_26_steps.length; i++) {
    const p = p19_26_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR, `t19-26-desktop-${i + 1}.png`);
    await pageDesk.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Checkpoint counting for 2026 (6 intermediate points)
  console.log('Measuring settled pieces for 2019 -> 2026 at 6 points...');
  const checkPoints2026 = [0.74, 0.78, 0.82, 0.85, 0.89, 0.94];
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

  // Verify 2019 elements leak check at p = 1.0 (2026 complete)
  console.log('Checking for 2019 visibility leaks at 2026 completion...');
  await scrollToProgress(pageDesk, 1.0);
  const violations = await pageDesk.evaluate(() => {
    let count = 0;
    const s19 = document.querySelector('#s19');
    if (!s19) return 0;
    const s19Style = window.getComputedStyle(s19);
    if (parseFloat(s19Style.opacity) > 0 && s19Style.visibility !== 'hidden' && s19Style.display !== 'none') {
      count++;
    }
    const els = s19.querySelectorAll('*');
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
  });
  results.violations2019in2026 = violations;

  const overflowDesk = await pageDesk.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  results.overflowDesktop = overflowDesk;
  await pageDesk.close();

  // 2. MOBILE VIEWPORT (390x844)
  console.log('\n--- 2. Testing Mobile (390x844) ---');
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

  // Transición 2007 -> 2019: 8 Capturas Mobile
  console.log('Capturing 2007 -> 2019 Mobile (8 shots)...');
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageMob, p);
    const shotPath = path.join(CAPTURES_DIR, `t07-19-mobile-${i + 1}.png`);
    await pageMob.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  // Transición 2019 -> 2026: 8 Capturas Mobile
  console.log('Capturing 2019 -> 2026 Mobile (8 shots)...');
  for (let i = 0; i < p19_26_steps.length; i++) {
    const p = p19_26_steps[i];
    await scrollToProgress(pageMob, p);
    const shotPath = path.join(CAPTURES_DIR, `t19-26-mobile-${i + 1}.png`);
    await pageMob.screenshot({ path: shotPath });
    results.screenshots.push(shotPath);
  }

  const overflowMob = await pageMob.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  results.overflowMobile = overflowMob;
  await pageMob.close();

  await browser.close();
  await server.close();

  console.log('\n================ VERIFICATION SUMMARY ================');
  console.log(`Console Errors: ${results.consoleErrors}`);
  console.log(`Desktop Overflow: ${results.overflowDesktop}`);
  console.log(`Mobile Overflow: ${results.overflowMobile}`);
  console.log(`2019 Violations in 2026: ${results.violations2019in2026}`);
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

  if (results.consoleErrors > 0) throw new Error(`Found ${results.consoleErrors} console errors!`);
  if (results.overflowDesktop) throw new Error('Desktop horizontal overflow detected!');
  if (results.overflowMobile) throw new Error('Mobile horizontal overflow detected!');
  if (results.violations2019in2026 > 0) throw new Error(`Found ${results.violations2019in2026} leaking 2019 elements in 2026!`);
}

run().catch((err) => {
  console.error('Verification Script Failed:', err);
  process.exit(1);
});
