// Turns a set of rendered stills into something you can look around. No libraries.
// The page always has a plain <img> underneath, so nothing here is needed to read the site.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const net = navigator.connection || {};
const lite = net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function loadSet(base, n, each) {
  const set = new Array(n).fill(null); let k = 0;
  // middle frame first, then outwards, four at a time
  const mid = n >> 1, order = [...Array(n).keys()].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  const next = () => {
    const i = order[k++]; if (i === undefined) return;
    const im = new Image(); im.decoding = 'async';
    const done = ok => { if (ok) set[i] = im; each(set.filter(Boolean).length); next(); };
    im.onload = () => (im.decode ? im.decode().then(() => done(true), () => done(true)) : done(true));
    im.onerror = () => done(false);
    im.src = base + String(i).padStart(2, '0') + '.webp';
  };
  for (let j = 0; j < 4; j++) next();
  return set;
}

function start(el) {
  if (lite) return;
  const small = matchMedia('(max-width: 760px)').matches ? 's' : 'l';
  const n = +el.dataset.n, base = 'img/' + el.dataset.set + '-' + small + '-';
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'); if (!g) return;
  const mid = (n - 1) / 2; let pos = mid, want = mid, raf = 0, ready = false, touched = false, drag = null, swing = null, sw = null;

  const paint = (set, p) => {
    const a = clamp(Math.floor(p), 0, set.length - 1), b = Math.min(a + 1, set.length - 1), f = p - a;
    const A = set[a] || set[b]; if (!A) return;
    if (cv.width !== A.naturalWidth) { cv.width = A.naturalWidth; cv.height = A.naturalHeight; }
    g.globalAlpha = 1; g.drawImage(A, 0, 0);
    if (f > .02 && set[b]) { g.globalAlpha = f; g.drawImage(set[b], 0, 0); g.globalAlpha = 1; }
  };
  const tick = () => {
    raf = 0; if (swing) return;
    const d = want - pos;
    if (Math.abs(d) < .03) { pos = want; paint(frames, pos); return; }
    pos += calm ? d : d * .14; paint(frames, pos); ask();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const to = v => { want = clamp(v, 0, n - 1); el.setAttribute('aria-valuenow', Math.round(want / (n - 1) * 100)); if (ready) ask(); };

  const frames = loadSet(base, n, c => {
    if (c < n || ready) return;
    ready = true; paint(frames, pos); cv.classList.add('on'); el.classList.add('live');
    if (!calm && !touched) intro();
    if (el.dataset.swing && !calm) sw = loadSet('img/' + el.dataset.swing + '-' + small + '-', +el.dataset.swingN, () => {});
  });

  // one slow look to the side and back, once
  function intro() {
    const t0 = performance.now(), T = 3400, step = t => {
      if (touched) return; const u = clamp((t - t0) / T, 0, 1);
      want = pos = mid - mid * .72 * Math.sin(Math.PI * 2 * u) * (1 - u * .35); if (u === 1) want = pos = mid;
      paint(frames, pos); if (u < 1) requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  }
  // the scales dip and come level again
  function play() {
    if (!sw || swing || sw.some(x => !x)) return;
    const t0 = performance.now(), T = 3600; swing = true; pos = want = mid;
    const step = t => { const u = clamp((t - t0) / T, 0, 1); paint(sw, u * (sw.length - 1)); if (u < 1) requestAnimationFrame(step); else { swing = null; paint(frames, pos); } };
    requestAnimationFrame(step);
  }

  el.addEventListener('pointerdown', e => { touched = true; drag = { x: e.clientX, w: want, moved: 0 }; });
  el.addEventListener('pointermove', e => {
    // a mouse turns the view just by moving over it; a finger slides it
    if (drag) drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    if (e.pointerType === 'mouse') { const r = el.getBoundingClientRect(); touched = true; to((e.clientX - r.left) / r.width * (n - 1)); return; }
    if (!drag) return; const dx = e.clientX - drag.x;
    to(drag.w - dx / el.clientWidth * (n - 1) * 1.25);
  });
  const end = e => { if (drag && drag.moved < 6 && e.type === 'pointerup') play(); drag = null; };
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { drag = null; to(mid); } });
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => {
    const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (k) { e.preventDefault(); touched = true; to(want + k * 2); }
    if (e.key === 'Enter' || e.key === ' ') { if (el.dataset.swing) { e.preventDefault(); play(); } }
  });
}
for (const el of document.querySelectorAll('.turn')) start(el);
}
