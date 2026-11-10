// Salto en el tiempo (10-nov): al cruzar de una era a otra, una onda WebGL de anillos y rayos
// con separación de color cruza la pantalla. Depende del tiempo de la línea de tiempo, no del reloj:
// si el scroll se detiene a mitad del salto, la onda queda congelada ahí.
import gsap from 'gsap';

const FRAG = `precision mediump float;
uniform vec2 r; uniform float t, k, ph;
float ring(vec2 uv, float off) {
  float d = length(uv), a = atan(uv.y, uv.x);
  float rings = exp(-abs(sin(d * 22.0 - ph * 14.0 + off)) * 11.0);
  float rays = pow(abs(sin(a * 14.0 + ph * 3.0)), 60.0) * smoothstep(0.1, 0.9, d);
  return (rings * 0.7 + rays * 0.35) * smoothstep(1.2, 0.15, d);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * r) / r.y;
  // separación de color leve: solo un filo de color en los bordes de cada anillo
  vec3 c = vec3(ring(uv, 0.0), ring(uv * 1.003, 0.08), ring(uv * 1.006, 0.16));
  c *= vec3(1.0, 0.86, 0.45);
  gl_FragColor = vec4(c * k, 1.0);
}`;

export function setupWarp(tl, eras) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'warp';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { cv.remove(); return; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 't', 'k', 'ph'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  // media resolución: es un destello difuso, no necesita nitidez y así cuesta poco
  const size = () => { cv.width = Math.round(innerWidth * 0.5); cv.height = Math.round(innerHeight * 0.5); gl.viewport(0, 0, cv.width, cv.height); };
  size(); addEventListener('resize', size);
  // centro de cada salto: un poco antes de que aparezca la era nueva
  const marks = eras.slice(1).map((y) => tl.labels[`show${y}`]).filter((x) => x != null);
  window.__warpAt = marks.map((m) => (m - 0.4) / tl.duration()); // para las pruebas
  const W = 2.6; // media duración del salto, en unidades de la línea de tiempo
  gsap.ticker.add(() => {
    const now = tl.time();
    let k = 0, ph = 0;
    for (const m of marks) {
      const x = (now - (m - 0.4)) / W;
      if (Math.abs(x) < 1) { const b = Math.cos(x * Math.PI / 2) ** 2; if (b > k) { k = b; ph = x; } }
    }
    if (k < 0.01) { cv.style.visibility = 'hidden'; return; }
    cv.style.visibility = 'visible';
    gl.uniform2f(U.r, cv.width, cv.height);
    gl.uniform1f(U.t, performance.now() / 1000);
    gl.uniform1f(U.k, k * 0.5);
    gl.uniform1f(U.ph, ph);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  });
}
