import { chromium } from '/home/adolfo/Proyectos/recallrelay/node_modules/.pnpm/playwright-core@1.64.1/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const CAPTURES_DIR_V1 = '/home/adolfo/Proyectos/web/evolucion-web-encargo/capturas-vivo';
const CAPTURES_DIR_V2 = '/home/adolfo/Proyectos/web/evolucion-web-encargo/capturas-vivo-2';
fs.mkdirSync(CAPTURES_DIR_V1, { recursive: true });
fs.mkdirSync(CAPTURES_DIR_V2, { recursive: true });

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
    vivo2Checks: {
      a_dragRotatesGlobe: false,
      b_pinCardDisplaysOnHoverOrTap: false,
      c_allNewLinksHaveHrefTargetRel: false,
      d_darkModeTogglesBackground: false,
      e_hamburgerMenuOpensMobile: false,
      f_lettersSettledIn360and390: false,
      g_globeEntirelyInside768x1024: false,
    },
    urlChecks: [],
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

  const p07_19_steps = [0.38, 0.44, 0.50, 0.56, 0.62, 0.67];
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
  const p96_07 = path.join(CAPTURES_DIR_V1, 'transicion-1996-2007-baseline.png');
  await pageDesk.screenshot({ path: p96_07 });
  results.screenshots.push(p96_07);

  // Transición 2007 -> 2019: 6 Capturas Desktop
  console.log('Capturing 2007 -> 2019 Desktop (6 shots)...');
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR_V1, `t07-19-desktop-${i + 1}.png`);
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

  // Check 2019 in Desktop: Light mode screenshot, Dark mode toggle, Dark mode screenshot
  console.log('Testing 2019 Dark Mode toggle (Check d)...');
  await scrollToProgress(pageDesk, 0.67);
  const shot2019Light = path.join(CAPTURES_DIR_V2, '2019-claro.png');
  await pageDesk.screenshot({ path: shot2019Light });
  results.screenshots.push(shot2019Light);

  const bgLight = await pageDesk.evaluate(() => window.getComputedStyle(document.querySelector('#s19')).backgroundColor);
  await pageDesk.click('#darkToggle19');
  await pageDesk.waitForTimeout(300);
  const bgDark = await pageDesk.evaluate(() => window.getComputedStyle(document.querySelector('#s19')).backgroundColor);
  const isDarkModeClass = await pageDesk.evaluate(() => document.querySelector('#s19').classList.contains('dark-mode'));

  const shot2019Dark = path.join(CAPTURES_DIR_V2, '2019-oscuro.png');
  await pageDesk.screenshot({ path: shot2019Dark });
  results.screenshots.push(shot2019Dark);

  results.vivo2Checks.d_darkModeTogglesBackground = (bgLight !== bgDark) && isDarkModeClass;
  console.log(`  (d) Dark mode toggle: Light=${bgLight} -> Dark=${bgDark} | Pass=${results.vivo2Checks.d_darkModeTogglesBackground}`);
  await pageDesk.click('#darkToggle19'); // Restore light mode

  // Check for .trans-07-19 leaks at 2019 completion (p = 0.67)
  console.log('Checking for .trans-07-19 leaks at 2019 completion (Desktop)...');
  await scrollToProgress(pageDesk, 0.67);
  results.violationsTrans0719in2019_desktop = await checkVisibilityLeaks(pageDesk, '.trans-07-19');

  // Transición 2019 -> 2026: 6 Capturas Desktop
  console.log('Capturing 2019 -> 2026 Desktop (6 shots)...');
  for (let i = 0; i < p19_26_steps.length; i++) {
    const p = p19_26_steps[i];
    await scrollToProgress(pageDesk, p);
    const shotPath = path.join(CAPTURES_DIR_V1, `t19-26-desktop-${i + 1}.png`);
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

  // Test Globe Drag (Check a)
  console.log('Testing Globe manual drag (Check a)...');
  const rotBefore = await pageDesk.evaluate(() => window.__globe?.getRotationY() ?? 0);
  const globeBox = await pageDesk.locator('#globe').boundingBox();
  if (globeBox) {
    await pageDesk.mouse.move(globeBox.x + globeBox.width / 2, globeBox.y + globeBox.height / 2);
    await pageDesk.mouse.down();
    await pageDesk.mouse.move(globeBox.x + globeBox.width / 2 + 140, globeBox.y + globeBox.height / 2, { steps: 8 });
    await pageDesk.mouse.up();
    await pageDesk.waitForTimeout(150);
  }
  const rotAfter = await pageDesk.evaluate(() => window.__globe?.getRotationY() ?? 0);
  results.vivo2Checks.a_dragRotatesGlobe = Math.abs(rotAfter - rotBefore) > 0.04;
  console.log(`  (a) Globe Drag: rotBefore=${rotBefore.toFixed(3)} -> rotAfter=${rotAfter.toFixed(3)} | Pass=${results.vivo2Checks.a_dragRotatesGlobe}`);

  // Test Pin Card Hover / Tap (Check b)
  console.log('Testing Pin Card Display (Check b)...');
  await pageDesk.evaluate(() => window.__globe?.showPin(0, true));
  await pageDesk.waitForTimeout(300);
  const pinCardCheck = await pageDesk.evaluate(() => {
    const card = document.querySelector('#pinCard');
    const title = document.querySelector('#pinCardTitle');
    const link = document.querySelector('#pinCardLink');
    const isVisible = card && card.classList.contains('on') && window.getComputedStyle(card).opacity !== '0';
    return isVisible && title?.textContent.includes('CERN') && link?.getAttribute('href')?.includes('cern.ch');
  });
  results.vivo2Checks.b_pinCardDisplaysOnHoverOrTap = pinCardCheck;
  console.log(`  (b) Pin Card Display: Pass=${results.vivo2Checks.b_pinCardDisplaysOnHoverOrTap}`);

  const shotPinCard = path.join(CAPTURES_DIR_V2, 'pin-card-abierta.png');
  await pageDesk.screenshot({ path: shotPinCard });
  results.screenshots.push(shotPinCard);

  // Capture Best of Web strip
  const shotFranja = path.join(CAPTURES_DIR_V2, 'franja-enlaces.png');
  const bestWebEl = await pageDesk.$('#bestWeb');
  if (bestWebEl) {
    await bestWebEl.screenshot({ path: shotFranja });
  } else {
    await pageDesk.screenshot({ path: shotFranja });
  }
  results.screenshots.push(shotFranja);

  // Check all new links (Check c)
  console.log('Testing all new links have valid href, target=_blank, and rel=noopener (Check c)...');
  const linksInfo = await pageDesk.evaluate(() => {
    const targets = Array.from(document.querySelectorAll('#s19 .links19 a, #s19 .cards19 a, .real-page-badge a, #pinCard a, .best-web a'));
    const details = [];
    let allValid = true;
    for (const a of targets) {
      const href = a.getAttribute('href') || '';
      const target = a.getAttribute('target');
      const rel = a.getAttribute('rel') || '';
      const valid = href.startsWith('http') && target === '_blank' && rel.includes('noopener');
      if (!valid) allValid = false;
      details.push({ text: a.textContent.trim().slice(0, 30), href, target, rel, valid });
    }
    return { allValid, count: targets.length, details };
  });
  results.vivo2Checks.c_allNewLinksHaveHrefTargetRel = linksInfo.allValid && linksInfo.count >= 15;
  console.log(`  (c) Link attributes check: Total=${linksInfo.count} | AllValid=${linksInfo.allValid}`);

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

  // Check hamburger menu opens on mobile (Check e)
  console.log('Testing Mobile Hamburger Menu (Check e)...');
  await scrollToProgress(pageMob, 0.67);
  const burgerDisplayBefore = await pageMob.evaluate(() => window.getComputedStyle(document.querySelector('#links19')).display);
  await pageMob.click('#burger19');
  await pageMob.waitForTimeout(300);
  const burgerDisplayAfter = await pageMob.evaluate(() => window.getComputedStyle(document.querySelector('#links19')).display);
  const burgerHasOpenClass = await pageMob.evaluate(() => document.querySelector('#links19').classList.contains('open'));

  const shotMenuMobile = path.join(CAPTURES_DIR_V2, '2019-menu-mobile.png');
  await pageMob.screenshot({ path: shotMenuMobile });
  results.screenshots.push(shotMenuMobile);

  results.vivo2Checks.e_hamburgerMenuOpensMobile = (burgerDisplayBefore === 'none') && (burgerDisplayAfter !== 'none') && burgerHasOpenClass;
  console.log(`  (e) Hamburger Menu: before=${burgerDisplayBefore} -> after=${burgerDisplayAfter} | Pass=${results.vivo2Checks.e_hamburgerMenuOpensMobile}`);
  await pageMob.click('#burger19'); // close

  // Transición 2007 -> 2019: 6 Capturas Mobile
  console.log('Capturing 2007 -> 2019 Mobile (6 shots)...');
  for (let i = 0; i < p07_19_steps.length; i++) {
    const p = p07_19_steps[i];
    await scrollToProgress(pageMob, p);
    const shotPath = path.join(CAPTURES_DIR_V1, `t07-19-mobile-${i + 1}.png`);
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
    const shotPath = path.join(CAPTURES_DIR_V1, `t19-26-mobile-${i + 1}.png`);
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
  let lettersSettled360 = false;
  let lettersSettled390 = false;
  let globeFits768 = false;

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
        if (r1.bottom > r2.top + 1) {
          lineOverlap = true;
        }
      }

      // Title - globe overlap check on desktop
      let globeOverlap = false;
      if (dim.width > 900 && globeRect) {
        if (maxRight > globeRect.left + 20) {
          globeOverlap = true;
        }
      }

      // Letters settled check: no scaffold or outline classes, transforms aligned
      const hasScaffoldOrOutline = chars.some((c) => c.classList.contains('scaffold') || c.classList.contains('outline'));

      // Check alignment of letters within the third line ("CONSTRUCTION.")
      const lastLineChars = Array.from(lines[lines.length - 1]?.querySelectorAll('.ch') || []);
      let lastLineAligned = true;
      if (lastLineChars.length > 2) {
        const baseBottom = lastLineChars[0].getBoundingClientRect().bottom;
        for (const c of lastLineChars) {
          const b = c.getBoundingClientRect().bottom;
          if (Math.abs(b - baseBottom) > 2.5) {
            lastLineAligned = false;
          }
        }
      }

      const globeEntirelyInside = globeRect ? (
        globeRect.left >= 0 &&
        globeRect.right <= dim.width &&
        globeRect.top >= 0 &&
        globeRect.bottom <= dim.height
      ) : false;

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
        hasScaffoldOrOutline,
        lastLineAligned,
        globeEntirelyInside,
        globeRect: globeRect ? { left: globeRect.left, right: globeRect.right, top: globeRect.top, bottom: globeRect.bottom } : null,
        validMargins: minLeft >= 24 && (dim.width - maxRight) >= 24 && minTop >= 24 && (dim.height - maxBottom) >= 24
      };
    }, vp);

    // V1 capturas
    const shotPathV1 = path.join(CAPTURES_DIR_V1, `final-2026-${vp.name}.png`);
    await p.screenshot({ path: shotPathV1 });
    results.screenshots.push(shotPathV1);

    // V2 capturas requeridas (1440x900, 768x1024, 390x844)
    if (['1440x900', '768x1024', '390x844'].includes(vp.name)) {
      const shotPathV2 = path.join(CAPTURES_DIR_V2, `final-2026-${vp.name}.png`);
      await p.screenshot({ path: shotPathV2 });
      results.screenshots.push(shotPathV2);
    }

    if (vp.name === '360x740') lettersSettled360 = !check.hasScaffoldOrOutline && check.lastLineAligned;
    if (vp.name === '390x844') lettersSettled390 = !check.hasScaffoldOrOutline && check.lastLineAligned;
    if (vp.name === '768x1024') globeFits768 = check.globeEntirelyInside;

    results.title26Checks.push({ viewport: vp.name, ...check });
    console.log(`  ${vp.name.padEnd(10)}: mL=${check.marginL.toFixed(1)}px, mR=${check.marginR.toFixed(1)}px, mT=${check.marginT.toFixed(1)}px, mB=${check.marginB.toFixed(1)}px | lineOverlap=${check.lineOverlap} | globeOverlap=${check.globeOverlap} | globeInside=${check.globeEntirelyInside} | lettersSettled=${!check.hasScaffoldOrOutline && check.lastLineAligned} | validMargins=${check.validMargins}`);

    await p.close();
  }

  results.vivo2Checks.f_lettersSettledIn360and390 = lettersSettled360 && lettersSettled390;
  results.vivo2Checks.g_globeEntirelyInside768x1024 = globeFits768;

  await browser.close();

  results.consoleErrors = errors.length;

  // ==========================================
  // 4. CHECK ALL URLS WITH CURL (Check HTTP Status)
  // ==========================================
  console.log('\n--- 4. Checking All External URLs with curl ---');
  const distinctUrls = Array.from(new Set(linksInfo.details.map((d) => d.href)));
  for (const url of distinctUrls) {
    try {
      const code = execSync(`curl -sIL -A "Mozilla/5.0" -o /dev/null -w "%{http_code}" "${url}"`, { timeout: 10000 })
        .toString()
        .trim();
      results.urlChecks.push({ url, code: parseInt(code, 10), ok: code === '200' });
      console.log(`  [${code}] ${url}`);
    } catch (err) {
      results.urlChecks.push({ url, code: 0, ok: false, error: err.message });
      console.log(`  [FAIL] ${url}`);
    }
  }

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
  console.log('\nVivo-2 Specific Checks:');
  console.log(`  (a) Arrastrar globo cambia rotación: ${results.vivo2Checks.a_dragRotatesGlobe}`);
  console.log(`  (b) Pin hover/tap muestra tarjeta: ${results.vivo2Checks.b_pinCardDisplaysOnHoverOrTap}`);
  console.log(`  (c) Cada <a> tiene href real, _blank y noopener: ${results.vivo2Checks.c_allNewLinksHaveHrefTargetRel}`);
  console.log(`  (d) Modo oscuro cambia fondo 2019: ${results.vivo2Checks.d_darkModeTogglesBackground}`);
  console.log(`  (e) Menú hamburguesa abre en mobile: ${results.vivo2Checks.e_hamburgerMenuOpensMobile}`);
  console.log(`  (f) Letras 2026 asentadas en 360 y 390: ${results.vivo2Checks.f_lettersSettledIn360and390}`);
  console.log(`  (g) Globo entero en 768x1024: ${results.vivo2Checks.g_globeEntirelyInside768x1024}`);
  console.log(`URLs con HTTP 200: ${results.urlChecks.filter((u) => u.ok).length} / ${results.urlChecks.length}`);
  console.log(`Total screenshots generated: ${results.screenshots.length}`);
  console.log('======================================================\n');

  fs.writeFileSync(
    path.join(CAPTURES_DIR_V2, 'results.json'),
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

  if (!results.vivo2Checks.a_dragRotatesGlobe) throw new Error('Check (a) failed: Drag did not rotate globe');
  if (!results.vivo2Checks.b_pinCardDisplaysOnHoverOrTap) throw new Error('Check (b) failed: Pin card did not display');
  if (!results.vivo2Checks.c_allNewLinksHaveHrefTargetRel) throw new Error('Check (c) failed: Some links missing href, _blank, or noopener');
  if (!results.vivo2Checks.d_darkModeTogglesBackground) throw new Error('Check (d) failed: Dark mode did not change background');
  if (!results.vivo2Checks.e_hamburgerMenuOpensMobile) throw new Error('Check (e) failed: Hamburger menu did not open');
  if (!results.vivo2Checks.f_lettersSettledIn360and390) throw new Error('Check (f) failed: 2026 title letters not settled in mobile');
  if (!results.vivo2Checks.g_globeEntirelyInside768x1024) throw new Error('Check (g) failed: Globe not entirely inside in 768x1024');

  const failedUrls = results.urlChecks.filter((u) => !u.ok);
  if (failedUrls.length > 0) {
    throw new Error(`Found ${failedUrls.length} URLs that did not return HTTP 200: ${failedUrls.map((u) => u.url).join(', ')}`);
  }

  console.log('ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error('Verification Script Failed:', err);
  process.exit(1);
});
