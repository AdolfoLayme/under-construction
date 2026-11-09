// Texto que se reescribe: cada letra pasa de la versión vieja a la nueva según p (0 → 1),
// con unas pocas letras "en obra" justo en el frente del cambio.
const GLYPHS = '<>/=#{};:_-[]01';

export function morphText(from, to, p) {
  const n = Math.max(from.length, to.length);
  const done = Math.floor(p * n);
  let out = '';
  for (let i = 0; i < n; i++) {
    if (i < done) out += to[i] ?? '';
    else if (i < done + 3 && p > 0 && p < 1) out += GLYPHS[(i * 7 + done) % GLYPHS.length];
    else out += from[i] ?? '';
  }
  return out.trimEnd();
}
