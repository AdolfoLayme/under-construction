import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { morphText } from './morph.js';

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
function globe() {
  globePromise ??= import('./globe.js').then(({ createGlobe }) => createGlobe($('#globe'), { small, reduced }));
  return globePromise;
}

// ── botón de 1996 ──
const upgrade = $('#upgrade');
upgrade.addEventListener('click', () => (reduced ? startCalm() : startStory()), { once: true });

// movimiento reducido: las épocas quedan apiladas, sin pin ni animaciones
function startCalm() {
  root.classList.add('calm');
  globe().then((g) => g.renderOnce());
  $('#s07').scrollIntoView();
  $('#rewind').addEventListener('click', () => window.scrollTo(0, 0));
  $$('.eras button').forEach((b) => b.addEventListener('click', () => {
    const id = { 1996: 's96', 2007: 's07', 2019: 's19', 2026: 's26' }[b.dataset.era];
    document.getElementById(id).scrollIntoView({ behavior: 'auto' });
  }));
  $$('.title26 .ch').forEach((c) => c.classList.remove('scaffold', 'outline'));
  setupSourceDrawer();
}

function startStory() {
  const scrolled = window.scrollY;
  const s96in = $('.s96-in');
  root.classList.add('story');
  window.scrollTo(0, 0);
  // la página de 1996 queda exactamente donde estaba y desde ahí se reconstruye
  gsap.set(s96in, { y: -scrolled });

  const lenis = new Lenis({ autoRaf: false });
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

  const h96 = new SplitText('.h96', { type: 'chars' });
  const title = new SplitText('.title26', { type: 'chars', charsClass: 'ch' });
  const chars26 = title.chars;
  chars26.forEach((c) => c.classList.add('scaffold'));

  const s07 = $('#s07'), s19 = $('#s19'), s26 = $('#s26');
  gsap.set([s07, s19, s26], { autoAlpha: 0 });
  gsap.set('.tape', { xPercent: -120 });
  const MASK = 'url(/mask/blob.svg)';
  Object.assign(s26.style, {
    maskImage: MASK,
    webkitMaskImage: MASK,
    maskRepeat: 'no-repeat',
    webkitMaskRepeat: 'no-repeat',
  });

  const proxy = { intro: 0, font: 0, phone: 0, mask: 0, build: 0 };

  const updateMask = () => {
    if (proxy.mask >= 1) {
      s26.style.maskImage = 'none';
      s26.style.webkitMaskImage = 'none';
      return;
    }
    s26.style.maskImage = MASK;
    s26.style.webkitMaskImage = MASK;
    const art = $('.s19 .art19');
    let cx = window.innerWidth * (small ? 0.5 : 0.74);
    let cy = window.innerHeight * (small ? 0.28 : 0.46);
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
    // blob.svg has minimum inner radius ~0.38 of bounding box
    const maxSize = (maxDist / 0.38) * 2;
    const size = proxy.mask * maxSize;
    const posX = cx - size / 2;
    const posY = cy - size / 2;
    s26.style.maskSize = `${size}px ${size}px`;
    s26.style.webkitMaskSize = `${size}px ${size}px`;
    s26.style.maskPosition = `${posX}px ${posY}px`;
    s26.style.webkitMaskPosition = `${posX}px ${posY}px`;
  };
  updateMask();

  const tl = gsap.timeline({ defaults: { ease: 'power2.out', duration: 4 } });

  // 1996: la página vuelve al principio, la cinta entra y el texto se explica a sí mismo
  tl.to(s96in, { y: 0, duration: 3, ease: 'power2.inOut' }, 0)
    .to('.tape', { xPercent: 0, duration: 4 }, 0)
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
    .to(proxy, { phone: 1, duration: 10, ease: 'none', onUpdate: () => {
      const p = proxy.phone;
      const wrap = $('.mini-wrap');
      const badge = $('.yr-iph');
      const text = $('.callout-text');
      if (wrap) {
        wrap.classList.toggle('reflowed', p >= 0.35);
        wrap.classList.toggle('flat-mode', p >= 0.7);
      }
      if (badge && text) {
        if (p < 0.35) {
          badge.textContent = '2007';
          text.innerHTML = '<b>The iPhone</b> puts the desktop Web in your pocket. But pages are tiny 960px brochures.';
        } else if (p < 0.7) {
          badge.textContent = '2010';
          text.innerHTML = '<b>Ethan Marcotte</b> names <i>Responsive Web Design</i>. One layout adapts to any screen.';
        } else {
          badge.textContent = '2013–2014';
          text.innerHTML = '<b>iOS 7 & Material Design</b> kill the gloss. Flat colors, bold type, soft shadows.';
        }
      }
    } }, 35)
    .to('.tag-media', { autoAlpha: 0, duration: 1.5 }, 44)
    .to('.trans-phone', { autoAlpha: 0, scale: 1.15, duration: 3, ease: 'power2.in' }, 45)
  // 2017 → 2019: Entra 2019 con cards y grid
    .to(s07, { autoAlpha: 0, duration: 1 }, 46)
    .to(s19, { autoAlpha: 1, duration: 3 }, 46)
    .from('.s19 .nav19', { y: -40, autoAlpha: 0, duration: 3 }, 46)
    .from('.s19 .copy19 > *', { y: 60, autoAlpha: 0, stagger: 1, duration: 4 }, 47)
    .from('.s19 .art19', { scale: 0.86, autoAlpha: 0, duration: 5 }, 48)
    .from('.s19 article', { y: 90, autoAlpha: 0, stagger: 1, duration: 4 }, 50)
    .to('.tag-grid', { autoAlpha: 1, duration: 1.5 }, 53)
    .to('.tag-grid', { autoAlpha: 0, duration: 1.5 }, 60)
  // 2019 → 2026: la mancha amarilla nace en la Tierra y se traga la página
    .call(() => globe().then((g) => g.start()), null, 57)
    .set(s26, { autoAlpha: 1 }, 60)
    .to(proxy, { mask: 1, duration: 12, ease: 'power2.inOut', onUpdate: updateMask }, 60)
    .to(s19, { autoAlpha: 0, duration: 3 }, 69)
    .to('.tag-mesh', { autoAlpha: 1, duration: 1.5 }, 66)
    .to('.tag-mesh', { autoAlpha: 0, duration: 1.5 }, 80)
  // 2026: las letras se construyen (andamio → contorno → sólido)
    .to(proxy, { build: 1, duration: 18, ease: 'none', onUpdate: () => {
      const n = chars26.length;
      chars26.forEach((c, i) => {
        const local = proxy.build * (n + 6) - i;
        c.classList.toggle('scaffold', local < 0);
        c.classList.toggle('outline', local >= 0 && local < 6);
      });
    } }, 72)
    .fromTo('.r-w95', { y: 60 }, { y: -80, ease: 'none', duration: 40 }, 60)
    .fromTo('.r-gif', { y: 30 }, { y: -50, ease: 'none', duration: 40 }, 60)
    .to('.tag-vt', { autoAlpha: 1, duration: 1.5 }, 92)
    .to('.tag-vt', { autoAlpha: 0, duration: 1.5 }, 98.5)
    .to({}, { duration: 6 }, 94);

  const st = ScrollTrigger.create({
    trigger: '.track', start: 'top top', end: 'bottom bottom', scrub: 0.8, animation: tl,
    onUpdate: (self) => {
      const p = self.progress;
      if (p > 0.55) globe().then((g) => { g.setProgress(p); g.start(); });
      else if (globePromise) globePromise.then((g) => g.stop());
      // marca la época actual en el riel
      const era = p < 0.15 ? '1996' : p < 0.4 ? '2007' : p < 0.62 ? '2019' : '2026';
      $$('.eras button').forEach((b) => b.classList.toggle('on', b.dataset.era === era));
    },
  });

  // riel de épocas y rebobinar
  const stops = { 1996: 0, 2007: 0.31, 2019: 0.53, 2026: 1 };
  const go = (f) => lenis.scrollTo(st.start + (st.end - st.start) * f, { duration: 2.2 });
  $$('.eras button').forEach((b) => b.addEventListener('click', () => go(stops[b.dataset.era])));
  $('#rewind').addEventListener('click', () => go(0));
  setupSourceDrawer();
  window.addEventListener('resize', () => { ScrollTrigger.refresh(); updateMask(); });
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
  <FORM><INPUT TYPE="submit" VALUE="Upgrade this page"></FORM>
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
