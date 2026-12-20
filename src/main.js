import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { morphText } from './morph.js';
import { setupVivo26 } from './vivo26.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 720px)').matches;

// ── 1996: al pasar el mouse por la Tierra se escribe el <img> que la puso ahí ──
const earth96 = $('#earth96');
const peek = $('.peek', earth96);
const peekCode = $('.peek-code', earth96);
const IMG_CODE = '<img src="earth.gif" width=100 height=100>';
let typer;
function showPeek() {
  clearInterval(typer);
  peek.classList.add('on');
  if (reduced) { peekCode.textContent = IMG_CODE; return; }
  let i = 0;
  peekCode.textContent = '';
  typer = setInterval(() => { peekCode.textContent = IMG_CODE.slice(0, ++i); if (i >= IMG_CODE.length) clearInterval(typer); }, 28);
}
function hidePeek() { clearInterval(typer); peek.classList.remove('on'); }
earth96.addEventListener('mouseenter', showPeek);
earth96.addEventListener('mouseleave', hidePeek);
earth96.addEventListener('click', () => (peek.classList.contains('on') ? hidePeek() : showPeek()));

// ── globo (carga diferida: three.js y la textura solo cuando hace falta) ──
let globePromise;

// 2026-11-09: hueco libre para el globo. Mide el diseño real (offset*, sin transformaciones) y elige
// el más grande entre "a la derecha del texto" y "debajo del texto". Así el globo crece y no pisa nada.
function globeSlot(w, h) {
  if (!root.classList.contains('story')) return { cx: w / 2, cy: h / 2, r: Math.min(w, h) / 2 / 1.25 };
  const box = (sel) => {
    const el = $(sel);
    if (!el || getComputedStyle(el).display === 'none' || !el.offsetWidth) return null;
    return { l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight };
  };
  const nav = box('.s26 .nav26'), best = box('#bestWeb');
  const text = ['.s26 .title26', '.s26 .lede26', '.s26 .cue26', '.s26 .r-w95', '.s26 .r-gif', '.s26 .relic-note'].map(box).filter(Boolean);
  const top = (nav ? nav.b : 0) + 12;
  const bottom = (best ? best.t : h) - 12;
  const TAPE = 1.2;   // la cinta sobresale 1.2 radios: no puede tocar texto ni salirse arriba/abajo
  const SIDE = 1.04;  // a los costados de la pantalla solo cuida la Tierra; la cinta puede cortarse
  const distRect = (x, y, b) => Math.hypot(Math.max(b.l - x, 0, x - b.r), Math.max(b.t - y, 0, y - b.b));
  let bestC = { cx: w / 2, cy: (top + bottom) / 2, r: 60 };
  const N = 36;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const x = (w * i) / N, y = top + ((bottom - top) * j) / N;
    let r = Math.min((y - top) / TAPE, (bottom - y) / TAPE, x / SIDE, (w - x) / SIDE);
    for (const t of text) r = Math.min(r, (distRect(x, y, t) - 10) / TAPE);
    // a igual tamaño, preferir la derecha (la lectura va de izquierda a derecha)
    if (r > bestC.r + 2 || (Math.abs(r - bestC.r) <= 2 && x > bestC.cx)) bestC = { cx: x, cy: y, r };
  }
  bestC.r = Math.max(60, bestC.r);
  return bestC;
}

// en celular el titular, el texto y el botón de 2026 van en columna: cada uno empieza donde termina el anterior
function layout26() {
  const title = $('.s26 .title26'), lede = $('.s26 .lede26'), cue = $('.s26 .cue26');
  if (window.innerWidth > 720) { lede.style.top = ''; cue.style.top = ''; return; }
  if (!title.offsetHeight) return;
  lede.style.top = `${title.offsetTop + title.offsetHeight + 12}px`;
  cue.style.top = `${lede.offsetTop + lede.offsetHeight + 14}px`;
}

function globe() {
  globePromise ??= import('./globe.js').then(({ createGlobe }) => {
    const g = createGlobe($('#globe'), { small, reduced, slot: globeSlot });
    document.fonts?.ready.then(() => g.relayout());
    window.__globe = g;
    dispatchEvent(new Event('globe-ready'));
    return g;
  });
  return globePromise;
}

// ── botón de 1996 ──
const upgrade = $('#upgrade');
upgrade.addEventListener('click', () => {
  // el botón ya cumplió: ahora avisa que lo que sigue es scrollear
  upgrade.textContent = 'Upgrading... keep scrolling';
  reduced ? startCalm() : startStory();
}, { once: true });
// enlace de arriba: lleva al botón (en celular queda bajo el pliegue)
$('#jump96').addEventListener('click', (e) => {
  e.preventDefault();
  if (!root.classList.contains('story')) upgrade.scrollIntoView({ block: 'center' });
});

// movimiento reducido: las épocas quedan apiladas, sin pin ni animaciones
function startCalm() {
  root.classList.add('calm');
  layout26();
  globe().then((g) => g.renderOnce());
  $('#s07').scrollIntoView();
  $('#rewind').addEventListener('click', () => window.scrollTo(0, 0));
  $$('.eras button').forEach((b) => b.addEventListener('click', () => {
    const id = { 1996: 's96', 2000: 's96', 2004: 's96', 2007: 's07', 2013: 's07', 2019: 's19', 2022: 's19', 2026: 's26' }[b.dataset.era];
    document.getElementById(id).scrollIntoView({ behavior: 'auto' });
  }));
  const h2_19 = $('.s19 h2');
  if (h2_19) h2_19.textContent = "It's 2019. One page now fits every screen.";
  $$('.title26 .ch').forEach((c) => {
    c.classList.remove('scaffold', 'outline');
    c.style.transform = 'none';
  });
  const bestWeb = $('#bestWeb');
  if (bestWeb) bestWeb.style.opacity = '1';
  $$('.best-card').forEach((c) => {
    c.style.opacity = '1';
    c.style.transform = 'none';
  });
  setupSourceDrawer();
}

function startStory() {
  const scrolled = window.scrollY;
  const s96in = $('.s96-in');
  root.classList.add('story');
  window.scrollTo(0, 0);
  // la página de 1996 queda exactamente donde estaba y desde ahí se reconstruye
  gsap.set(s96in, { y: -scrolled });

  const lenis = new Lenis({ autoRaf: false, wheelMultiplier: 0.75, lerp: 0.07 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // posiciones del código de <FONT>: junto a la línea "NEW!"
  const newLine = $('.new96');
  const tagFont = $('.tag-font');
  const morph = $('.morph', tagFont);
  const FONT_FROM = '<FONT COLOR="red">NEW!</FONT>';
  const FONT_TO = '.new { color: #c00; font-weight: bold; }';
  morph.textContent = FONT_FROM;
  const placeTagFont = () => {
    const nl = newLine.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(newLine);
    const textW = range.getBoundingClientRect().width;
    gsap.set(tagFont, small
      ? { top: nl.bottom + 8 + scrolled, left: 8 }
      : { top: nl.top + nl.height / 2 - 18 + scrolled, left: nl.left + textW + 16 });
  };
  placeTagFont();

  const intro = $('.intro96');
  const introFrom = intro.textContent.replace(/\s+/g, ' ').trim();
  const introTo = intro.dataset.eraText;

  const h96 = new SplitText('.h96', { type: 'words,chars' });
  const title = new SplitText('.title26', { type: 'chars', charsClass: 'ch' });
  const chars26 = title.chars;
  chars26.forEach((c) => c.classList.add('scaffold'));

  const h2_19 = $('.s19 h2');
  const p19 = $('.s19 .copy19 p');
  const p19_original_html = p19 ? p19.innerHTML : '';
  const H07_TEXT = "It's 2007. The Web just learned to talk back.";
  const H19_TEXT = "It's 2019. One page now fits every screen.";
  const H26_TEXT = "Still under construction.";
  const H22_TEXT = "It's 2022. Everything is frosted glass.";
  const P07_TEXT = "Pages stop being brochures. JavaScript fetches data in the background.";
  const P19_TEXT = "More people browse on phones than on computers. Instead of a separate mobile site, one layout stretches and stacks to fit.";

  // SplitText para titular 2019: cada letra entra cayendo y rebotando
  h2_19.textContent = H19_TEXT;
  let title19 = new SplitText(h2_19, { type: 'words,chars', charsClass: 'ch19' });
  let chars19 = title19.chars;
  chars19.forEach((c) => { c.style.display = 'inline-block'; c.style.willChange = 'transform, opacity'; });

  const tagGrid = $('.tag-grid');
  const morphGrid = $('.morph', tagGrid);
  const tagMesh = $('.tag-mesh');
  const morphMesh = $('.morph', tagMesh);
  const GRID_FROM = '.col { float: left; width: 33%; }';
  const GRID_TO = '.cards { display: grid; grid-template-columns: repeat(3, 1fr); }';
  const MESH_FROM = '<img class="hero-img">';
  const MESH_TO = 'new THREE.Mesh(sphere, earth)';
  if (morphGrid) morphGrid.textContent = GRID_FROM;
  if (morphMesh) morphMesh.textContent = MESH_FROM;

  const s07 = $('#s07'), s19 = $('#s19'), s26 = $('#s26');
  gsap.set([s07, s19, s26], { autoAlpha: 0 });
  gsap.set('.tape', { xPercent: -120 });
  gsap.set(['.s19 .nav19', '.s19 h2', '.s19 .copy19 p', '.s19 .btn19', '.s19 .art19', '.s19 .b1', '.s19 .b2', '.s19 .art19 img', '.s19 article', '.s19 .foot19'], { autoAlpha: 0 });
  gsap.set(chars19, { autoAlpha: 0 });
  gsap.set(['.s26 .eras', '.s26 .btn-src', '.s26 .r-w95', '.s26 .r-gif', '.s26 .relic-note', '.s26 .lede26', '.s26 .cue26'], { autoAlpha: 0 });
  gsap.set(['.trans-07-19', '.trans-19-26'], { autoAlpha: 0 });
  gsap.set(['.shock26', '.year26'], { autoAlpha: 0 });
  gsap.set('.trans-07-19 .scaffold', { autoAlpha: 0 });
  gsap.set('.trans-19-26 .scaffold', { autoAlpha: 0 });
  gsap.set(['.s19-content', '.trans-07-19-content'], { y: 0 });
  gsap.set(['.trans-07-19 .yr-watermark', '.trans-19-26 .yr-watermark'], { autoAlpha: 1 });

  const MASK = `url(${import.meta.env.BASE_URL}mask/blob.svg)`;
  Object.assign(s26.style, {
    maskImage: MASK,
    webkitMaskImage: MASK,
    maskRepeat: 'no-repeat',
    webkitMaskRepeat: 'no-repeat',
  });

  const proxy = {
    intro: 0, font: 0,
    h19: 0, p19: 0, grid: 0,
    h26: 0, mesh: 0,
    mask: 0, build: 0,
    globeSpin: 0,
    entry: 0
  };

  // ── 10-nov: tinta estilo Susurrus. Un borde que se ondula con ruido mientras crece. ──
  // Suma de senos con fases que corren con el avance: el contorno cambia de forma al crecer,
  // como tinta que se abre en el papel. Curva suavizada por puntos medios (cuadráticas).
  function inkPath(cx, cy, R, p) {
    const N = 150, ph = p * 7, pts = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const n = 0.13 * Math.sin(3 * t + ph * 0.9) + 0.08 * Math.sin(5 * t - ph * 1.4 + 1.3)
        + 0.045 * Math.sin(9 * t + ph * 2.1 + 2.1) + 0.022 * Math.sin(17 * t - ph * 3.3)
        + 0.011 * Math.sin(31 * t + ph * 4.7 + 0.7);
      const r = Math.max(0, R * (1 + n));
      pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let m = mid(pts[N - 1], pts[0]);
    let d = `M${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {
      const q = pts[i], n2 = mid(pts[i], pts[(i + 1) % N]);
      d += `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${n2[0].toFixed(1)} ${n2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  const inkRim = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  inkRim.setAttribute('class', 'ink26');
  inkRim.setAttribute('aria-hidden', 'true');
  inkRim.innerHTML = '<path class="ink26-a"/><path class="ink26-b"/>';
  s26.appendChild(inkRim);

  const updateMask = () => {
    if (proxy.mask >= 1 || proxy.mask <= 0) {
      s26.style.maskImage = proxy.mask >= 1 ? 'none' : 'linear-gradient(transparent, transparent)';
      s26.style.webkitMaskImage = s26.style.maskImage;
      inkRim.style.opacity = '0';
      return;
    }
    void MASK;
    const isSmall = window.innerWidth <= 720;
    const art = $('.s19 .art19');
    let cx = window.innerWidth * (isSmall ? 0.5 : 0.74);
    let cy = window.innerHeight * (isSmall ? 0.28 : 0.46);
    if (art) {
      const r = art.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
      }
    }
    const maxDist = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy)
    );
    // blob.svg has minimum inner radius ~0.33 of bounding box
    const maxSize = (maxDist / 0.33) * 2;
    // pulso al nacer: al brotar la mancha de la Tierra hace un salto expansivo elástico
    let pulse = 1;
    if (proxy.mask > 0 && proxy.mask < 0.28) {
      const pNorm = proxy.mask / 0.28;
      pulse = 1 + 0.32 * Math.sin(pNorm * Math.PI);
    }
    void maxSize;
    // radio que cubre toda la pantalla aun en el valle más hondo del ruido (≈ -0.3)
    const R = proxy.mask * maxDist * 1.45 * pulse;
    const d = inkPath(cx, cy, R, proxy.mask);
    const W = window.innerWidth, H = window.innerHeight;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><path d='${d}'/></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    s26.style.maskImage = s26.style.webkitMaskImage = url;
    s26.style.maskSize = s26.style.webkitMaskSize = '100% 100%';
    s26.style.maskPosition = s26.style.webkitMaskPosition = '0 0';
    s26.style.maskRepeat = s26.style.webkitMaskRepeat = 'no-repeat';
    // borde de tinta: la mitad de adentro del trazo queda visible dentro de la mancha
    inkRim.setAttribute('viewBox', `0 0 ${W} ${H}`);
    inkRim.querySelectorAll('path').forEach((pa) => pa.setAttribute('d', d));
    inkRim.style.opacity = proxy.mask > 0 ? String(Math.min(1, (1 - proxy.mask) * 4)) : '0';
  };
  updateMask();

  // en celular las tarjetas de 2019 van una debajo de otra: el contenido sube lo justo para mostrar cada una
  const cards19 = $('.s19 .cards19');
  const cardEls = $$('.s19 article');
  const cardShift = (i) => {
    if (window.innerWidth > 720) return -260;
    const card = cardEls[i];
    const top = cards19.offsetTop + card.offsetTop;
    const bottom = top + card.offsetHeight;
    return Math.min(0, Math.max(window.innerHeight - 24 - bottom, 72 - top));
  };
  // los andamios de las tarjetas miden lo mismo que las tarjetas reales
  const syncCardScaffolds = () => {
    $$('.trans-07-19 .cards19-scaffold .scaffold').forEach((sc, i) => {
      if (cardEls[i]) sc.style.height = `${cardEls[i].offsetHeight}px`;
    });
  };
  syncCardScaffolds();

  // el código de la grilla queda dentro del contenido que se desplaza; en celular ese contenido
  // es más alto que la pantalla y la etiqueta quedaba abajo, fuera de vista
  if (small) s19.appendChild(tagGrid);

  // el andamio punteado del globo se arma justo donde va a aparecer la Tierra
  const placeGlobeScaffold = () => {
    const { cx, cy, r } = globeSlot(window.innerWidth, window.innerHeight);
    gsap.set('.trans-19-26 .sc-globe26', { left: cx - r * 1.2, top: cy - r * 1.2, width: r * 2.4, height: r * 2.4, right: 'auto', bottom: 'auto', xPercent: 0, x: 0 });
    gsap.set('.shock26', { left: cx - r, top: cy - r, width: r * 2, height: r * 2 });
    // los andamios de las reliquias van donde quedan las reliquias
    [['.sc-relic1', '.s26 .r-w95'], ['.sc-relic2', '.s26 .r-gif'], ['.sc-lede26', '.s26 .lede26']].forEach(([sc, el]) => {
      const e = $(el);
      if (e && e.offsetWidth) gsap.set(`.trans-19-26 ${sc}`, { left: e.offsetLeft - 6, top: e.offsetTop - 6, width: e.offsetWidth + 12, height: e.offsetHeight + 12, right: 'auto', bottom: 'auto' });
    });
  };
  layout26();
  placeGlobeScaffold();
  document.fonts?.ready.then(() => { layout26(); syncCardScaffolds(); placeGlobeScaffold(); });

  const tl = gsap.timeline({ defaults: { ease: 'power2.out', duration: 4 } });

  // 1996: la página vuelve al principio, la cinta entra y el texto se explica a sí mismo
  tl.to(s96in, { y: 0, duration: 3, ease: 'power2.inOut' }, 0)
    .to('.tape', { xPercent: 0, duration: 4 }, 0)
    // barra de estado de 1996: dice que hay que scrollear y se va apenas se empieza
    .to('.status96', { autoAlpha: 0, duration: 1.5 }, 1)
    .to(proxy, { intro: 1, duration: 6, ease: 'none', onUpdate: () => { intro.textContent = morphText(introFrom, introTo, proxy.intro); } }, 0.5)
  // <FONT> se convierte en CSS letra por letra
    .to(tagFont, { autoAlpha: 1, duration: 1 }, 6)
    .to(proxy, { font: 1, duration: 7, ease: 'none', onUpdate: () => {
      morph.textContent = morphText(FONT_FROM, FONT_TO, proxy.font);
      if (proxy.font >= 0.92) {
        $('.new-target')?.classList.add('new');
      } else {
        $('.new-target')?.classList.remove('new');
      }
    } }, 7)
  // 1996 → 2007: el viejo se cae, el nuevo se arma
    .to(tagFont, { autoAlpha: 0, duration: 1 }, 15)
    .to('.trans-96-07', { autoAlpha: 1, duration: 2 }, 15)
    .fromTo('.scaffold', { scale: 0.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 3, stagger: 0.4 }, 15.5)
    .fromTo('.fly-cell', { y: -40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 3, stagger: 0.4 }, 15.8)
    .to(h96.chars, { y: () => 140 + Math.random() * 80, rotation: () => gsap.utils.random(-40, 40), autoAlpha: 0, stagger: 0.12, duration: 4, ease: 'power2.in' }, 15)
    .to('.t96 td', { y: 260, rotation: (i) => (i ? 9 : -7), autoAlpha: 0, duration: 5, ease: 'power2.in', stagger: 0.8 }, 16)
    .to(s07, { autoAlpha: 1, duration: 3 }, 17)
    .from('.s07 .bar', { yPercent: -110, duration: 4 }, 17)
    .to('.s96', { autoAlpha: 0, duration: 3 }, 21)
    .from('.s07 .box', { y: 50, scale: 0.94, autoAlpha: 0, stagger: 1, duration: 4 }, 19)
    .from('.s07 .beta', { scale: 3.2, rotation: -20, autoAlpha: 0, duration: 2, ease: 'back.out(3)' }, 25)
    .to('.tag-radius', { autoAlpha: 1, duration: 1.5 }, 23)
    .to('.tape', { xPercent: 120, duration: 4, ease: 'power2.in' }, 26)
    .to('.trans-96-07', { autoAlpha: 0, duration: 2 }, 27)
    .to('.tag-radius', { autoAlpha: 0, duration: 1.5 }, 35)
  // 2007 (estabilizado) → 2010 (iPhone & Responsive Reflow):
    .to(s07, { scale: 0.88, autoAlpha: 0.12, duration: 4, ease: 'power2.in' }, 34)
    .to('.trans-phone', { autoAlpha: 1, duration: 2 }, 34.5)
    .fromTo('.phone-case', { y: 60, scale: 0.82 }, { y: 0, scale: 1, duration: 3, ease: 'back.out(1.4)' }, 34.5)
    .to('.tag-media', { autoAlpha: 1, duration: 1.5 }, 36)
    .to('.tag-media', { autoAlpha: 0, duration: 1.5 }, 44)
    .to('.trans-phone', { autoAlpha: 0, scale: 1.15, duration: 3, ease: 'power2.in' }, 45)

  // ── 2007 → 2019: Desarme de 2007 y construcción pieza por pieza de 2019 ──
    .to(s07, { scale: 1, autoAlpha: 1, duration: 2 }, 48)

    // 1. Desarme de 2007 pieza por pieza (Falla 2: al menos 6 unidades, stagger visible)
    .to('.s07 .beta', { scale: 0, rotation: 60, autoAlpha: 0, duration: 2, ease: 'back.in(2)' }, 50)
    .to('.s07 .tabs a', { y: -45, rotation: (i) => (i % 2 === 0 ? -12 : 12), autoAlpha: 0, stagger: 0.2, duration: 2, ease: 'power2.in' }, 50.5)
    .to('.s07 .logo', { x: -60, y: 30, rotation: -8, autoAlpha: 0, duration: 2 }, 51.5)
    .to('.s07 .bar', { yPercent: -120, duration: 2.5, ease: 'power2.in' }, 52)
    .to('.s07 .box-feed', { y: 180, rotation: 6, autoAlpha: 0, duration: 3.5, ease: 'power2.in' }, 52.5)
    .to('.s07 aside .box', { y: 150, rotation: (i) => (i ? -8 : 7), autoAlpha: 0, stagger: 0.6, duration: 3.5, ease: 'power2.in' }, 53.5)
    .to('.s07 .box-about', { y: 200, rotation: -4, autoAlpha: 0, duration: 3.5, ease: 'power2.in' }, 55)
    .to('.s07 .foot07', { autoAlpha: 0, duration: 2 }, 56.5)
    .to(s07, { autoAlpha: 0, duration: 1.5 }, 57.5)

    // 2. Andamios de 2019
    .to('.trans-07-19', { autoAlpha: 1, duration: 1.5 }, 56.5)
    .fromTo('.trans-07-19 .scaffold', { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 2, stagger: 0.2 }, 57)

    // 3. Piezas de 2019 una por una dentro de sus andamios
    .set(s19, { autoAlpha: 1 }, 58.5)
    // nav
    .fromTo('.s19 .nav19', { y: -260, scale: 0.88, rotation: -3, autoAlpha: 0 }, { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.4)' }, 58.5)
    .to('.trans-07-19 .sc-nav19', { autoAlpha: 0, duration: 0.8 }, 61)
    // titular morphing letra por letra con SplitText
    .set(h2_19, { autoAlpha: 1 }, 61)
    .fromTo(chars19, { y: -160, rotation: (i) => (i % 2 === 0 ? -18 : 18), scale: 0.5, autoAlpha: 0 }, { y: 0, rotation: 0, scale: 1, autoAlpha: 1, stagger: 0.04, duration: 3.5, ease: 'back.out(1.6)' }, 61)
    .to(proxy, { h19: 1, duration: 4.5, ease: 'none' }, 61)
    .call(() => {
      // Al terminar la animación, restaurar el texto limpio y completo de 2019
      if (title19 && title19.revert) title19.revert();
      h2_19.textContent = H19_TEXT;
    }, null, 65.5)
    .to('.trans-07-19 .sc-title19', { autoAlpha: 0, duration: 0.8 }, 65.5)
    // párrafo morphing
    .fromTo(p19, { y: 260, scale: 0.88, rotation: 4, autoAlpha: 0 }, { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.3)' }, 65)
    .to(proxy, { p19: 1, duration: 4.5, ease: 'none', onUpdate: () => {
      if (proxy.p19 >= 0.98) {
        p19.innerHTML = p19_original_html;
      } else {
        p19.textContent = morphText(P07_TEXT, P19_TEXT, proxy.p19);
      }
    } }, 65)
    .to('.trans-07-19 .sc-p19', { autoAlpha: 0, duration: 0.8 }, 69.5)
    // botón
    .fromTo('.s19 .btn19', { y: 220, scale: 0.45, rotation: -6, autoAlpha: 0 }, { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.7)' }, 68.5)
    .to('.trans-07-19 .sc-btn19', { autoAlpha: 0, duration: 0.8 }, 70.5)
    // arte (manchas pastel con rebote elástico y círculo de la Tierra)
    .set('.s19 .art19', { autoAlpha: 1 }, 70)
    .fromTo('.s19 .b1', { scale: 0, rotation: -40, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 2.5, ease: 'elastic.out(1, 0.45)' }, 70)
    .fromTo('.s19 .b2', { scale: 0, rotation: 40, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 2.5, ease: 'elastic.out(1, 0.45)' }, 71.5)
    .fromTo('.s19 .art19 img', { scale: 0.4, rotation: -25, autoAlpha: 0 }, { scale: 1.11, rotation: 0, autoAlpha: 1, duration: 3.5, ease: 'back.out(1.3)' }, 72.5)
    .to('.trans-07-19 .sc-art19', { autoAlpha: 0, duration: 0.8 }, 75.5)

    // 4. Desplazamiento scrubbeado y colocación de tarjetas 3D
    .to(['.s19-content', '.trans-07-19-content'], { y: () => cardShift(0), duration: 3, ease: 'power2.inOut' }, 74.5)
    // tarjeta 1
    .fromTo('.s19 article:nth-child(1)', { x: -140, y: 160, rotationX: 25, rotationY: -18, rotationZ: -7, scale: 0.82, autoAlpha: 0 }, { x: -25, y: 15, rotationX: 7, rotationY: -5, rotationZ: -5, scale: 1.0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.4)' }, 75)
    .to('.trans-07-19 .sc-card1', { autoAlpha: 0, duration: 0.8 }, 77.5)

    // tarjeta 2
    .to(['.s19-content', '.trans-07-19-content'], { y: () => cardShift(1), duration: 3, ease: 'power2.inOut' }, 77.5)
    .fromTo('.s19 article:nth-child(2)', { x: 130, y: -150, rotationX: -20, rotationY: 18, rotationZ: 6, scale: 0.82, autoAlpha: 0 }, { x: 18, y: -12, rotationX: -5, rotationY: 5, rotationZ: 4, scale: 1.0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.4)' }, 78)
    .to('.trans-07-19 .sc-card2', { autoAlpha: 0, duration: 0.8 }, 80.5)

    // tarjeta 3
    .to(['.s19-content', '.trans-07-19-content'], { y: () => cardShift(2), duration: 3, ease: 'power2.inOut' }, 80.5)
    .fromTo('.s19 article:nth-child(3)', { x: -110, y: 150, rotationX: 18, rotationY: -14, rotationZ: -5, scale: 0.82, autoAlpha: 0 }, { x: -12, y: 12, rotationX: 4, rotationY: -3, rotationZ: -3, scale: 1.0, autoAlpha: 1, duration: 2.5, ease: 'back.out(1.4)' }, 81)
    .to('.trans-07-19 .sc-card3', { autoAlpha: 0, duration: 0.8 }, 83.5)

    // 5. Código en vivo (.tag-grid) y alineación de tarjetas con golpe a la grilla
    .to(['.s19-content', '.trans-07-19-content'], { y: () => cardShift(2), duration: 1, ease: 'power2.out' }, 83.5)
    .to(tagGrid, { autoAlpha: 1, duration: 1 }, 83.5)
    .to(proxy, { grid: 1, duration: 4.5, ease: 'none', onUpdate: () => {
      morphGrid.textContent = morphText(GRID_FROM, GRID_TO, proxy.grid);
    } }, 84)
    .to('.s19 article', { x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0, rotationZ: 0, scale: 1.06, duration: 2.5, ease: 'power2.out', stagger: 0.15 }, 84.5)
    .to('.s19 article', { scale: 1.0, duration: 1.2, ease: 'back.out(2.5)', stagger: 0.1 }, 86.8)
    .fromTo('.s19 .foot19', { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 2 }, 86)

    // 6. Cierre de andamios y marca de agua (Falla 3)
    .to('.trans-07-19 .yr-watermark', { autoAlpha: 0, duration: 1 }, 88.5)
    .to('.trans-07-19', { autoAlpha: 0, duration: 1 }, 88.5)

    // 7. Retorno suave a la posición superior antes de que empiece 2019 → 2026 (Falla 1)
    .to(['.s19-content', '.trans-07-19-content'], { y: 0, duration: 4, ease: 'power2.inOut' }, 89.5)
    .to(tagGrid, { autoAlpha: 0, duration: 1.5 }, 92.5)

  // ── 2019 → 2026: Desarme de 2019 y construcción pieza por pieza de 2026 ──
    // 1. Titular muta hacia 2026 antes de desmontar
    // 1. Titular muta hacia 2026 antes de desmontar
    .to(proxy, { h26: 1, duration: 5, ease: 'none', onUpdate: () => {
      h2_19.textContent = morphText(H22_TEXT, H26_TEXT, proxy.h26);
    } }, 99)
    // 2. Desarme de 2019 pieza por pieza
    .to('.s19 article:nth-child(3)', { y: 70, autoAlpha: 0, duration: 2.5, ease: 'power2.in' }, 101)
    .to('.s19 article:nth-child(2)', { y: 70, autoAlpha: 0, duration: 2.5, ease: 'power2.in' }, 102)
    .to('.s19 article:nth-child(1)', { y: 70, autoAlpha: 0, duration: 2.5, ease: 'power2.in' }, 103)
    .to('.s19 .btn19', { scale: 0.7, autoAlpha: 0, duration: 2, ease: 'power2.in' }, 102.5)
    .to(p19, { y: -20, autoAlpha: 0, duration: 2, ease: 'power2.in' }, 103.5)
    .to(h2_19, { y: -30, autoAlpha: 0, duration: 2, ease: 'power2.in' }, 104.5)
    .to('.s19 .foot19', { autoAlpha: 0, duration: 1.5 }, 105)
    .to('.s19 .nav19', { y: -40, autoAlpha: 0, duration: 2.5, ease: 'power2.in' }, 105.5)

    // 3. Andamios de 2026
    .to('.trans-19-26', { autoAlpha: 1, duration: 1.5 }, 101)
    .fromTo('.trans-19-26 .scaffold', { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 2.5, stagger: 0.2 }, 101.5)

    // 4. Mancha amarilla con pulso y globo 3D con giro rápido que frena
    .call(() => globe().then((g) => g.start()), null, 102)
    .set(s26, { autoAlpha: 1 }, 103)
    .to(proxy, { mask: 1, duration: 13, ease: 'power2.inOut', onUpdate: updateMask }, 103)
    .fromTo('#globe', { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 4, ease: 'power2.out' }, 103)
    .fromTo(proxy, { entry: 0 }, { entry: 1, duration: 9, ease: 'back.out(1.7)', onUpdate: () => {
      if (globePromise) globePromise.then((g) => g.setEntry(proxy.entry));
    } }, 103)
    .fromTo(proxy, { globeSpin: 12.0 }, { globeSpin: 0, duration: 7, ease: 'power3.out', onUpdate: () => {
      if (globePromise) globePromise.then((g) => g.setEntrySpin && g.setEntrySpin(proxy.globeSpin));
    } }, 103)
    .to('.trans-19-26 .sc-globe26', { autoAlpha: 0, duration: 1.5 }, 109.5)
    // la Tierra cae: dos ondas de choque y el "2026" gigante se levanta detrás
    .fromTo('.shock26', { scale: 0.9, autoAlpha: 0.9 }, { scale: 2.8, autoAlpha: 0, duration: 4.5, ease: 'power2.out', stagger: 0.9 }, 105.5)
    .fromTo('.year26', { yPercent: 40, autoAlpha: 0, '--sp': '0.4em' }, { yPercent: 0, autoAlpha: 1, '--sp': '-0.04em', duration: 8, ease: 'power3.out' }, 106)
    .to(s19, { autoAlpha: 0, duration: 2 }, 107)

    // 5. Código en vivo (.tag-mesh) morphing letra por letra
    .to(tagMesh, { autoAlpha: 1, duration: 1.5 }, 105)
    .to(proxy, { mesh: 1, duration: 7, ease: 'none', onUpdate: () => {
      morphMesh.textContent = morphText(MESH_FROM, MESH_TO, proxy.mesh);
    } }, 106)

    // 6. Piezas de 2026 entrando una por una con desenfoque y gran desplazamiento
    // Riel de épocas
    .fromTo('.s26 .eras', { y: -120, filter: 'blur(12px)', autoAlpha: 0 }, { y: 0, filter: 'blur(0px)', autoAlpha: 1, duration: 3.5, ease: 'back.out(1.4)' }, 109)
    .to('.trans-19-26 .sc-nav26', { autoAlpha: 0, duration: 1.5 }, 112.5)
    // Botones View source y Rewind
    .fromTo('.s26 .btn-src', { y: -90, x: 50, filter: 'blur(12px)', autoAlpha: 0 }, { y: 0, x: 0, filter: 'blur(0px)', autoAlpha: 1, stagger: 0.3, duration: 3, ease: 'back.out(1.4)' }, 113)
    // Titular 2026 construcción tipográfica con pequeño salto letra a letra al pasar a sólido
    .to(proxy, { build: 1, duration: 16, ease: 'none', onUpdate: () => {
      const n = chars26.length;
      chars26.forEach((c, i) => {
        const local = proxy.build * (n + 12) - i;
        c.classList.toggle('scaffold', local < 0);
        c.classList.toggle('outline', local >= 0 && local < 6);
        if (local >= 6 && local < 9) {
          const pJump = (local - 6) / 3;
          const jumpY = -12 * Math.sin((1 - pJump) * Math.PI / 2);
          gsap.set(c, { y: jumpY });
        } else {
          gsap.set(c, { y: 0 });
        }
      });
    } }, 116)
    .call(() => {
      chars26.forEach((c) => {
        c.classList.remove('scaffold', 'outline');
        gsap.set(c, { y: 0 });
      });
    }, null, 132)
    .to('.trans-19-26 .sc-title26', { autoAlpha: 0, duration: 2 }, 121)
    // Restos flotantes
    .fromTo('.r-w95', { scale: 0.3, y: 80, filter: 'blur(10px)', autoAlpha: 0 }, { scale: 1, y: 0, filter: 'blur(0px)', autoAlpha: 0.95, duration: 4, ease: 'back.out(1.4)' }, 119)
    .fromTo('.r-gif', { scale: 0.3, y: 80, filter: 'blur(10px)', autoAlpha: 0 }, { scale: 1, y: 0, filter: 'blur(0px)', autoAlpha: 0.95, duration: 4, ease: 'back.out(1.4)' }, 120.5)
    .to(['.trans-19-26 .sc-relic1', '.trans-19-26 .sc-relic2'], { autoAlpha: 0, duration: 1.5, stagger: 0.3 }, 123)
    .fromTo('.s26 .relic-note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 2 }, 124)
    // Lede
    .fromTo('.s26 .lede26', { y: 120, filter: 'blur(12px)', autoAlpha: 0 }, { scale: 1, y: 0, filter: 'blur(0px)', autoAlpha: 1, duration: 3.5, ease: 'back.out(1.3)' }, 123)
    .to('.trans-19-26 .sc-lede26', { autoAlpha: 0, duration: 1.5 }, 126.5)
    // Cue
    .fromTo('.s26 .cue26', { x: 80, filter: 'blur(12px)', autoAlpha: 0 }, { x: 0, filter: 'blur(0px)', autoAlpha: 1, duration: 3, ease: 'back.out(1.4)' }, 126.5)
    .fromTo('.s26', { scale: 1.04 }, { scale: 1.0, duration: 7, ease: 'power2.out' }, 128)
    // Franja: The best of the Web, still under construction
    .fromTo('.best-web', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 3, ease: 'power2.out' }, 127)
    .fromTo('.best-card', { autoAlpha: 0, y: 40, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, stagger: 0.12, duration: 3, ease: 'back.out(1.4)' }, 128)
    // Cierre
    .to('.trans-19-26', { autoAlpha: 0, duration: 1.5 }, 127)
    .to(tagMesh, { autoAlpha: 0, duration: 1.5 }, 125.5)
    .to('.tag-vt', { autoAlpha: 1, duration: 1.5 }, 130)
    .to('.tag-vt', { autoAlpha: 0, duration: 1.5 }, 135)
    .to({}, { duration: 9 }, 134);

  // ════ 09-nov: eras nuevas (2000, 2004, 2013, 2022) como REMODELACIONES de la misma página ════
  // La página de 1996 se rehace como 2000 y 2004; la de 2007 como 2013; la de 2019 como 2022.
  // Se insertan corriendo la línea de tiempo (shiftChildren) sin tocar las transiciones existentes.
  // Marcas en tiempos originales: shiftChildren las corre junto con todo lo posterior.
  [['show2007', 21.3], ['stop2007', 32.7], ['show2019', 56.8], ['fix19a', 90.9], ['stop2019', 95], ['fix19b', 98.9],
    ['globeOn', 99.5], ['show2026', 100.8], ['stop2026', tl.duration()]].forEach(([n, t]) => tl.addLabel(n, t));
  tl.addLabel('stop1996', 6.5);
  // puntos donde se agregan descansos al final (se corren solos con cada inserción)
  [['phoneIn', 34], ['phone2010', 38.5], ['phone2013', 42], ['phoneOut', 44], ['cards19', 74.5], ['build2026', 116]]
    .forEach(([n, t]) => tl.addLabel(n, t));
  // para las pruebas viejas: convierte una fracción del recorrido original (sin eras nuevas) a la de ahora
  const D0 = tl.duration();
  window.__mapOld = (p) => {
    const t = p * D0;
    const t2 = t + (t >= 15 ? 40 : 0) + (t >= 50 ? 22 : 0) + (t >= 99 ? 32 : 0);
    return Math.min(1, t2 / tl.duration());
  };
  const INTRO_2000 = "It's 2000. The Web survived Y2K and went Flash-crazy: splash intros with a Skip button, scrolling marquees, glowing titles and tables nested inside tables. Everybody wants to be a portal.";
  const INTRO_2004 = 'It\'s 2004. Style moves out of the HTML and into CSS. Blogs are everywhere, Firefox 1.0 just shipped, and pages proudly wear their "valid XHTML" badges.';
  const H13 = "It's 2013. Everything goes flat.";
  const P13 = "iOS 7 drops the gloss: no more shiny buttons, fake leather or reflections. Flat colour, thin type, big photos and lots of white space. Bootstrap gives everyone the same 12-column grid.";
  const P22 = "Dark mode by default, frosted-glass panels floating over glowing gradients, and variable fonts that stretch to fit. backdrop-filter finally works in every major browser.";
  const h3_07 = $('.s07 h3'), p07 = $('.s07 .story p');
  const p07_html = p07.innerHTML;
  const p07_text = p07.textContent;
  const mark = document.createElement('div');
  mark.className = 'remodel-mark';
  mark.setAttribute('aria-hidden', 'true');
  document.body.appendChild(mark);

  // Una pieza: aparece su andamio, gira de canto, cambia de época en el medio y vuelve.
  // Cómo cae cada pieza vieja y cómo entra la nueva (k: 1 = lejos, 0 = en su lugar; puede pasar de 0 = rebote)
  const EASE_IN = gsap.parseEase('power2.in');
  const DEMOLISH = (k, i) => ({ y: k * k * innerHeight * 0.55, rotation: (i % 2 ? 1 : -1) * 16 * k, opacity: 1 - k });
  const REMODEL_FX = {
    // 2000, Flash: cada pieza llega girando desde el fondo, como una intro de Flash
    v2022: { ease: gsap.parseEase('power2.out'), enter: (k) => ({ y: 90 * k, scale: 1 - 0.1 * k, opacity: 1 - k, filter: `blur(${(k * 18).toFixed(1)}px)` }) },
  };
  function remodel(at, dur, rootEl, pieces, cls, label, texts = []) {
    const els = pieces.flatMap((q) => $$(q)).filter(Boolean);
    const n = els.length, win = Math.min(0.45, 2.4 / n);
    void win;
    // ventana por pieza más corta: se nota que entran de a una
    const win2 = Math.min(0.5, 1.9 / n);
    const st = { p: 0 };
    tl.set(mark, { textContent: label }, at)
      .fromTo(mark, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 1.5 }, at)
      .to(mark, { autoAlpha: 0, duration: 1.5 }, at + dur - 1)
      .fromTo(st, { p: 0 }, { p: 1, duration: dur, ease: 'none', onUpdate: () => {
        rootEl.classList.toggle(cls, st.p > 0.02);
        const fx = REMODEL_FX[cls];
        // eras sin efecto propio: el giro original, intacto
        if (!fx) els.forEach((el, i) => {
          const s0 = n > 1 ? (i / (n - 1)) * (1 - win) : 0;
          const l = Math.min(1, Math.max(0, (st.p - s0) / win));
          el.classList.toggle(cls, l >= 0.5);
          el.classList.toggle('remodeling', l > 0 && l < 1);
          const k = l < 0.5 ? l * 2 : (1 - l) * 2;
          gsap.set(el, { rotationX: k * 86, transformPerspective: 900 });
        });
        else els.forEach((el, i) => {
          const s0 = n > 1 ? (i / (n - 1)) * (1 - win2) : 0;
          const l = Math.min(1, Math.max(0, (st.p - s0) / win2));
          el.classList.toggle(cls, l >= 0.5);
          const busy = l > 0 && l < 1;
          el.classList.toggle('remodeling', busy);
          if (busy) {
            const v = l < 0.5 ? DEMOLISH(EASE_IN(l * 2), i) : fx.enter(1 - fx.ease((l - 0.5) * 2), i);
            gsap.set(el, { x: 0, y: 0, scale: 1, rotation: 0, rotationX: 0, opacity: 1, filter: 'none', ...v });
            el.__rm = true;
          } else if (el.__rm) {
            // al terminar (o al volver atrás) la pieza queda limpia, sin restos de la animación
            gsap.set(el, { x: 0, y: 0, scale: 1, rotation: 0, rotationX: 0, clearProps: 'opacity,filter' });
            el.__rm = false;
          }
        });
        texts.forEach(([el, from, to, html]) => {
          const q = Math.min(1, Math.max(0, (st.p - 0.15) / 0.55));
          if (q <= 0 && html) el.innerHTML = html;
          else el.textContent = morphText(from, to, q);
        });
      } }, at);
  }
  const P96 = ['.h96', '#earth96', '.s96 img[alt="Under Construction sign"]', '.intro96', '.new96', '.marquee00', '.t96', '.nav96', '.badges04', '.counter'];

  // se insertan de atrás hacia adelante para que cada corrimiento no mueva los puntos anteriores
  // 2019 → 2022
  tl.shiftChildren(32, true, 99);
  remodel(103, 20, s19, ['.s19 .nav19', '.s19 h2', '.s19 .copy19 p', '.s19 .btn19', '.s19 .art19', '.s19 article', '.s19 .foot19'], 'v2022', '2019 → 2022',
    [[h2_19, H19_TEXT, H22_TEXT], [p19, P19_TEXT, P22, p19_original_html]]);
  tl.addLabel('show2022', 103).addLabel('stop2022', 127);
  // 2007 → 2013
  tl.shiftChildren(22, true, 50);
  remodel(52, 12, s07, ['.s07 .bar', '.s07 .logo', '.s07 .tabs', '.s07 .box-about', '.s07 .reflect', '.s07 h3', '.s07 .pill', '.s07 .box-feed', '.s07 aside .box', '.s07 .foot07'], 'v2013', '2007 → 2013',
    [[h3_07, H07_TEXT, H13], [p07, p07_text, P13, p07_html]]);
  tl.addLabel('show2013', 52).addLabel('stop2013', 66);
  // 1996 → 2000 → 2004
  tl.shiftChildren(40, true, 15);
  tl.to(tagFont, { autoAlpha: 0, duration: 1 }, 15);
  remodel(16, 12, s96, P96, 'v2000', '1996 → 2000', [[intro, introTo, INTRO_2000]]);
  remodel(34, 12, s96, P96, 'v2004', '2000 → 2004', [[intro, INTRO_2000, INTRO_2004]]);
  tl.addLabel('show2000', 16).addLabel('stop2000', 30).addLabel('show2004', 34).addLabel('stop2004', 49);
  // al crearse, las remodelaciones dejaban el texto de 2000 en la página de 1996 hasta el primer scroll
  intro.textContent = introFrom;

  // descansos: al terminar cada época, una ficha con lo que la definía
  const CHIPS = [
    ['1996', 'HTML 3.2 · Netscape Navigator 3 · 28.8k modem', 'stop1996', 8],
    ['2000', 'Flash 5 · Internet Explorer 5 · 800×600', 'stop2000', 4],
    ['2004', 'CSS layouts · Firefox 1.0 · RSS', 'stop2004', 5],
    ['2007', 'Ajax · jQuery · iPhone', 'stop2007', 3],
    ['2013', 'Flat design · Bootstrap 3 · iOS 7', 'stop2013', 5],
    ['2019', 'Responsive · Grid · prefers-color-scheme', 'stop2019', 3],
    ['2022', 'Glassmorphism · dark mode · backdrop-filter', 'stop2022', 4],
  ];
  CHIPS.forEach(([yr, txt, lbl, hold]) => {
    const chip = document.createElement('div');
    chip.className = 'era-chip';
    chip.setAttribute('aria-hidden', 'true');
    chip.innerHTML = `<b>${yr}</b><span>${txt}</span>`;
    document.body.appendChild(chip);
    const t = tl.labels[lbl];
    tl.fromTo(chip, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.5, ease: 'back.out(1.6)' }, Math.max(0, t - 1.5))
      .to(chip, { autoAlpha: 0, y: -20, duration: 1.2, ease: 'power2.in' }, t + hold);
  });
  gsap.set('.era-chip', { autoAlpha: 0 });

  // descansos: pausas donde antes una escena pasaba sin dar tiempo a leerla
  // (de atrás hacia adelante, así cada pausa no corre los puntos anteriores)
  [['build2026', 3], ['cards19', 3], ['phoneOut', 2], ['phone2013', 3], ['phone2010', 3], ['phoneIn', 4]]
    .forEach(([lbl, units]) => tl.shiftChildren(units, true, tl.labels[lbl]));

  // teléfono de 2007 → 2010 → 2013: cada etapa dura lo que hay entre sus marcas
  const PHONE = [
    ['2007', '<b>The iPhone</b> puts the desktop Web in your pocket. But pages are tiny 960px brochures.'],
    ['2010', '<b>Ethan Marcotte</b> names <i>Responsive Web Design</i>. One layout adapts to any screen.'],
    ['2013–2014', '<b>iOS 7 & Material Design</b> kill the gloss. Flat colors, bold type, soft shadows.'],
  ];
  const miniWrap = $('.mini-wrap'), yrIph = $('.yr-iph'), calloutText = $('.callout-text');
  let phoneStage = 0;
  tl.eventCallback('onUpdate', () => {
    const t = tl.time();
    const stage = t < tl.labels.phone2010 ? 0 : t < tl.labels.phone2013 ? 1 : 2;
    if (stage === phoneStage) return;
    phoneStage = stage;
    miniWrap.classList.toggle('reflowed', stage >= 1);
    miniWrap.classList.toggle('flat-mode', stage >= 2);
    yrIph.textContent = PHONE[stage][0];
    calloutText.innerHTML = PHONE[stage][1];
  });

  // ritmo del scroll: 30vh por unidad de tiempo
  $('.story .track').style.height = `${Math.round(tl.duration() * 30)}vh`;
  const at = (lbl) => tl.labels[lbl] / tl.duration();
  const SHOW = ['1996', '2000', '2004', '2007', '2013', '2019', '2022', '2026'];

  const st = ScrollTrigger.create({
    trigger: '.track', start: 'top top', end: 'bottom bottom', scrub: 1.6, animation: tl, // antes scrub 0.8: ahora las animaciones alcanzan al scroll más despacio
    onUpdate: (self) => {
      const p = self.progress;
      if (p > at('globeOn')) globe().then((g) => { g.setProgress(p); g.start(); });
      else if (globePromise) globePromise.then((g) => g.stop());
      // 2026 terminada: titular vivo (ola periódica + reacción al cursor)
      if (p > 0.995 && !root.classList.contains('built26')) startWave26();
      else if (p < 0.985 && root.classList.contains('built26')) stopWave26();
      // marca la época actual en el riel
      const era = SHOW.filter((y) => y === '1996' || p >= at(`show${y}`)).pop();
      $$('.eras button').forEach((b) => b.classList.toggle('on', b.dataset.era === era));
      if (p >= at('fix19a') && p < at('fix19b')) {
        if (h2_19.textContent !== H19_TEXT) h2_19.textContent = H19_TEXT;
      }
    },
  });
  let wave26;
  function startWave26() {
    root.classList.add('built26');
    if (reduced) return;
    wave26?.kill();
    wave26 = gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 0.6 })
      .to(chars26, { y: -18, '--w': 100, duration: 0.28, ease: 'power2.out', stagger: 0.035 })
      .to(chars26, { y: 0, '--w': 82, duration: 0.9, ease: 'elastic.out(1, .35)', stagger: 0.035 }, 0.28);
  }
  function stopWave26() {
    root.classList.remove('built26');
    wave26?.kill();
    wave26 = null;
    gsap.set(chars26, { '--w': 82, rotation: 0 });
  }
  // para las pruebas: detener la ola y dejar las letras quietas
  window.__still26 = () => { wave26?.pause(0); gsap.set(chars26, { y: 0, '--w': 82, rotation: 0 }); };
  window.__tl = tl;
  window.__st = st;

  // riel de épocas y rebobinar
  const stops = Object.fromEntries(SHOW.map((y) => [y, y === '1996' ? 0 : at(`stop${y}`)]));
  window.__stops = stops;
  const go = (f) => lenis.scrollTo(st.start + (st.end - st.start) * f, { duration: 2.2 });
  $$('.eras button').forEach((b) => b.addEventListener('click', () => go(stops[b.dataset.era])));
  $('#rewind').addEventListener('click', () => go(0));
  setupSourceDrawer();
  window.addEventListener('resize', () => { layout26(); syncCardScaffolds(); ScrollTrigger.refresh(); updateMask(); placeGlobeScaffold(); });
}

// ── Source Drawer con código auténtico de cada época ──
const ERA_CODE = {
  1996: `<!-- 1996 · HTML 3.2 · Notepad -->
<BODY BGCOLOR="#C0C0C0" TEXT="#000000" LINK="#0000EE" VLINK="#551A8B">
<CENTER>
  <IMG SRC="earth.gif" WIDTH=100 HEIGHT=100 ALT="Spinning Earth">
  <H1>Welcome to My Home Page!!!</H1>
  <IMG SRC="under-construction.gif" WIDTH=120 HEIGHT=108>
  <BR><FONT SIZE=2><I>This page is under construction. Please come back soon!</I></FONT>
</CENTER>
<HR SIZE=3>
<P><FONT COLOR="#FF0000"><B>NEW!</B></FONT> Cool links! (11/08/96)</P>
<TABLE BORDER=1 CELLPADDING=4 CELLSPACING=2 WIDTH="100%">
  <TR>
    <TD WIDTH="50%" BGCOLOR="#FFFFFF"><B>My Favorite Links</B></TD>
    <TD WIDTH="50%" BGCOLOR="#FFFFFF"><B>What's New</B></TD>
  </TR>
</TABLE>
<CENTER>
  <FORM><INPUT TYPE="submit" VALUE="Upgrade this page to 2026 >>"></FORM>
  <P>You are visitor number <TT><FONT COLOR="#00FF00">0004817</FONT></TT></P>
</CENTER>`,

  2007: `<!-- 2007 · XHTML 1.0 + CSS 2.1 + Ajax -->
<div class="bar">
  <div class="logo">UnderConstructr<span class="beta">beta</span></div>
  <nav class="tabs"><a class="on">Home</a><a>Friends</a><a>Photos</a></nav>
</div>
<div class="wrap">
  <main>
    <section class="box">
      <h2>About this page</h2>
      <div class="hero">
        <div class="reflect"><img src="earth-photo.jpg"/></div>
        <h3>It's 2007. The Web just learned to talk back.</h3>
        <p>Ajax: JavaScript fetches data in the background.</p>
        <a class="btn">Keep scrolling »</a>
      </div>
    </section>
  </main>
</div>
<style>
  /* CSS 2.1 hacks & early vendor prefixes */
  .box { -webkit-border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,.2); }
  .btn { background: linear-gradient(#4f9a1c, #3f8a10); }
</style>`,

  2019: `<!-- 2019 · Responsive Design + CSS Grid + React -->
<header class="nav">
  <div class="logo"><i></i>Under Construction</div>
  <nav class="links"><a>Product</a><a>About</a><a class="cta">Get started</a></nav>
</header>
<section class="hero">
  <h1>It's 2019. One page now fits every screen.</h1>
  <div class="art"><img src="earth-photo.jpg" class="circle-mask"/></div>
</section>
<section class="cards">
  <article><h3>Flexbox & Grid</h3><p>2017 Baseline</p></article>
  <article><h3>Components</h3><p>React (2013)</p></article>
  <article><h3>Flat & dark</h3><p>prefers-color-scheme (2019)</p></article>
</section>
<style>
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
  @media (max-width: 768px) { .cards { grid-template-columns: 1fr; } }
</style>`,

  2026: `<!-- 2026 · WebGL (three.js) + View Transitions + Bricolage Grotesque -->
<canvas id="globe"></canvas>
<h2 class="title26">
  <span>STILL</span><span>UNDER</span><span>CONSTRUCTION.</span>
</h2>
<script type="module">
  import * as THREE from 'three';
  // 3D globe with NASA Blue Marble texture & atmospheric fresnel shader
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 128), material);
  scene.add(globe);

  // View Transitions API
  document.startViewTransition(() => rebuildScene());
</script>
<style>
  @view-transition { navigation: auto; }
  .title26 { font-variation-settings: "opsz" 96, "wdth" 75; }
</style>`
};

function setupSourceDrawer() {
  const drawer = $('#sourceDrawer');
  const codeEl = $('#srcCode code');
  const closeBtn = $('#closeDrawer');
  const viewBtn = $('#viewSource');
  if (!drawer || !codeEl) return;

  const showEra = (era) => {
    $$('.src-tab').forEach((t) => t.classList.toggle('on', t.dataset.src === era));
    codeEl.textContent = ERA_CODE[era] || '';
  };

  viewBtn?.addEventListener('click', () => {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    const curEra = $('.eras button.on')?.dataset.era || '2026';
    showEra(curEra);
  });

  closeBtn?.addEventListener('click', () => {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  });

  $$('.src-tab').forEach((tab) => {
    tab.addEventListener('click', () => showEra(tab.dataset.src));
  });
}

function setup2019Interactions() {
  const darkToggle19 = $('#darkToggle19');
  if (darkToggle19) {
    darkToggle19.addEventListener('click', () => {
      $('#s19')?.classList.toggle('dark-mode');
    });
  }

  const burger19 = $('#burger19');
  const links19 = $('#links19');
  if (burger19 && links19) {
    burger19.addEventListener('click', () => {
      const isOpen = links19.classList.toggle('open');
      burger19.classList.toggle('open', isOpen);
      burger19.setAttribute('aria-expanded', String(isOpen));
    });
  }
}

function setup2026Interactions() {
  const s26 = $('#s26');
  const cursorGlow = $('.cursor-glow');

  if (s26 && cursorGlow) {
    s26.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || reduced) return;
      cursorGlow.style.opacity = '1';
      cursorGlow.style.left = `${e.clientX}px`;
      cursorGlow.style.top = `${e.clientY}px`;
      gsap.to('.year26', { x: (e.clientX / innerWidth - 0.5) * -60, y: (e.clientY / innerHeight - 0.5) * -40, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });

      if (!root.classList.contains('built26')) return;
      $$('.title26 .ch').forEach((ch) => {
        const r = ch.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / 170);
        const f = k * k * (3 - 2 * k);
        gsap.to(ch, { '--w': 82 + 18 * f, y: -14 * f, rotation: -dx / 170 * 8 * f, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      });
    });

    s26.addEventListener('pointerleave', () => {
      cursorGlow.style.opacity = '0';
      $$('.title26 .ch').forEach((ch) => {
        gsap.to(ch, { '--w': 82, y: 0, rotation: 0, duration: 0.6, ease: 'elastic.out(1, .45)', overwrite: 'auto' });
      });
    });
  }

  // 2026-11-09: franja de tarjetas como carrusel infinito (8 originales + 8 copias)
  const grid = $('.best-web-grid');
  if (grid && !reduced) {
    const rail = document.createElement('div');
    rail.className = 'best-web-rail';
    grid.parentNode.insertBefore(rail, grid);
    rail.appendChild(grid);
    $$('.best-card', grid).forEach((card) => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      copy.classList.add('best-card-copy');
      grid.appendChild(copy);
    });
  }

  // Tarjetas magnéticas con inclinación 3D que siguen levemente al cursor
  $$('.best-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || reduced) return;
      const r = card.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      const rx = (-y / (r.height / 2)) * 8;
      const ry = (x / (r.width / 2)) * 10;
      gsap.to(card, {
        rotateX: rx,
        rotateY: ry,
        x: x * 0.14,
        y: y * 0.14,
        duration: 0.25,
        ease: 'power2.out',
        transformPerspective: 500,
        overwrite: 'auto',
      });
    });
    card.addEventListener('pointerleave', () => {
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        x: 0,
        y: 0,
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
  });
}

// Inicializar interacciones globales de 2019 y 2026
setup2019Interactions();
setup2026Interactions();
setupVivo26();

