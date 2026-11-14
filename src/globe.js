import {
  WebGLRenderer, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace, Mesh, SphereGeometry,
  MeshPhongMaterial, ShaderMaterial, BackSide, AdditiveBlending, Group, CanvasTexture, RepeatWrapping,
  CylinderGeometry, MeshStandardMaterial, DoubleSide, AmbientLight, DirectionalLight, Color,
  Vector3, RingGeometry, MeshBasicMaterial, Raycaster, Vector2,
  CatmullRomCurve3, TubeGeometry,
} from 'three';

export const WEB_PINS = [
  {
    id: 'cern',
    year: '1991',
    city: 'Geneva, Switzerland',
    title: 'CERN · The first website',
    desc: 'Tim Berners-Lee publishes the World Wide Web project on the NeXT computer.',
    url: 'https://info.cern.ch/hypertext/WWW/TheProject.html',
    lat: 46.23,
    lon: 6.05,
  },
  {
    id: 'mosaic',
    year: '1993',
    city: 'Urbana-Champaign, IL',
    title: 'NCSA Mosaic · Images meet text',
    desc: 'Marc Andreessen and Eric Bina release Mosaic, making the Web visual and popular.',
    url: 'https://web.archive.org/web/19970617013824/http://www.ncsa.uiuc.edu/SDG/Software/Mosaic/',
    lat: 40.11,
    lon: -88.24,
  },
  {
    id: 'w3c',
    year: '1994',
    city: 'Cambridge, MA',
    title: 'MIT · W3C is founded',
    desc: 'The World Wide Web Consortium is formed to define open standards for all.',
    url: 'https://www.w3.org/',
    lat: 42.36,
    lon: -71.09,
  },
  {
    id: 'archive',
    year: '1996',
    city: 'San Francisco, CA',
    title: 'Internet Archive · Saving the Web',
    desc: 'Brewster Kahle founds the Internet Archive to preserve digital culture.',
    url: 'https://web.archive.org/',
    lat: 37.77,
    lon: -122.42,
  },
  {
    id: 'iphone',
    year: '2007',
    city: 'Cupertino, CA',
    title: 'Apple · The Web in your pocket',
    desc: 'The iPhone launches with Safari, bringing the real desktop Web to mobile devices.',
    url: 'https://web.archive.org/web/20070110022756/http://www.apple.com/iphone/',
    lat: 37.33,
    lon: -122.03,
  },
  {
    id: 'rwd',
    year: '2010',
    city: 'Boston, MA',
    title: 'A List Apart · Responsive Web Design',
    desc: 'Ethan Marcotte coins RWD: fluid grids, flexible images, and media queries.',
    url: 'https://alistapart.com/article/responsive-web-design/',
    lat: 42.36,
    lon: -71.06,
  },
  {
    id: 'threejs',
    year: '2010',
    city: 'Paris, France',
    title: 'mrdoob · three.js brings 3D to Web',
    desc: 'Ricardo Cabello releases three.js, unlocking interactive 3D WebGL in the browser.',
    url: 'https://threejs.org/',
    lat: 48.85,
    lon: 2.35,
  },
  {
    id: 'react',
    year: '2013',
    city: 'Menlo Park, CA',
    title: 'Meta · React changes UI',
    desc: 'Declarative components and the Virtual DOM transform how modern web apps are built.',
    url: 'https://react.dev/',
    lat: 37.45,
    lon: -122.18,
  },
  // 2026-11-09: el mundo entero, no solo California
  {
    id: 'alibaba', year: '1999', city: 'Hangzhou, China',
    title: 'Alibaba · Trade goes online',
    desc: 'Jack Ma and 17 co-founders start Alibaba in an apartment, bringing small businesses online.',
    url: 'https://en.wikipedia.org/wiki/Alibaba_Group', lat: 30.27, lon: 120.15,
  },
  {
    id: 'meli', year: '1999', city: 'Buenos Aires, Argentina',
    title: 'Mercado Libre · A marketplace for a continent',
    desc: 'Marcos Galperin launches the online marketplace that grows across Latin America.',
    url: 'https://en.wikipedia.org/wiki/Mercado_Libre', lat: -34.6, lon: -58.38,
  },
  {
    id: 'skype', year: '2003', city: 'Tallinn, Estonia',
    title: 'Skype · Free calls over the Internet',
    desc: 'Estonian engineers build Skype and make voice calls across the world free.',
    url: 'https://en.wikipedia.org/wiki/Skype', lat: 59.44, lon: 24.75,
  },
  {
    id: 'spotify', year: '2006', city: 'Stockholm, Sweden',
    title: 'Spotify · Music becomes a stream',
    desc: 'Daniel Ek and Martin Lorentzon found Spotify; music moves from files to streams.',
    url: 'https://en.wikipedia.org/wiki/Spotify', lat: 59.33, lon: 18.07,
  },
  {
    id: 'ushahidi', year: '2008', city: 'Nairobi, Kenya',
    title: 'Ushahidi · Maps made by everyone',
    desc: 'Kenyan developers build an open-source map that crowdsources reports during a crisis.',
    url: 'https://en.wikipedia.org/wiki/Ushahidi', lat: -1.29, lon: 36.82,
  },
  {
    id: 'canva', year: '2013', city: 'Sydney, Australia',
    title: 'Canva · Design in a browser tab',
    desc: 'Canva launches and puts design tools for everyone inside the browser.',
    url: 'https://en.wikipedia.org/wiki/Canva', lat: -33.87, lon: 151.21,
  },
];

function latLonToVector3(lat, lon, radius = 1.015) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.cos(theta) * Math.sin(phi);
  const y = radius * Math.sin(lat * Math.PI / 180);
  const z = radius * Math.sin(theta) * Math.sin(phi);
  return new Vector3(x, y, z);
}

// Globo de 2026: textura NASA Blue Marble (dominio público) + atmósfera + cinta de obra + pines interactivos.
export function createGlobe(canvas, { small = false, reduced = false, slot = null } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const BASE_DIST = 6.2;
  camera.position.set(0, 0, BASE_DIST);

  const map = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/earth-bluemarble-${small ? '2k' : '4k'}.jpg`, () => render());
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const earth = new Mesh(new SphereGeometry(1, 128, 128), new MeshPhongMaterial({ map, shininess: 14, specular: new Color('#3a4a5a') }));

  // halo de atmósfera solo en el borde (fresnel invertido sobre una esfera apenas mayor)
  const atmo = new Mesh(new SphereGeometry(1.045, 96, 96), new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 vN; void main(){ float d = dot(vN, vec3(0., 0., 1.)); float i = pow(clamp(-d / 0.29, 0., 1.), 2.2); gl_FragColor = vec4(.62, .82, 1., 1.) * i; }',
  }));

  const globe = new Group();
  globe.add(earth);
  globe.rotation.set(0.35, -1.2, 0.18);
  const world = new Group();
  world.add(globe, atmo);
  scene.add(world);

  // cinta de obra: textura de canvas con rayas y texto, sobre un cilindro abierto inclinado
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 128;
  const g = c.getContext('2d');
  const paintTape = () => {
    g.fillStyle = '#FFC21A'; g.fillRect(0, 0, 2048, 128);
    g.fillStyle = '#17130B';
    for (let x = -128; x < 2048; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 96, 128); g.lineTo(x + 64, 128); g.fill(); }
    g.fillStyle = '#FFC21A'; g.fillRect(0, 34, 2048, 60);
    g.fillStyle = '#17130B'; g.font = '800 44px "Bricolage Grotesque Variable", Arial'; g.textBaseline = 'middle';
    const msg = 'UNDER CONSTRUCTION · SINCE 1996 · ';
    for (let x = 10; x < 2048; x += g.measureText(msg).width) g.fillText(msg, x, 66);
  };
  paintTape();
  const tapeTex = new CanvasTexture(c);
  tapeTex.wrapS = RepeatWrapping; tapeTex.repeat.set(2, 1); tapeTex.colorSpace = SRGBColorSpace;
  document.fonts?.ready.then(() => { paintTape(); tapeTex.needsUpdate = true; render(); });
  const tape = new Mesh(new CylinderGeometry(1.15, 1.15, 0.15, 200, 1, true), new MeshStandardMaterial({ map: tapeTex, side: DoubleSide, roughness: 0.55 }));
  tape.rotation.set(0.42, 0, -0.32);
  world.add(tape);

  scene.add(new AmbientLight('#fff1d0', 0.8));
  const sun = new DirectionalLight('#fff4dc', 3.4); sun.position.set(-4, 2.5, 3.5); scene.add(sun);
  const fill = new DirectionalLight('#ffb14a', 0.6); fill.position.set(4, -1, 2); scene.add(fill);

  // ── Pines en el globo con lugares reales de la historia de la Web ──
  const pinMeshes = [];
  const beaconMat = new MeshBasicMaterial({ color: 0xffc21a });
  const beaconActiveMat = new MeshBasicMaterial({ color: 0xffffff });
  const ringMat = new MeshBasicMaterial({ color: 0xffc21a, side: DoubleSide, transparent: true, opacity: 0.75 });

  WEB_PINS.forEach((pin, i) => {
    const pos = latLonToVector3(pin.lat, pin.lon, 1.018);
    const pinGroup = new Group();
    pinGroup.position.copy(pos);

    // Pequeño faro luminoso
    const beacon = new Mesh(new SphereGeometry(0.024, 16, 16), beaconMat);
    // Anillo concéntrico en la superficie
    const ring = new Mesh(new RingGeometry(0.03, 0.045, 24), ringMat);
    ring.lookAt(pos.clone().multiplyScalar(2));

    pinGroup.add(beacon, ring);
    pinGroup.userData = { index: i, pin };
    earth.add(pinGroup);
    pinMeshes.push(pinGroup);
  });

  // ── Arcos de luz: la Web sale del CERN y llega a cada hito ──
  const ARC_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const ARC_FS = `uniform float uTime, uDraw, uOff; uniform vec3 uCol, uHot; varying vec2 vUv;
    void main(){
      if (vUv.x > uDraw) discard;
      float d = fract(uTime * .16 + uOff) * 1.3 - vUv.x;
      float pulse = (d > 0. && d < .22) ? pow(1. - d / .22, 2.5) : 0.;
      float tip = smoothstep(uDraw - .04, uDraw, vUv.x) * step(uDraw, .999);
      vec3 c = mix(uCol, uHot, max(pulse, tip));
      gl_FragColor = vec4(c, .55 + .45 * max(pulse, tip));
    }`;
  const arcs = [];
  const origin = latLonToVector3(WEB_PINS[0].lat, WEB_PINS[0].lon, 1).normalize();
  WEB_PINS.slice(1).forEach((pin, i) => {
    const b = latLonToVector3(pin.lat, pin.lon, 1).normalize();
    const ang = origin.angleTo(b);
    if (ang < 0.02) return;
    const pts = [];
    for (let k = 0; k <= 48; k++) {
      const t = k / 48;
      const v = origin.clone().multiplyScalar(Math.sin((1 - t) * ang)).add(b.clone().multiplyScalar(Math.sin(t * ang))).divideScalar(Math.sin(ang));
      pts.push(v.multiplyScalar(1.01 + Math.sin(Math.PI * t) * (0.03 + ang * 0.1)));
    }
    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: ARC_VS, fragmentShader: ARC_FS,
      uniforms: { uTime: { value: 0 }, uDraw: { value: 1 }, uOff: { value: i * 0.173 }, uCol: { value: new Color('#FFF4D2') }, uHot: { value: new Color('#FFC21A') } },
    });
    const arc = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 96, 0.0042, 6, false), mat);
    earth.add(arc);
    arcs.push(mat);
  });
  // anillos de los pines: cada uno con su material para latir a destiempo
  pinMeshes.forEach((pg) => { const ring = pg.children[1]; ring.material = ringMat.clone(); });

  // Elementos DOM para pines y tarjeta
  const pinsContainer = document.getElementById('globePins');
  const pinCard = document.getElementById('pinCard');
  const pinCardYr = document.getElementById('pinCardYr');
  const pinCardTitle = document.getElementById('pinCardTitle');
  const pinCardDesc = document.getElementById('pinCardDesc');
  const pinCardLink = document.getElementById('pinCardLink');
  const closePinCard = document.getElementById('closePinCard');

  let activePinIndex = -1;
  let rotTarget = null;
  const domPinButtons = [];

  if (pinsContainer) {
    pinsContainer.innerHTML = '';
    WEB_PINS.forEach((pin, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'globe-pin-btn';
      btn.dataset.pin = String(i);
      btn.setAttribute('aria-label', `${pin.year}: ${pin.title}`);
      btn.innerHTML = `<span class="pin-dot"></span><span class="pin-year">${pin.year}</span>`;
      btn.addEventListener('mouseenter', () => showPin(i));
      btn.addEventListener('click', (e) => { e.stopPropagation(); showPin(i); });
      pinsContainer.appendChild(btn);
      domPinButtons.push(btn);
    });
  }

  function showPin(index, rotateToFront = true) {
    if (index < 0 || index >= WEB_PINS.length) return;
    activePinIndex = index;
    const pin = WEB_PINS[index];
    if (rotateToFront) {
      // Rotar la Tierra para que el pin seleccionado mire al frente
      const lonRad = (pin.lon * Math.PI) / 180;
      const base = -lonRad - 0.25;
      rotTarget = base + Math.round((globe.rotation.y - base) / (Math.PI * 2)) * Math.PI * 2;
    }
    if (pinCard && pinCardYr && pinCardTitle && pinCardDesc && pinCardLink) {
      pinCardYr.textContent = pin.year;
      pinCardTitle.textContent = pin.title;
      pinCardDesc.textContent = pin.desc;
      pinCardLink.href = pin.url;
      pinCard.classList.add('on');
      pinCard.setAttribute('aria-hidden', 'false');
    }
    updatePins();
    render();
  }

  function closePin() {
    activePinIndex = -1;
    if (pinCard) {
      pinCard.classList.remove('on');
      pinCard.setAttribute('aria-hidden', 'true');
    }
    render();
  }

  if (closePinCard) {
    closePinCard.addEventListener('click', (e) => {
      e.stopPropagation();
      closePin();
    });
  }

  function updatePins() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;

    const earthCenter = new Vector3();
    earth.getWorldPosition(earthCenter);
    const toCam = new Vector3();

    const candidates = [];

    pinMeshes.forEach((mesh, i) => {
      const wp = new Vector3();
      mesh.getWorldPosition(wp);
      const normal = wp.clone().sub(earthCenter).normalize();
      toCam.copy(camera.position).sub(wp).normalize();
      const dot = normal.dot(toCam);
      // Solo visible si está del lado frontal de la Tierra
      const isFront = dot > 0.12;
      mesh.visible = isFront;

      const btn = domPinButtons[i];
      if (!btn) return;

      if (!isFront) {
        btn.style.display = 'none';
        // 2026-11-09: mientras gira hacia el pin elegido, no cerrar su tarjeta
        if (i === activePinIndex && pinCard && rotTarget === null) {
          closePin();
        }
        return;
      }

      const sp = wp.clone().project(camera);
      const px = (sp.x * 0.5 + 0.5) * r.width + r.left;
      const py = (-(sp.y * 0.5) + 0.5) * r.height + r.top;

      candidates.push({
        index: i,
        mesh,
        btn,
        dot,
        px,
        py,
        isActive: i === activePinIndex
      });
    });

    // Ordenar: pin activo primero, luego por dot descendente (los más frontales y cercanos)
    candidates.sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;
      return b.dot - a.dot;
    });

    // Detección de colisiones en pantalla: si dos etiquetas se tocan, ocultar la de atrás
    const halfW = 28;
    const halfH = 12;
    const placedBoxes = [];

    candidates.forEach((cand) => {
      const box = {
        left: cand.px - halfW,
        right: cand.px + halfW,
        top: cand.py - halfH,
        bottom: cand.py + halfH
      };

      let collides = false;
      if (!cand.isActive) {
        for (const p of placedBoxes) {
          const overlap = !(box.right <= p.left || box.left >= p.right || box.bottom <= p.top || box.top >= p.bottom);
          if (overlap) {
            collides = true;
            break;
          }
        }
      }

      if (collides) {
        cand.btn.style.display = 'none';
      } else {
        cand.btn.style.display = 'flex';
        // 2026-11-09: que la etiqueta no se corte en el borde de la pantalla
        cand.btn.style.left = `${Math.min(window.innerWidth - 34, Math.max(34, cand.px))}px`;
        cand.btn.style.top = `${cand.py}px`;
        cand.btn.classList.toggle('active', cand.isActive);
        placedBoxes.push(box);

        // Si es el pin activo, actualizar posición de la tarjeta
        if (cand.isActive && pinCard) {
          const cardW = 280;
          const cardH = 150;
          let cx = cand.px + 14;
          let cy = cand.py - cardH / 2;
          if (cx + cardW > window.innerWidth - 16) cx = cand.px - cardW - 14;
          if (cx < 16) cx = 16;
          if (cy + cardH > window.innerHeight - 16) cy = window.innerHeight - cardH - 16;
          if (cy < 60) cy = 60;
          pinCard.style.left = `${cx}px`;
          pinCard.style.top = `${cy}px`;
        }
      }
    });
  }

  // ── Interacción: arrastrar el globo con mouse o dedo con inercia ──
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let gestureDetermined = false;
  let isHorizontalGesture = false;
  let velocityX = 0;
  let velocityY = 0;
  let lastTime = 0;

  const nearGlobe = (e) => {
    const r = canvas.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - cur.cx, e.clientY - r.top - cur.cy) < cur.r * 1.35;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!nearGlobe(e)) return;
    rotTarget = null;
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    gestureDetermined = false;
    isHorizontalGesture = false;
    velocityX = 0;
    velocityY = 0;
    lastTime = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    if (e.pointerType === 'touch' && !gestureDetermined) {
      const diffX = Math.abs(e.clientX - touchStartX);
      const diffY = Math.abs(e.clientY - touchStartY);
      if (diffX > 6 || diffY > 6) {
        gestureDetermined = true;
        isHorizontalGesture = diffX > diffY;
        if (!isHorizontalGesture) {
          isDragging = false;
          try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
          return;
        }
      } else {
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(now - lastTime, 1);
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    lastTime = now;

    globe.rotation.y += dx * 0.0055;
    globe.rotation.x = Math.max(-0.6, Math.min(0.8, globe.rotation.x + dy * 0.003));
    tapeTex.offset.x -= dx * 0.0018;

    velocityX = dx / dt;
    velocityY = dy / dt;
    updatePins();
    render();
  });

  const stopDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    try { if (e?.pointerId) canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  };

  window.addEventListener('pointerup', stopDrag);
  let tiltX = 0, tiltY = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduced) return;
    tiltX = (e.clientY / window.innerHeight - 0.5) * 0.22;
    tiltY = (e.clientX / window.innerWidth - 0.5) * 0.3;
    if (!isDragging) canvas.style.cursor = nearGlobe(e) ? 'grab' : '';
  });
  window.addEventListener('pointercancel', stopDrag);

  let progress = 0;
  let running = false;

  // 2026-11-09: getBoundingClientRect() medía el lienzo achicado por la animación de entrada
  // (scale .38) y el búfer quedaba a 205 px estirado a 520 px: globo pixelado. clientWidth no
  // incluye transformaciones. El lienzo cubre toda la escena y la cámara corre el centro al hueco.
  const MAX_PIX = small ? 2.4e6 : 4.6e6;
  let cur = { cx: 0, cy: 0, r: 100 };
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const pr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIX / (w * h)));
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    cur = slot ? slot(w, h) : { cx: w / 2, cy: h / 2, r: Math.min(w, h) / 2 / 1.25 };
    camera.aspect = w / h;
    // distancia para que la Tierra (radio 1) mida cur.r píxeles de radio
    const k = (2 * cur.r * Math.tan((camera.fov / 2) * Math.PI / 180)) / h;
    camera.position.set(0, 0, 1 / Math.sin(Math.atan(k)));
    camera.setViewOffset(w, h, w / 2 - cur.cx, h / 2 - cur.cy, w, h);
    camera.updateProjectionMatrix();
    updatePins();
  }
  new ResizeObserver(() => { size(); render(); }).observe(canvas);

  function render() { renderer.render(scene, camera); }

  const t0 = performance.now();
  function frame() {
    const t = (performance.now() - t0) / 1000;
    arcs.forEach((m) => { m.uniforms.uTime.value = reduced ? 0 : t; });
    pinMeshes.forEach((pg, i) => {
      const ph = reduced ? 0.5 : (t * 0.6 + i * 0.37) % 1;
      const ring = pg.children[1];
      ring.scale.setScalar(1 + ph * 2.2);
      ring.material.opacity = 0.8 * (1 - ph);
    });
    world.rotation.x += (tiltX - world.rotation.x) * 0.05;
    world.rotation.y += (tiltY - world.rotation.y) * 0.05;
    if (rotTarget !== null && !isDragging) {
      globe.rotation.y += (rotTarget - globe.rotation.y) * 0.1;
      if (Math.abs(rotTarget - globe.rotation.y) < 0.002) rotTarget = null;
    } else if (!isDragging) {
      if (!reduced) {
        if (Math.abs(velocityX) > 0.00005) {
          globe.rotation.y += velocityX * 0.06;
          globe.rotation.x = Math.max(-0.6, Math.min(0.8, globe.rotation.x + velocityY * 0.03));
          tapeTex.offset.x -= velocityX * 0.02;
          velocityX *= 0.92;
          velocityY *= 0.92;
        } else {
          globe.rotation.y += 0.0012;
          tapeTex.offset.x -= 0.0006;
        }
      }
    }
    updatePins();
    render();
  }

  size();
  window.addEventListener('resize', () => { size(); render(); });

  let entrySpin = 0;
  return {
    // el scroll también hace girar el globo
    setProgress(p) {
      const d = p - progress;
      progress = p;
      globe.rotation.y += d * 2.4;
      tapeTex.offset.x -= d * 0.8;
      updatePins();
    },
    setEntrySpin(spin) {
      const delta = spin - entrySpin;
      entrySpin = spin;
      globe.rotation.y += delta;
      updatePins();
      render();
    },
    start() {
      if (running) return;
      running = true;
      size();
      renderer.setAnimationLoop(frame);
    },
    stop() {
      running = false;
      renderer.setAnimationLoop(null);
    },
    renderOnce() {
      size();
      updatePins();
      render();
    },
    getRotationY() {
      return globe.rotation.y;
    },
    rotateBy(delta) {
      globe.rotation.y += delta;
      updatePins();
      render();
    },
    showPin,
    closePin,
    updatePins,
    // entrada de 2026: k 0→1 (puede pasarse de 1 con back.out) escala el mundo y dibuja los arcos
    setEntry(k) {
      world.scale.setScalar(Math.max(0.001, 0.25 + 0.75 * k));
      arcs.forEach((m, i) => { m.uniforms.uDraw.value = Math.min(1, Math.max(0, (k - 0.55) * 3.2 - i * 0.09)); });
      updatePins();
      render();
    },
    relayout() { size(); render(); },
    // círculo de la Tierra en coordenadas de pantalla (para pruebas y para la maqueta)
    getScreenCircle() {
      const r = canvas.getBoundingClientRect();
      return { cx: r.left + cur.cx, cy: r.top + cur.cy, r: cur.r };
    },
  };
}
