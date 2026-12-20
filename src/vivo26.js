// 2026 vivo: Liquid Glass (refracción real en los bordes), rayos X con el cursor que dejan ver
// la página de 1996 debajo de la de 2026, y botones magnéticos.
import gsap from 'gsap';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
// backdrop-filter con url(#filtro) solo lo dibuja Chromium; el resto usa vidrio esmerilado común
const chromium = !!navigator.userAgentData?.brands?.some((b) => /Chromium/.test(b.brand));

// ── Liquid Glass ──
// Mapa de desplazamiento de un rectángulo redondeado: cerca del borde los píxeles se desvían
// hacia adentro (como el canto curvo de una lente), en el centro quedan quietos.
// Canal R = desvío en x, canal G = desvío en y (128 = sin desvío).
function displacementMap(w, h, r, bezel) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // distancia con signo al borde del rectángulo redondeado (positiva adentro)
      const qx = Math.abs(x + 0.5 - w / 2) - (w / 2 - r);
      const qy = Math.abs(y + 0.5 - h / 2) - (h / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
      const d = r - (Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0));
      let dx = 0, dy = 0;
      if (d > 0 && d < bezel) {
        // normal hacia afuera
        let nx, ny;
        if (ox > 0 || oy > 0) { const l = Math.hypot(ox, oy) || 1; nx = ox / l; ny = oy / l; }
        else if (qx > qy) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
        nx *= Math.sign(x + 0.5 - w / 2) || 1;
        ny *= Math.sign(y + 0.5 - h / 2) || 1;
        const t = 1 - d / bezel;
        const m = t * t * (3 - 2 * t); // perfil suave: más desvío pegado al canto
        dx = -nx * m; dy = -ny * m;
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 + dx * 127;
      img.data[i + 1] = 128 + dy * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

let defs;
let glassId = 0;
function glassify(el, { radius, bezel = 18, scale = 46 } = {}) {
  el.classList.add('lg');
  if (!chromium) return;
  if (!defs) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.setAttribute('aria-hidden', 'true');
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }
  const id = `lg${++glassId}`;
  const build = () => {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const r = Math.min(radius ?? h / 2, h / 2, w / 2);
    const map = displacementMap(w, h, r, Math.min(bezel, r));
    let f = defs.querySelector(`#${id}`);
    if (!f) {
      f = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
      f.id = id;
      f.setAttribute('color-interpolation-filters', 'sRGB');
      f.setAttribute('filterUnits', 'userSpaceOnUse');
      f.setAttribute('primitiveUnits', 'userSpaceOnUse');
      defs.appendChild(f);
    }
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h);
    f.innerHTML = `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" result="map" preserveAspectRatio="none"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="soft"/>
      <feDisplacementMap in="soft" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="bent"/>
      <feColorMatrix in="bent" type="saturate" values="1.35"/>`;
    el.style.backdropFilter = el.style.webkitBackdropFilter = `url(#${id})`;
  };
  build();
  new ResizeObserver(build).observe(el);
}

// ── Lente de vidrio que se puede arrastrar ──
function setupLens(s26) {
  const lens = document.createElement('div');
  lens.className = 'glass-lens';
  lens.setAttribute('role', 'img');
  lens.setAttribute('aria-label', 'A drop of Liquid Glass you can drag around');
  lens.innerHTML = '<span>Liquid Glass · 2025<br><b>drag me</b></span>';
  s26.appendChild(lens);
  glassify(lens, { bezel: 34, scale: 70 });
  const place = () => {
    const c = window.__globe?.getScreenCircle?.();
    if (!c) return;
    const r = s26.getBoundingClientRect();
    gsap.set(lens, { left: c.cx - r.left - c.r * 0.62, top: c.cy - r.top + c.r * 0.62, x: 0, y: 0 });
    // sin globo (WebGL apagado) la lente no tiene dónde ir y no se muestra
    lens.classList.add('placed');
  };
  addEventListener('globe-ready', place);
  place();
  addEventListener('resize', place);
  // 2026 está oculta al cargar (medidas en 0): se vuelve a ubicar cuando termina de armarse
  new MutationObserver(() => { if (document.documentElement.classList.contains('built26')) place(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.fonts?.ready.then(place);
  let bob = reduced ? null : gsap.to(lens, { y: -10, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  let sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
  lens.addEventListener('pointerdown', (e) => {
    drag = true; lens.setPointerCapture(e.pointerId); bob?.pause();
    sx = e.clientX; sy = e.clientY; ox = gsap.getProperty(lens, 'x'); oy = gsap.getProperty(lens, 'y');
    gsap.to(lens, { scale: 1.12, duration: 0.3, ease: 'back.out(2)' });
  });
  lens.addEventListener('pointermove', (e) => {
    if (!drag) return;
    gsap.set(lens, { x: ox + e.clientX - sx, y: oy + e.clientY - sy });
  });
  const up = () => { if (!drag) return; drag = false; gsap.to(lens, { scale: 1, duration: 0.6, ease: 'elastic.out(1, .4)' }); };
  lens.addEventListener('pointerup', up);
  lens.addEventListener('pointercancel', up);
  return lens;
}

// ── Rayos X: una mancha líquida sigue al cursor y deja ver la página de 1996 que sigue debajo ──
function setupXray(s26) {
  const xr = $('.xray26');
  if (!xr || !finePointer || reduced) return;
  const N = 9;
  const pts = Array.from({ length: N }, () => ({ x: -999, y: -999 }));
  let mx = -999, my = -999, on = 0, target = 0;
  s26.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    // no sobre botones, enlaces ni tarjetas: ahí el cursor tiene que poder hacer clic tranquilo
    target = e.target.closest('a, button, .best-web, .glass-lens, .pin-card, .globe-pin-btn') ? 0 : 1;
  });
  s26.addEventListener('pointerleave', () => { target = 0; });
  gsap.ticker.add(() => {
    if (!document.documentElement.classList.contains('built26')) { xr.style.visibility = 'hidden'; return; }
    on += (target - on) * 0.08;
    let px = mx, py = my;
    pts.forEach((p, i) => {
      const k = i === 0 ? 0.35 : 0.42;
      p.x += (px - p.x) * k; p.y += (py - p.y) * k;
      px = p.x; py = p.y;
    });
    if (on < 0.01) { xr.style.visibility = 'hidden'; return; }
    xr.style.visibility = 'visible';
    const base = 120 * on;
    const layers = pts.map((p, i) => {
      const r = Math.max(0, base * (1 - i / (N + 2)));
      return `radial-gradient(circle at ${p.x.toFixed(1)}px ${p.y.toFixed(1)}px, #000 ${(r * 0.72).toFixed(1)}px, transparent ${r.toFixed(1)}px)`;
    }).join(',');
    xr.style.webkitMaskImage = xr.style.maskImage = layers;
  });
}

// ── Botones magnéticos ──
function setupMagnets() {
  if (!finePointer || reduced) return;
  $$('.s26 .eras button, .s26 .btn-src, .s26 .rewind, .s26 .mark').forEach((b) => {
    const qx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      qx((e.clientX - r.left - r.width / 2) * 0.35);
      qy((e.clientY - r.top - r.height / 2) * 0.45);
    });
    b.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });
}

// ── 10-nov (de mis guardados): luz bajo el cursor en las tarjetas ──
function setupCardLight() {
  document.querySelectorAll('.best-card').forEach((c, i) => {
    c.style.setProperty('--i', i % 8);
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

// ── 10-nov: "thinking orb" — 2026 es la era de los agentes: uno lee esta página mientras la miras ──
function setupAgent() {
  const head = $('.s26 .best-web-head');
  if (!head) return;
  const pill = document.createElement('div');
  pill.className = 'agent26';
  pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = '<canvas width="44" height="44"></canvas><span>Agent reading this page…</span>';
  head.appendChild(pill);
  const cv = pill.querySelector('canvas'), g = cv.getContext('2d'), label = pill.querySelector('span');
  // esfera de Fibonacci: 70 puntos repartidos parejo, girando
  const N = 70, P = Array.from({ length: N }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  let t = 0;
  const draw = () => {
    t += reduced ? 0 : 0.016;
    g.clearRect(0, 0, 44, 44);
    const breathe = 1 + Math.sin(t * 2.2) * 0.08, ca = Math.cos(t * 0.9), sa = Math.sin(t * 0.9), cb = Math.cos(0.5), sb = Math.sin(0.5);
    for (const [x, y, z] of P) {
      const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
      const k = (z2 + 1) / 2;
      g.fillStyle = `rgba(255,${180 + 60 * k | 0},${40 + 120 * k | 0},${0.25 + 0.75 * k})`;
      g.beginPath(); g.arc(22 + x1 * 17 * breathe, 22 + y1 * 17 * breathe, 0.8 + 1.4 * k, 0, 6.283); g.fill();
    }
  };
  gsap.ticker.add(() => { if (document.documentElement.classList.contains('built26')) draw(); });
  draw();
  const STEPS = ['Agent reading this page…', 'Parsing 1996 HTML…', 'Comparing 30 years…', 'Found: still under construction', 'Summarising for you…'];
  let k = 0;
  if (!reduced) setInterval(() => {
    label.style.opacity = 0;
    setTimeout(() => { label.textContent = STEPS[++k % STEPS.length]; label.style.opacity = 1; }, 350);
  }, 2600);
}

export function setupVivo26() {
  const s26 = $('#s26');
  if (!s26) return;
  // vidrio líquido en la barra de épocas, los botones y la tarjeta de los pines
  glassify($('.s26 .eras'));
  $$('.s26 .btn-src, .s26 .rewind').forEach((b) => glassify(b, { bezel: 12, scale: 30 }));
  glassify($('#pinCard'), { radius: 16, bezel: 22, scale: 50 });
  if (!reduced) setupLens(s26);
  setupXray(s26);
  setupMagnets();
  setupCardLight();
  setupAgent();
}
