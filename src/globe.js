import {
  WebGLRenderer, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace, Mesh, SphereGeometry,
  MeshPhongMaterial, ShaderMaterial, BackSide, AdditiveBlending, Group, CanvasTexture, RepeatWrapping,
  CylinderGeometry, MeshStandardMaterial, DoubleSide, AmbientLight, DirectionalLight, Color,
  Vector3, RingGeometry, MeshBasicMaterial, Raycaster, Vector2,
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
export function createGlobe(canvas, { small = false, reduced = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const BASE_DIST = 6.2;
  camera.position.set(0, 0, BASE_DIST);

  const map = new TextureLoader().load(`/textures/earth-bluemarble-${small ? '2k' : '4k'}.jpg`, () => render());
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
  scene.add(globe, atmo);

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
  scene.add(tape);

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

  // Elementos DOM para pines y tarjeta
  const pinsContainer = document.getElementById('globePins');
  const pinCard = document.getElementById('pinCard');
  const pinCardYr = document.getElementById('pinCardYr');
  const pinCardTitle = document.getElementById('pinCardTitle');
  const pinCardDesc = document.getElementById('pinCardDesc');
  const pinCardLink = document.getElementById('pinCardLink');
  const closePinCard = document.getElementById('closePinCard');

  let activePinIndex = -1;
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
      globe.rotation.y = -lonRad - 0.25;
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
        if (i === activePinIndex && pinCard) {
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
        cand.btn.style.left = `${cand.px}px`;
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

  canvas.addEventListener('pointerdown', (e) => {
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
  window.addEventListener('pointercancel', stopDrag);

  let progress = 0;
  let running = false;
  function size() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    const aspect = r.width / r.height;
    camera.aspect = aspect;
    const dist = aspect < 1 ? BASE_DIST / Math.max(aspect, 0.45) : BASE_DIST;
    camera.position.set(0, 0, Math.min(dist, 13));
    camera.updateProjectionMatrix();
    updatePins();
  }

  function render() { renderer.render(scene, camera); }

  function frame() {
    if (!isDragging) {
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
  };
}
