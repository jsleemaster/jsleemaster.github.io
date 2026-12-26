import { items, rows } from './items.js';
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

const canvas = $('#machine'), fly = $('#fly'), any = $('#any');
let shelf = null, chosen = null, stop = false;
// 접힌 프로젝트는 뽑거나 목록에서 고르면 펼친 채로 보여 준다
const unfold = id => { const d = document.querySelector(`#${CSS.escape(id)}:is(.fold,.tile) details`); if (d) d.open = true; };
addEventListener('click', e => { const h = e.target.closest('a[href^="#"]')?.getAttribute('href').slice(1); if (h) unfold(h); }); if (location.hash.length > 1) unfold(decodeURIComponent(location.hash.slice(1)));
function land(it) { const e = document.getElementById(it.id); unfold(it.id); try { history.pushState(null, '', '#' + it.id); } catch {} e.scrollIntoView({ behavior: 'instant', block: 'start' }); e.querySelector('h2').focus({ preventScroll: true }); tint(); }
const reset = () => { chosen = null; any.textContent = '랜덤으로 뽑기'; now.textContent = idle; machine?.show(null); machine?.hover(null); };
// 뽑는 도중에 다른 곳으로 가면 그 이동을 따른다
for (const ev of ['popstate', 'hashchange', 'wheel', 'touchmove']) addEventListener(ev, () => { if (busy) stop = true; }, { passive: true });
$('nav').addEventListener('click', () => { if (busy) stop = true; });
// 연락으로 바로 가면 영수증 출력을 건너뛴다. 출력 중에는 연락 버튼이 화면 밖에 있기 때문이다
// 메뉴로 옮긴 자리는 주소에 남기지 않는다. 링크를 그대로 보내도 첫 화면부터 열린다. 프로젝트 주소(#evpay 등)는 남긴다
const SPOTS = ['#top', '#list', '#career', '#contact'];
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), h = a?.getAttribute('href'); if (!SPOTS.includes(h) || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (location.hash) try { history.pushState(null, '', location.pathname + location.search); } catch {} if (h === '#contact') { feed?.cancel(); feed = null; printed = got.length; } document.querySelector(h).scrollIntoView({ block: 'start' }); tint(); });
if (SPOTS.includes(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} history.scrollRestoration = 'manual'; scrollTo(0, 0); addEventListener('load', () => { scrollTo(0, 0); history.scrollRestoration = 'auto'; }, { once: true }); }

async function pick(it) {
  if (busy) return; busy = true; stop = false; receipt(it);
  if (!machine && !still.matches && !root.classList.contains('nogl')) { start(); await Promise.race([boot, new Promise(f => setTimeout(f, 3000))]); }
  if (machine) shelve();
  if (!machine || still.matches) { land(it); busy = false; if (machine) reset(); return; }
  now.textContent = it.label;
  if (scrollY > $('.stage').offsetTop + 80) scrollTo({ top: 0, behavior: 'instant' });
  shelf.stamp(it, fly);
  // 첫 화면과 똑같은 배경으로 덮고, 그 위에서 자판기만 움직인다
  const hero = $('.hero'), top = scrollY; hero.style.height = hero.offsetHeight + 'px';
  flood.style.cssText = `visibility:visible;top:${-top}px;height:${Math.max(hero.offsetHeight, innerHeight + top)}px;background:${getComputedStyle(hero).background}`; flood.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  root.classList.add('vending');
  await machine.vend(it, { sound, async handoff(it, cx, cy, size) {
    if (stop) return; const b = canvas.getBoundingClientRect(), X = cx + b.left, Y = cy + b.top;
    // 4. 배경은 그대로 두고, 그 뒤에서 섹션을 제자리에 놓는다
    fly.style.cssText = `visibility:visible;width:${size}px;height:${size}px;left:${X - size / 2}px;top:${Y - size / 2}px`; await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); canvas.style.visibility = 'hidden';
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
  } });
  [fly, flood].forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.style.cssText = ''; }); flood.classList.remove('open'); hero.style.height = canvas.style.visibility = '';
  root.classList.remove('vending'); busy = false; reset();
}
function choose(it) { wake(); if (!it) return reset(); chosen = it; machine.show(it); machine.hover(it); now.textContent = it.label; any.textContent = '이 프로젝트 뽑기'; sound('key'); }
function lucky() { wake(); const rest = items.filter(i => got.length ? !got.includes(i) : i.star), a = rest.length ? rest : items; pick(a[Math.floor(Math.random() * a.length)]); }
any.onclick = () => chosen ? pick(chosen) : lucky();

// 처음 몇 초 동안 아무것도 하지 않으면 상품이 하나씩 앞으로 나온다
let teaser = 0, teasing = false; const wake = () => { clearInterval(teaser); teaser = -1; };
addEventListener('pointermove', e => { if (teaser > 0 && e.target === canvas) wake(); }); addEventListener('scroll', () => teaser > 0 && (wake(), machine.hover(null)), { passive: true, once: true });
function tease() { if (still.matches || teaser < 0) return; let i = 0; const order = ['luluat', 'evpay', 'migrate', 'nova'].map(id => items.find(i => i.id === id)); teaser = setInterval(() => { if (busy || chosen) return wake(); if (i === order.length) { wake(); return machine.hover(null); } teasing = true; machine.hover(order[i++]); teasing = false; }, 1300); }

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

// 첫 화면은 정지 그림으로 바로 보여 주고, 3D는 그 뒤에 받아서 바꿔 끼운다
let begin; const boot = new Promise(f => { begin = f; }).then(async () => {
  try {
    const glyphs = '이순명랜덤으로뽑기처음으로나오는중꺼내는곳카드Product Engineer할래말래' + items.map(i => i.label + i.line).join('') + '룰루랩에바디벨로퍼그룹개인 프로젝트';
    scene = (await Promise.all([import('./scene.js'), document.fonts.load('700 40px "Pretendard Variable"', glyphs).catch(() => {})]))[0];
    machine = await scene.createMachine(canvas, { onHover: it => { if (busy || chosen || teasing) return; now.textContent = it ? it.label : idle; if (it) wake(); machine?.show(it); }, onTouch: it => { if (it && it === chosen) { sound('key'); pick(it); } else choose(it); }, onPick: it => { wake(); sound('key'); pick(it); }, onAny: () => { sound('key'); lucky(); }, onKey: () => { wake(); sound('key'); } });
    rest1(shelve); setTimeout(tease, 2200);
  } catch (e) { console.error(e); root.classList.add('nogl'); now.textContent = '아래 목록에서 골라 보세요'; $('#snd').hidden = true; }
});
let scene = null; const rest1 = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200);
function start() { begin(); } function shelve() { shelf ||= scene.createShelf(document.querySelectorAll('canvas[data-pack]')); }
if (document.readyState === 'complete') rest1(start); else addEventListener('load', () => rest1(start), { once: true });

// 상품 그림과 데모는 가까워지면 불러온다
const near = (sel, fn, m) => { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }), { rootMargin: m }); document.querySelectorAll(sel).forEach(e => o.observe(e)); };
near('canvas[data-pack]', e => e.style.setProperty('--p', `url(pack-${e.dataset.pack}.webp)`), '900px');
let demos = null; near('.demo,[data-flip]', () => { demos ||= import('./demos.js'); }, '1200px');
