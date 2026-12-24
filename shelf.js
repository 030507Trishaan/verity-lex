// The shelf: press a volume and it comes forward. Rendered stills, no libraries.
{
const K = 8, box = document.getElementById('case'), shelf = document.getElementById('shelf');
const area = document.getElementById('practice'), items = [...document.querySelectorAll('#vols li')];
const names = items.map(li => li.querySelector('h3').textContent);
// where each spine sits in the picture (fractions of its width); X and WID place each cut-out, in picture pixels
const B = [[.1271,.2124],[.2186,.3067],[.3114,.4023],[.4054,.4993],[.5007,.5976],[.5973,.6973],[.6953,.7984],[.7946,.9010]];
const H = 1000 / 880, UP = -7;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const net = navigator.connection || {}, lite = net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
const wait = ms => new Promise(r => setTimeout(r, ms));
const X = [93, 258, 425, 594, 766, 940, 1116, 1295], WID = [451, 453, 455, 457, 459, 461, 464, 466];

const pics = B.map((_, i) => {
  const a = X[i] / 1800, z = a + WID[i] / 1800, set = [];
  for (let f = lite || calm ? K : 1; f <= K; f++) {
    const im = new Image(); im.alt = ''; im.className = 'pull'; im.style.left = a * 100 + '%'; im.style.width = (z - a) * 100 + '%'; im.style.top = UP + '%';
    set.push(im); box.append(im);
  }
  return { set, ok: null };
});
const load = i => pics[i].ok || (pics[i].ok = Promise.all(pics[i].set.map((im, k) => new Promise(r => {
  im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => r(true)); im.onerror = () => r(false);
  im.src = 'img/b' + i + '-' + (K - pics[i].set.length + k + 1) + '.webp';
}))).then(a => a.every(Boolean)));
const show = (i, k) => pics[i].set.forEach((im, j) => im.classList.toggle('on', j === k));

const keys = B.map(([l, r], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', names[i]); b.textContent = names[i];
  Object.assign(b.style, { left: l * 100 + '%', width: (r - l) * 100 + '%', top: 14.5 * H + UP + '%', height: 78 * H + '%', zIndex: 2 });
  b.onclick = () => { if (!slid) pick(i); }; box.append(b); return b;
});

let cur = 0, out = -1, busy = false;
function pick(i, quiet) {
  cur = i; items.forEach((li, k) => li.classList.toggle('on', k === i)); keys.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  if (!quiet) centre(i); run();
}
function centre(i) {
  const over = shelf.scrollWidth - shelf.clientWidth; if (over < 4) return;
  const x = (B[i][0] + B[i][1]) / 2 * box.clientWidth - shelf.clientWidth / 2;
  shelf.scrollTo({ left: Math.max(0, Math.min(over, x)), behavior: calm ? 'auto' : 'smooth' });
}
async function run() {
  if (busy) return; busy = true;
  while (out !== cur) {
    if (out >= 0) { for (let k = pics[out].set.length - 2; k >= 0; k -= 2) { show(out, k); await wait(34); } show(out, -1); out = -1; }
    const i = cur; if (!await load(i)) { out = i; break; }
    if (i !== cur) continue;
    for (let k = 0; k < pics[i].set.length; k++) { show(i, k); await wait(k < 5 ? 42 : 64); }
    out = i;
  }
  busy = false; for (const j of [cur + 1, cur - 1]) if (pics[j]) load(j);
}

// a mouse can pull the shelf sideways when it is wider than the screen; a finger scrolls it natively
let slid = false, d = null;
shelf.addEventListener('pointerdown', e => { slid = false; if (e.pointerType === 'mouse') d = { x: e.clientX, s: shelf.scrollLeft }; });
addEventListener('pointermove', e => { if (d) { const m = e.clientX - d.x; if (Math.abs(m) > 5) slid = true; shelf.scrollLeft = d.s - m; } });
addEventListener('pointerup', () => { d = null; });

area.classList.add('js');
document.getElementById('prev').onclick = () => pick((cur + 7) % 8);
document.getElementById('next').onclick = () => pick((cur + 1) % 8);
pick(0, true); shelf.scrollLeft = X[0] / 1800 * box.clientWidth - 8;
}
