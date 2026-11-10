import {
  WebGLRenderer, Scene, PerspectiveCamera, TextureLoader, SRGBColorSpace, Mesh, SphereGeometry,
  MeshPhongMaterial, ShaderMaterial, BackSide, AdditiveBlending, Group, CanvasTexture, RepeatWrapping,
  CylinderGeometry, MeshStandardMaterial, DoubleSide, AmbientLight, DirectionalLight, Color,
} from 'three';

// Globo de 2026: textura NASA Blue Marble (dominio público) + atmósfera + cinta de obra.
export function createGlobe(canvas, { small = false, reduced = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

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
  // la fuente variable puede llegar después: repintar cuando esté lista
  document.fonts?.ready.then(() => { paintTape(); tapeTex.needsUpdate = true; render(); });
  const tape = new Mesh(new CylinderGeometry(1.15, 1.15, 0.15, 200, 1, true), new MeshStandardMaterial({ map: tapeTex, side: DoubleSide, roughness: 0.55 }));
  tape.rotation.set(0.42, 0, -0.32);
  scene.add(tape);

  scene.add(new AmbientLight('#fff1d0', 0.8));
  const sun = new DirectionalLight('#fff4dc', 3.4); sun.position.set(-4, 2.5, 3.5); scene.add(sun);
  const fill = new DirectionalLight('#ffb14a', 0.6); fill.position.set(4, -1, 2); scene.add(fill);

  let progress = 0;
  let running = false;
  function size() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }
  function render() { renderer.render(scene, camera); }
  function frame() {
    if (!reduced) { globe.rotation.y += 0.0012; tapeTex.offset.x -= 0.0006; }
    render();
  }
  size();
  window.addEventListener('resize', () => { size(); render(); });

  let entrySpin = 0;
  return {
    // el scroll también hace girar el globo
    setProgress(p) { const d = p - progress; progress = p; globe.rotation.y += d * 2.4; tapeTex.offset.x -= d * 0.8; },
    setEntrySpin(spin) {
      const delta = spin - entrySpin;
      entrySpin = spin;
      globe.rotation.y += delta;
      render();
    },
    start() { if (running) return; running = true; size(); renderer.setAnimationLoop(frame); },
    stop() { running = false; renderer.setAnimationLoop(null); },
    renderOnce() { size(); render(); },
  };
}
