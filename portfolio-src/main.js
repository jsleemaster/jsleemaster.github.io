import { items, rows } from './items.js';
import { createShelf } from './shelf.js';
import spots from './capture/spots.json';
const $ = s => document.querySelector(s), root = document.documentElement;
const now = $('#now'), flood = $('#flood'), still = matchMedia('(prefers-reduced-motion: reduce)');
const idle = now.textContent; let machine = null, busy = false;

// 소리: 파일 없이 만든다. 켠 사람에게만 들린다
let ac = null, loud = false;
$('#snd').onclick = e => { loud = !loud; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); e.currentTarget.setAttribute('aria-pressed', loud); e.currentTarget.textContent = loud ? '소리 끄기' : '소리 켜기'; if (loud) sound('key'); };
function sound(k) {
  if (!loud) return; const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  const osc = (type, a, b, d, v, at = 0) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t + at); o.frequency.exponentialRampToValueAtTime(b, t + at + d); q.gain.setValueAtTime(v, t + at); q.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(q).connect(g); o.start(t + at); o.stop(t + at + d); };
  if (k === 'key') osc('square', 880, 860, .07, .06);
  if (k === 'motor') for (let i = 0; i < 9; i++) osc('sawtooth', 92, 70, .07, .07, i * .068);
  if (k === 'print') osc('square', 210, 180, .05, .035);
  if (k === 'thud') { osc('sine', 150, 42, .24, .7); osc('triangle', 420, 90, .09, .25); }
  if (k === 'flap') { osc('triangle', 260, 130, .1, .2); osc('triangle', 200, 110, .12, .14, .16); }
}

// 뽑은 상품은 영수증에 찍힌다
const got = [];
function receipt(it) { $('#got').classList.add('some'); if (!got.includes(it)) got.push(it); $('.more').textContent = '하나 더 뽑기'; $('#got').replaceChildren(...got.map(i => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = i.label; a.style.setProperty('--k', i.bg); b.textContent = rows.find(r => r.row === i.row).name; d.append(a, b); return d; })); }

const canvas = $('#machine'), stage = $('.stage'), poster = $('.poster'), fly = $('#fly'), any = $('#any'), byId = id => items.find(i => i.id === id) || null;
let chosen = null, stop = false;
// 접힌 프로젝트는 뽑거나 목록에서 고르면 펼친 채로 보여 준다
const unfold = id => { const d = document.querySelector(`#${CSS.escape(id)}:is(.fold,.tile) details`); if (d) d.open = true; };
addEventListener('click', e => { const h = e.target.closest('a[href^="#"]')?.getAttribute('href').slice(1); if (!h) return; unfold(h); if (!SPOTS.includes('#' + h) && !busy) { const y = () => document.getElementById(h)?.scrollIntoView({ block: 'start' }); let moved = false; for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { moved = true; }, { once: true, passive: true }); ready().then(() => { if (!moved) y(); }); } }); if (location.hash.length > 1) unfold(decodeURIComponent(location.hash.slice(1)));
function land(it) { const e = document.getElementById(it.id); unfold(it.id); try { history.pushState(null, '', '#' + it.id); } catch {} e.scrollIntoView({ behavior: 'instant', block: 'start' }); e.querySelector('h2').focus({ preventScroll: true }); tint(); }
const reset = () => { chosen = null; any.textContent = '랜덤으로 뽑기'; now.textContent = idle; machine?.show(null); machine?.tilt(null); };
// 뽑는 도중에 다른 곳으로 가면 그 이동을 따른다
for (const ev of ['popstate', 'hashchange', 'wheel', 'touchmove']) addEventListener(ev, () => { if (busy) stop = true; }, { passive: true });
$('nav').addEventListener('click', () => { if (busy) stop = true; });
// 연락으로 바로 가면 영수증 출력을 건너뛴다. 출력 중에는 연락 버튼이 화면 밖에 있기 때문이다
// 메뉴로 옮긴 자리는 주소에 남기지 않는다. 링크를 그대로 보내도 첫 화면부터 열린다. 프로젝트 주소(#evpay 등)는 남긴다
const SPOTS = ['#top', '#list', '#career', '#contact'];
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), h = a?.getAttribute('href'); if (!SPOTS.includes(h) || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (location.hash) try { history.pushState(null, '', location.pathname + location.search); } catch {} if (h === '#contact') { feed?.cancel(); feed = null; printed = got.length; } document.querySelector(h).scrollIntoView({ block: 'start' }); tint(); });
if (SPOTS.includes(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} history.scrollRestoration = 'manual'; scrollTo(0, 0); addEventListener('load', () => { scrollTo(0, 0); history.scrollRestoration = 'auto'; }, { once: true }); }

// 3D가 준비되기 전에도 바로 뽑는다. 그때는 정지 그림 위에서 상품 그림이 떨어져 나온다
// 예시 화면이 채워지면 위쪽 섹션이 길어져 멈춘 자리가 밀린다. 그래서 옮겨 가기 전에 먼저 채운다
let demos = null; const ready = () => demos ||= import('./demos.js').catch(() => {}), filled = () => Promise.race([ready(), new Promise(f => setTimeout(f, 2500))]);
async function pick(it) {
  if (busy) return; ready(); busy = true; stop = false; receipt(it); wake();
  if (still.matches || root.classList.contains('nogl')) { await filled(); land(it); busy = false; reset(); return; }
  now.textContent = it.label;
  if (scrollY > stage.offsetTop + 80) scrollTo({ top: 0, behavior: 'instant' });
  // 첫 화면과 똑같은 배경으로 덮고, 그 위에서 자판기만 움직인다
  const hero = $('.hero'), top = scrollY, solid = canvas.classList.contains('on') && !!machine; hero.style.height = hero.offsetHeight + 'px';
  flood.style.cssText = `visibility:visible;top:${-top}px;height:${Math.max(hero.offsetHeight, innerHeight + top)}px;background:${getComputedStyle(hero).background}`; flood.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  root.classList.add('vending');
  await (solid ? machine.vend(it, top, land3) : quick(it, land3));
  async function land3(cx, cy, size) {
    await filled();
    if (stop) return; const X = cx, Y = cy;
    // 4. 배경은 그대로 두고, 그 뒤에서 섹션을 제자리에 놓는다
    fly.style.cssText = `visibility:visible;width:${size}px;height:${size}px;left:${X - size / 2}px;top:${Y - size / 2}px`; await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); canvas.style.visibility = poster.style.visibility = 'hidden';
    root.classList.remove('vending'); land(it);
    const sec = document.getElementById(it.id), home = sec.querySelector('canvas[data-pack]'), h = home.getBoundingClientRect(), hx = h.left + h.width / 2, hy = h.top + h.height / 2, k = h.width / size, dx = hx - X, dy = hy - Y;
    const parts = [...sec.querySelectorAll('header > div > *, .tile > div > *')], card = sec.querySelector('.demo, .shots'), wait = [];
    const hold = (e, from, o) => { const a = e.animate(from, { fill: 'backwards', ...o }); a.pause(); wait.push(a); };
    parts.forEach((e, i) => hold(e, [{ clipPath: 'inset(0 -20px 100% -20px)', transform: 'translateY(105%)' }, { clipPath: 'inset(0 -20px -20% -20px)', transform: 'none' }], { duration: 460, delay: 120 + i * 60, easing: 'cubic-bezier(.2,.9,.25,1)' }));
    if (card) hold(card, [{ transform: `translateY(${innerHeight}px)` }, { transform: 'none' }], { duration: 620, delay: 200, easing: 'cubic-bezier(.2,.9,.25,1)' });
    // 5. 살짝 떠올랐다가 제자리에 내리꽂힌다
    await fly.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: `translate(${dx * .12}px,${dy * .12 - 34}px) scale(${1 + (k - 1) * .1}) rotate(-5deg)`, offset: .42, easing: 'cubic-bezier(.7,0,1,.7)' }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: 480, fill: 'forwards' }).finished;
    // 6. 부딪힌 자리부터 섹션이 열린다
    fly.style.visibility = 'hidden'; sound('thud'); wait.forEach(a => a.play());
    home.animate([{ transform: 'scale(1.16,.8)' }, { transform: 'scale(.93,1.08)', offset: .35 }, { transform: 'scale(1.03,.98)', offset: .65 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    const far = Math.hypot(Math.max(hx, innerWidth - hx), Math.max(hy, innerHeight - hy)) + 40;
    flood.style.setProperty('--x', hx + 'px'); flood.style.setProperty('--y', hy + top + 'px'); flood.classList.add('open');
    await flood.animate([{ '--r': h.width * .3 + 'px' }, { '--r': far + 'px' }], { duration: 440, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).finished;
  }
  [fly, flood, poster].forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.style.cssText = ''; }); flood.classList.remove('open'); hero.style.height = canvas.style.visibility = '';
  root.classList.remove('vending', 'quick'); busy = false; if (up) canvas.classList.add('on'); reset();
}
// 날아가는 상품은 미리 그려 둔 그림을 쓴다
async function wrap(it) { const pic = new Image(); pic.src = `pack-${it.id}.webp`; await Promise.race([pic.decode().catch(() => {}), new Promise(f => setTimeout(f, 1500))]); fly.width = fly.height = 400; if (pic.naturalWidth) fly.getContext('2d').drawImage(pic, 0, 0, 400, 400); }
async function quick(it, handoff) {
  const img = poster.querySelector('img'), b = img.getBoundingClientRect(), at = k => { const [x0, y0, x1, y1] = spots[wide() ? 'wide' : 'tall'][k]; return { x: b.left + (x0 + x1) / 2 * b.width, y: b.top + (y0 + y1) / 2 * b.height, h: (y1 - y0) * b.height }; };
  await wrap(it);
  // 상자는 그림 높이의 86%를 차지한다
  const S = Math.min(innerHeight * .47, innerWidth * .9), X = innerWidth / 2, Y = innerHeight / 2, a = at(it.id), z = at('floor'), k = a.h / .86 / S, to = (x, y, s, r) => `translate(${x - X}px,${y - Y}px) scale(${s}) rotate(${r}deg)`;
  fly.style.cssText = `visibility:visible;width:${S}px;height:${S}px;left:${X - S / 2}px;top:${Y - S / 2}px`; root.classList.add('quick'); sound('motor'); setTimeout(sound, 560, 'thud'); setTimeout(sound, 760, 'flap');
  poster.animate([{ transform: 'none', easing: 'cubic-bezier(.6,0,1,.6)' }, { transform: `translateY(${innerHeight * 1.1}px)` }], { duration: 480, delay: 760, fill: 'forwards' });
  const run = fly.animate([{ transform: to(a.x, a.y, k, 0) }, { transform: to(a.x, a.y, k * 1.14, 0), offset: .17, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: to(a.x, z.y, k * 1.14, -90), offset: .45, easing: 'ease-out' }, { transform: to(a.x, z.y - a.h * .16, k * 1.14, -84), offset: .52, easing: 'ease-in' }, { transform: to(a.x, z.y, k * 1.14, -90), offset: .6, easing: 'cubic-bezier(.3,0,.15,1)' }, { transform: 'none' }], { duration: 1240 });
  hurry = () => run.finish(); await run.finished.catch(() => {}); hurry = null; await handoff(X, Y, S);
}
let hurry = null; const wide = () => innerWidth > 640 && stage.clientWidth > 300;
function choose(it) { wake(); if (!it) return reset(); chosen = it; machine?.show(it); machine?.tilt(it); now.textContent = it.label; any.textContent = '이 프로젝트 뽑기'; sound('key'); }
function lucky() { const rest = items.filter(i => got.length ? !got.includes(i) : i.star), a = rest.length ? rest : items; pick(a[Math.floor(Math.random() * a.length)]); }
any.onclick = () => chosen ? pick(chosen) : lucky();

// 처음 몇 초 동안 아무것도 하지 않으면 상품이 하나씩 앞으로 나온다
let teaser = 0; const wake = () => { clearInterval(teaser); teaser = -1; };
addEventListener('pointermove', e => { if (teaser > 0 && stage.contains(e.target)) wake(); }); addEventListener('scroll', () => teaser > 0 && (wake(), machine.tilt(null)), { passive: true, once: true });
function tease() { if (still.matches || teaser < 0) return; let i = 0; const order = ['luluat', 'evpay', 'migrate', 'nova'].map(id => items.find(i => i.id === id)); teaser = setInterval(() => { if (busy || chosen) return wake(); if (i === order.length) { wake(); return machine.tilt(null); } machine.tilt(order[i++]); }, 1300); }

// 상단 바와  지금 보이는 섹션 색을 따라간다
const secs = [...document.querySelectorAll('.hero,.list,.case,.tile,.end')], meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); let lastBg = '';
function tint() {
  let s = secs[0]; for (const e of secs) { const b = e.getBoundingClientRect(); if (b.top <= 60 && b.bottom > 60 && b.left < 60) s = e; }
  const c = getComputedStyle(s), bg = c.backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.documentElement).getPropertyValue('--hero').trim() : c.backgroundColor;
  root.style.setProperty('--navbg', s === secs[0] && scrollY < 8 ? 'transparent' : bg); if (bg !== lastBg) { lastBg = bg;  root.style.setProperty('--nav', c.color); meta.content = bg; root.style.background = document.body.style.background = bg; }
  $('.more').hidden = scrollY < innerHeight * .7;
}
addEventListener('scroll', () => requestAnimationFrame(tint), { passive: true }); addEventListener('resize', tint); tint();

// 이미지 크게 보기
const big = $('#big'); addEventListener('click', e => { const z = e.target.closest('.zoom'); if (!z) return; const i = z.querySelector('img'), b = big.querySelector('img'); b.src = i.src; b.alt = i.alt; big.classList.toggle('pan', i.naturalWidth > i.naturalHeight * 1.2); big.showModal(); big.scrollTo(0, 0); });
big.onclick = () => big.close();
document.querySelectorAll('.shots').forEach(s => s.addEventListener('keydown', e => { if (e.target === s && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); s.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * 320, behavior: still.matches ? 'auto' : 'smooth' }); } }));

// 영수증은 출력구가 화면 안에 자리 잡고 스크롤이 멈추면 한 줄씩 나온다. 뽑은 상품이 바뀌면 다시 뽑아 준다
const printer = $('.printer'), paper = $('.receipt'); let printed = -1, feed = null, rest = 0;
const slot = () => printer.getBoundingClientRect().top;
function load() { feed = paper.animate([{ transform: `translateY(${22 - paper.offsetHeight}px)` }, { transform: 'none' }], { duration: 1000, fill: 'both' }); feed.pause(); }
function print() {
  printed = got.length; const H = paper.offsetHeight, base = paper.getBoundingClientRect().top;
  // 줄마다 종이를 밀고 아주 잠깐 멈춘다. 빈 곳은 한 번에 지나간다
  const rows = [...paper.querySelectorAll('h2,h3,dl div,.links,.back')].map(e => H - (e.getBoundingClientRect().top - base)).sort((a, b) => a - b), at = [[0, 22]]; let t = 260; at.push([t, 22]);
  let y = 22; for (const d of [...rows, H]) { if (d - y < 4) continue; t += 34 + (d - y) * .95; at.push([t, d]); if (loud) setTimeout(sound, t, 'print'); t += 46; at.push([t, d]); y = d; }
  const frames = at.map(([ms, d]) => ({ offset: ms, transform: `translateY(${d - H}px)`, easing: 'cubic-bezier(.3,0,.4,1)' }));
  // 다 나오면 칼이 한 번 치고, 종이가 툭 내려앉아 살짝 흔들린다
  for (const [ms, y, r] of [[150, 0, 0], [70, -5, 0], [110, 7, .5], [170, 3, -.3], [190, 5, .12], [240, 0, 0]]) frames.push({ offset: t += ms, transform: `translateY(${y}px) rotate(${r}deg)`, easing: 'ease-out' });
  frames.forEach(f => { f.offset /= t; }); feed?.cancel(); feed = paper.animate(frames, { duration: t, fill: 'backwards' }); feed.onfinish = () => { feed = null; }; if (loud) setTimeout(sound, t - 780, 'key');
}
function watch() {
  if (still.matches || busy || feed?.playState === 'running') return; const y = slot();
  if (printed === got.length) return;
  if (y < -40) { feed?.cancel(); feed = null; printed = got.length; return; } // 출력구를 지나쳐 내려왔으면 다 나온 영수증을 보여 준다
  if (y > innerHeight) { if (!feed) load(); return; }
  if (!feed) load(); clearTimeout(rest); rest = setTimeout(() => { const y = slot(); if (y > -40 && y < innerHeight * .62 && feed?.playState !== 'running') print(); }, 140);
}
addEventListener('scroll', watch, { passive: true }); addEventListener('resize', watch); watch();

// 첫 화면은 정지 그림으로 바로 보여 주고, 3D는 워커에서 준비해 바꿔 끼운다. 그동안에도 화면은 멈추지 않는다
let shelf = null, up = false, ended = null, landing = null; const rest1 = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200);
const area = () => { const c = canvas.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { W: canvas.clientWidth, H: canvas.clientHeight, x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height, dpr: devicePixelRatio, wide: wide() }; };
const giveUp = () => { root.classList.add('nogl'); now.textContent = '아래 목록에서 골라 보세요'; $('#snd').hidden = true; };
// 워커에서 WebGL을 쓸 수 있으면 워커로, 아니면 같은 코드를 여기서 돌린다
async function connect() {
  // 워커가 뜨는 동안 자판기 글꼴을 미리 받아 둔다
  document.fonts.load('700 40px "Pretendard Variable"', 'A').catch(() => {});
  if (canvas.transferControlToOffscreen && window.Worker) try {
    const w = new Worker(STAGE, { type: 'module' });
    if (await new Promise(ok => { w.onmessage = e => ok(e.data.ok); w.onerror = () => ok(false); })) return [w, canvas.transferControlToOffscreen()];
    w.terminate();
  } catch {}
  await document.fonts.load('700 40px "Pretendard Variable"', items.map(i => i.label + i.line).join('') + rows.map(r => r.name).join('') + '처음으로나오는중꺼내는곳카드Product Engineer').catch(() => {});
  const c = new MessageChannel(); (await import(new URL(STAGE, document.baseURI).href)).attach(c.port2, canvas); return [c.port1, null];
}
async function start() {
  const [port, off] = await connect(), post = (t, m = {}) => port.postMessage({ t, ...m }), key = it => ({ id: it?.id });
  const on = {
    on() {
      up = true; if (!busy) canvas.classList.add('on'); if (machine) return;
      machine = { show: it => post('show', key(it)), tilt: it => post('tilt', key(it)), async vend(it, top, handoff) {
        const flat = wrap(it); shelf.rest(it.id); canvas.classList.add('full'); if (top) canvas.animate([{ transform: `translateY(${-top}px)` }, { transform: 'none' }], { duration: 500, easing: 'ease-in-out' });
        landing = async m => { await flat; await handoff(m.x, m.y, m.size); post('landed'); }; post('vend', { id: it.id, vh: innerHeight }); await new Promise(ok => { ended = ok; }); canvas.classList.remove('full');
      } };
      shelf = createShelf(document.querySelectorAll('canvas[data-pack]'), port, still); if (chosen) { machine.show(chosen); machine.tilt(chosen); } for (const f of late.splice(0)) f(); setTimeout(tease, 2200); rest1(ready);
    },
    off() { up = false; canvas.classList.remove('on'); if (busy) { ended?.(); } },
    fail: giveUp, done() { ended?.(); }, painted: m => shelf.painted(m), handoff: m => landing(m), sound: m => sound(m.k), cursor: m => { stage.style.cursor = m.on ? 'pointer' : ''; },
    hover({ id }) { const it = byId(id); if (busy || chosen) return; now.textContent = it ? it.label : idle; if (it) wake(); machine.show(it); },
    touch: m => { const it = byId(m.id); if (it && it === chosen) { sound('key'); pick(it); } else choose(it); }, pick: m => { sound('key'); pick(byId(m.id)); }, any() { sound('key'); lucky(); }, key() { wake(); sound('key'); },
  };
  port.onmessage = e => on[e.data.t]?.(e.data); if (off) port.onerror = () => { if (!machine) giveUp(); };
  // 워커에는 이 문서의 글꼴이 없어서 주소를 넘긴다
  const fonts = off ? [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).filter(r => r instanceof CSSFontFaceRule).map(r => [r.style.getPropertyValue('src'), r.style.getPropertyValue('unicode-range')]).slice(0, 2) : null;
  port.postMessage({ t: 'init', canvas: off, area: area(), fonts }, off ? [off] : []);
  const size = () => { if (!busy) post('size', { area: area() }); }; const ro = new ResizeObserver(size); ro.observe(canvas); ro.observe(stage);
  new IntersectionObserver(e => post('see', { on: e.at(-1).isIntersecting || busy })).observe(stage);
  const send = (t, e, m = {}) => { const c = canvas.getBoundingClientRect(); post(t, { x: e.clientX - c.left, y: e.clientY - c.top, ...m }); };
  stage.addEventListener('pointermove', e => { if (machine && e.pointerType !== 'touch') send('move', e, { still: still.matches }); });
  stage.addEventListener('pointerdown', e => machine && send('down', e)); stage.addEventListener('pointerleave', () => post('leave')); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => post('up'));
  tap = e => send('click', e, { touch: e.pointerType === 'touch' });
  canvas.addEventListener('click', () => post('skip'));
}
let tap = null; const late = [];
stage.addEventListener('click', e => {
  if (busy) return; if (machine && up) return tap(e);
  // 3D가 아직이면 정지 그림에서 누른 상품을 찾는다. 회사 목록처럼 화면이 바뀌어야 하는 것은 준비되는 대로 이어서 한다
  const b = poster.querySelector('img').getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, near = Object.entries(spots[wide() ? 'wide' : 'tall']).find(([k, [x0, y0, x1, y1]]) => k !== 'floor' && x > x0 - .01 && x < x1 + .01 && y > y0 - .01 && y < y1 + .01);
  if (!near) { late.length = 0; late.push(() => tap(e)); return; } if (near[0] === 'any') { sound('key'); return lucky(); }
  const it = byId(near[0]); if (e.pointerType !== 'touch' || it === chosen) { sound('key'); pick(it); } else choose(it);
});
addEventListener('click', () => { if (busy) hurry?.(); }, true);
const go = () => start().catch(e => { console.error(e); giveUp(); });
if (document.readyState === 'complete') rest1(go); else addEventListener('load', () => rest1(go), { once: true });

// 상품 그림과 데모는 가까워지면 불러온다
const near = (sel, fn, m) => { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }), { rootMargin: m }); document.querySelectorAll(sel).forEach(e => o.observe(e)); };
near('canvas[data-pack]', e => e.style.setProperty('--p', `url(pack-${e.dataset.pack}.webp)`), '900px');
near('.demo,[data-flip]', ready, '1200px');
