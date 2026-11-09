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
    document.getElementById(id).scrollIntoView();
  }));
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
  Object.assign(s26.style, { maskImage: MASK, webkitMaskImage: MASK, maskRepeat: 'no-repeat', webkitMaskRepeat: 'no-repeat', maskPosition: small ? '50% 78%' : '72% 50%', webkitMaskPosition: small ? '50% 78%' : '72% 50%' });
  const setMask = (v) => { s26.style.maskSize = v; s26.style.webkitMaskSize = v; };
  setMask('0% 0%');

  const proxy = { intro: 0, font: 0, phone: 0, mask: 0, build: 0 };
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
    .to(proxy, { mask: 1, duration: 12, ease: 'power2.inOut', onUpdate: () => { const v = proxy.mask * 420; setMask(`${v}% ${v}%`); } }, 60)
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
  window.addEventListener('resize', () => ScrollTrigger.refresh());
}
