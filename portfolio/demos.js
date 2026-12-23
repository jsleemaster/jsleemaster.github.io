// 섹션마다 하나씩 있는 데모. 데이터는 모두 예시.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids); return e; };
const say = (root, text, cls = '') => { const o = $('output', root); o.textContent = text; o.className = cls; };
const seg = (root, name, fn) => $$(`[data-${name}]`, root).forEach(b => b.onclick = () => { $$(`[data-${name}]`, root).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(+b.dataset[name]); });
const run = (id, fn) => { const r = $('#demo-' + id); try { r && fn(r); } catch (e) { console.error(id, e); } };

run('gate', r => {
  const jobs = [['시술 가격 비교', 1], ['상담 신청 폼', 1], ['병원 필터', 1], ['요청 없이 생긴 화면', 0], ['번역 문구 교체', 0]].map(([name, ok]) => ({ name, ok })); let gate = 0, sent = [];
  const draw = () => {
    $('[data-from]', r).replaceChildren(...jobs.filter(j => !sent.includes(j)).map(j => el('li', {}, j.name, ...(gate ? [(() => { const b = el('button', { type: 'button', textContent: j.ok ? '검수 완료' : '미확인', onclick() { j.ok = +!j.ok; draw(); $$('[data-from] button', r)[jobs.indexOf(j)]?.focus(); } }); b.setAttribute('aria-pressed', !!j.ok); b.setAttribute('aria-label', `${j.name}, ${b.textContent}. 눌러서 바꾸기`); return b; })()] : []))));
    $('[data-to]', r).replaceChildren(...sent.map((j, i) => { const l = el('li', { className: 'in' + (j.ok ? '' : ' bad') }, j.name); l.style.animationDelay = i * 70 + 'ms'; return l; }));
    $('[data-ship]', r).textContent = sent.length ? '처음으로' : '운영에 배포';
  };
  const reset = () => { sent = []; draw(); say(r, gate ? '검수 완료인 작업만 나가요.' : '어떤 작업이 확인됐는지 표시가 없어요.'); };
  seg(r, 'gate', v => { gate = v; reset(); });
  $('[data-ship]', r).onclick = () => { if (sent.length) return reset(); sent = jobs.filter(j => !gate || j.ok); draw(); const bad = sent.filter(j => !j.ok).length, left = jobs.length - sent.length; bad ? say(r, `단계가 없으면 확인 안 된 작업 ${bad}개도 함께 나가요.`, 'bad') : say(r, sent.length ? `${sent.length}개만 배포하고 ${left}개는 테스트 서버에 남겼어요.` : '나갈 작업이 없어요.', 'ok'); };
  reset();
});

run('diff', r => {
  const db = [['Laser A', 120], ['Laser B', 180], ['Lifting A', 300], ['Skin Booster A', 150], ['Peeling A', 60]], q = $('#diff-q'), bug = $('#diff-bug');
  const find = (s, trim) => { const k = (trim ? s.trim() : s).toLowerCase(); return db.filter(d => d[0].toLowerCase().includes(k)); };
  const lines = a => ['{', `  "count": ${a.length},`, '  "items": [', ...a.map(d => `    "${d[0]}, $${d[1]}"`), '  ]', '}'];
  const put = (n, a, b) => n.replaceChildren(...a.flatMap((t, i) => [b.includes(t) ? t : el('i', { textContent: t }), '\n']));
  const draw = () => { const a = lines(find(q.value, true)), b = lines(find(q.value, !bug.checked)); put($('[data-old]', r), a, b); put($('[data-new]', r), b, a); a.join() === b.join() ? say(r, '결과가 같아요. 전환할 수 있어요.', 'ok') : say(r, '결과가 달라요. 새 서버가 검색어 앞뒤 공백을 지우지 않아요.', 'bad'); };
  q.oninput = bug.onchange = draw; draw();
});

run('spec', r => {
  const log = $('.chat', r), qs = [['상담은 언제까지 취소돼?', 'spec-a', v => `${v} 취소할 수 있어요.`], ['답변은 어떤 언어로 나가?', 'spec-b', v => `${v}로 나가요.`], ['가격은 어떻게 보여?', 'spec-c', v => `${v} 보여 줘요.`], ['환불 수수료는?', null]];
  const ask = ([q, id, f]) => { const i = id && document.getElementById(id), v = i?.value.trim(); if (i) { i.classList.remove('hit'); void i.offsetWidth; i.classList.add('hit'); } log.replaceChildren(el('p', { className: 'q', textContent: q }), el('p', { className: 'a', textContent: v ? f(v) : '기획서에 없는 내용이에요.' }, ...(v ? [el('small', { textContent: `근거: ${i.parentElement.firstChild.textContent}` })] : []))); r.last = id; };
  $('[data-qs]', r).append(...qs.map(q => el('button', { type: 'button', textContent: q[0], onclick: () => ask(q) })));
  qs.slice(0, 3).forEach(q => { document.getElementById(q[1]).oninput = () => ask(q); }); ask(qs[0]);
});

run('types', r => {
  let f = 'maxPowerKw'; const on = $('#types-on'), box = $('[data-f]', r);
  ['powerKw', 'maxPowerKw', 'power'].forEach(n => box.append(el('button', { type: 'button', textContent: n, onclick() { f = n; draw(); } })));
  function draw() {
    $$('button', box).forEach(b => b.setAttribute('aria-pressed', b.textContent === f)); const same = f === 'powerKw', pre = $('.ts', r), card = $('.card', r);
    pre.replaceChildren(on.checked ? '// openapi.ts, 자동 생성\n' : '// types.ts, 손으로 작성\n', 'type Charger = {\n  name: string\n  ', !same && on.checked ? el('i', { textContent: f }) : on.checked ? f : 'powerKw', ': number\n}\n\n', '<b>{charger.', !same && on.checked ? el('u', { textContent: 'powerKw' }) : 'powerKw', '} kW</b>');
    card.className = 'card' + (same ? '' : on.checked ? ' off' : ' bad'); card.replaceChildren('강남 1호기 출력', el('b', { textContent: same ? '100 kW' : on.checked ? '배포 안 됨' : 'undefined kW' }));
    same ? say(r, '스펙과 화면이 맞아요.', 'ok') : on.checked ? say(r, `컴파일 오류로 배포 전에 멈춰요. 'Charger'에 'powerKw'가 없어요.`, 'ok') : say(r, '컴파일은 통과했지만 화면 값이 깨져요.', 'bad');
  }
  on.onchange = draw; draw();
});

run('map', r => {
  const c = $('canvas', r), x = c.getContext('2d'), W = 3600, H = 2600; let s = 9, area = 1, z = .62, ox = 1500, oy = 1050, kind = new Set(), w = 0, h = 0, q = 0;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pts = Array.from({ length: 900 }, () => { const a = rnd() < .62; return { x: a ? 1800 + (rnd() + rnd() - 1) * 1300 : rnd() * W, y: a ? 1300 + (rnd() + rnd() - 1) * 950 : rnd() * H, k: rnd() < .4 ? 0 : 1 }; });
  const parks = Array.from({ length: 16 }, () => [rnd() * W, rnd() * H, 120 + rnd() * 160, 90 + rnd() * 130]);
  const draw = () => {
    q = 0; const d = Math.min(devicePixelRatio, 2); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#eef0f2'; x.fillRect(0, 0, w, h); x.save(); x.scale(z, z); x.translate(-ox, -oy);
    x.fillStyle = '#dbe9de'; parks.forEach(p => { x.beginPath(); x.roundRect(...p, 40); x.fill(); });
    x.strokeStyle = '#c4dcec'; x.lineWidth = 150; x.beginPath(); x.moveTo(-200, 1750); x.bezierCurveTo(900, 1250, 1700, 2150, 3900, 1500); x.stroke();
    x.strokeStyle = '#fff'; for (let i = 0; i < 19; i++) { x.lineWidth = i % 4 ? 14 : 34; x.beginPath(); x.moveTo(i * 200 + 60, -100); x.lineTo(i * 200 - 60, H + 100); x.stroke(); if (i < 14) { x.beginPath(); x.moveTo(-100, i * 200 + 40); x.lineTo(W + 100, i * 200 + 90); x.stroke(); } } x.restore();
    const f = pts.filter(p => !kind.size || kind.has(p.k)), inn = p => { const X = (p.x - ox) * z, Y = (p.y - oy) * z; return X > -30 && X < w + 30 && Y > -30 && Y < h + 30; }, load = area ? f.filter(inn) : f, vis = f.filter(inn);
    const cell = z < .5 ? 74 : z < .95 ? 50 : 0, g = new Map(); for (const p of vis) { const key = cell ? `${Math.floor(p.x * z / cell)},${Math.floor(p.y * z / cell)}` : g.size; (g.get(key) || g.set(key, []).get(key)).push(p); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; for (const a of g.values()) { const X = (a.reduce((t, p) => t + p.x, 0) / a.length - ox) * z, Y = (a.reduce((t, p) => t + p.y, 0) / a.length - oy) * z, n = a.length, R = n > 1 ? 14 + Math.min(14, n) : 13;
      x.fillStyle = n > 1 ? '#ff5a1f' : a[0].k ? '#16181c' : '#ff5a1f'; x.beginPath(); if (n > 1) x.arc(X, Y, R, 0, 7); else { x.arc(X, Y - 14, R, Math.PI * .85, Math.PI * .15); x.lineTo(X, Y + 7); } x.fill(); x.fillStyle = n > 1 ? '#16181c' : '#fff'; if (n > 1) { x.font = '800 15px "Pretendard Variable",sans-serif'; x.fillText(n, X, Y + 1); } else { x.beginPath(); [[2, -23], [-6, -12], [-1, -12], [-2, -5], [6, -16], [1, -16]].forEach(([a, b]) => x.lineTo(X + a, Y + b)); x.fill(); } }
    { const mw = Math.min(190, w * .34), k = mw / W, mh = H * k, X0 = 14, Y0 = 14; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X0 - 5, Y0 - 5, mw + 10, mh + 10, 10); x.fill(); const on = new Set(load); for (const p of f) { x.fillStyle = on.has(p) ? '#ff5a1f' : '#cdd2d7'; x.fillRect(X0 + p.x * k - 1, Y0 + p.y * k - 1, 2.4, 2.4); } x.strokeStyle = '#16181c'; x.lineWidth = 2.5; x.strokeRect(X0 + ox * k, Y0 + oy * k, w / z * k, h / z * k); }
    $('.meter span', r).style.transform = `scaleX(${load.length / 900})`; say(r, area ? `전체 900곳 중 ${load.length}곳만 불러왔어요.` : `화면에는 ${vis.length}곳만 보이는데 ${load.length}곳을 모두 불러왔어요.`, !area && load.length > vis.length * 2 ? 'bad' : '');
  };
  const ask = () => { q ||= requestAnimationFrame(draw); }, clamp = () => { ox = Math.max(0, Math.min(W - w / z, ox)); oy = Math.max(0, Math.min(H - h / z, oy)); };
  const zoom = (k, X = w / 2, Y = h / 2) => { const n = Math.max(Math.max(w / W, h / H), Math.min(1.8, z * k)); ox += X / z - X / n; oy += Y / z - Y / n; z = n; clamp(); ask(); };
  const P = new Map(); let gap = 0; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, e); gap = 0; }; c.onpointerup = c.onpointercancel = e => { P.delete(e.pointerId); gap = 0; };
  c.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; if (P.size === 2) { P.set(e.pointerId, e); const [a, b] = [...P.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), t = c.getBoundingClientRect(); if (gap) zoom(g / gap, (a.clientX + b.clientX) / 2 - t.left, (a.clientY + b.clientY) / 2 - t.top); gap = g; return; } ox -= (e.clientX - o.clientX) / z; oy -= (e.clientY - o.clientY) / z; P.set(e.pointerId, e); clamp(); ask(); };
  c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = c.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .008), e.clientX - b.left, e.clientY - b.top); }, { passive: false }); c.ondblclick = e => { const b = c.getBoundingClientRect(); zoom(1.6, e.clientX - b.left, e.clientY - b.top); };
  c.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { ox += m[0] * 90 / z; oy += m[1] * 90 / z; clamp(); ask(); } else if ('+='.includes(e.key)) zoom(1.35); else if (e.key === '-') zoom(1 / 1.35); else return; e.preventDefault(); };
  const [a, b] = $$('.zoomer button', r); a.onclick = () => zoom(1.4); b.onclick = () => zoom(1 / 1.4); seg(r, 'area', v => { area = v; ask(); });
  $$('[data-k]', r).forEach(b => b.onclick = () => { const k = +b.dataset.k; kind.has(k) ? kind.delete(k) : kind.add(k); b.setAttribute('aria-pressed', kind.has(k)); ask(); });
  new ResizeObserver(() => { w = c.clientWidth; h = c.clientHeight; zoom(1); }).observe(c);
});

run('sticker', r => {
  const A = { 별: '<path d="M0-34 10-11 34-10 15 6 22 30 0 16-22 30-15 6-34-10-10-11z" fill="#ff5a1f"/>', 번개: '<path d="M8-36-24 6h20l-6 30L24-10H4z" fill="#ffffff" stroke="#16181c" stroke-width="4" stroke-linejoin="round"/>', 웃음: '<circle r="30" fill="#ffffff"/><circle cx="-10" cy="-6" r="4"/><circle cx="10" cy="-6" r="4"/><path d="M-13 6q13 16 26 0" fill="none" stroke="#16181c" stroke-width="5" stroke-linecap="round"/>', 잎: '<path d="M-26 22C-30-20 0-34 30-30 34 4 14 30-20 22M-28 30-2 0" fill="#1d2126" stroke="#1d2126" stroke-width="4" stroke-linecap="round"/>' };
  const g = $('[data-st]', r), svg = $('svg', r.querySelector('.board')); let n = 0;
  const put = (html, x, y, rot, name) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'), o = { x, y, rot }; if (typeof html === 'string') e.innerHTML = html; else e.append(html); e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', name + ' 스티커. 방향키로 이동, R로 회전, Delete로 떼기');
    const at = () => e.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${o.rot})`), pt = v => new DOMPoint(v.clientX, v.clientY).matrixTransform(svg.getScreenCTM().inverse()); let d = null;
    const fix = () => { o.x = Math.max(20, Math.min(580, o.x)); o.y = Math.max(20, Math.min(400, o.y)); at(); const on = o.x > 190 && o.x < 410 && o.y > 26 && o.y < 396; say(r, on ? `${name}, x ${Math.round(o.x - 190)} y ${Math.round(o.y - 26)}` : `${name} 스티커가 충전기 밖에 있어요.`, on ? 'ok' : 'bad'); };
    e.onpointerdown = v => { e.setPointerCapture(v.pointerId); const p = pt(v); d = [p.x - o.x, p.y - o.y]; }; e.onpointermove = v => { if (!d) return; const p = pt(v); o.x = p.x - d[0]; o.y = p.y - d[1]; fix(); }; e.onpointerup = e.onpointercancel = e.onlostpointercapture = () => { d = null; }; e.ondblclick = () => { o.rot += 30; at(); };
    e.onkeydown = v => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[v.key]; if (m) { o.x += m[0]; o.y += m[1]; fix(); } else if (/^(r|Enter| )$/i.test(v.key)) { o.rot += 15; at(); } else if (/Delete|Backspace/.test(v.key)) { const n = e.nextSibling || e.previousSibling || $('[data-add] button', r); e.remove(); n.focus(); say(r, `${name} 스티커를 뗐어요.`); } else return; v.preventDefault(); }; at(); g.append(e); };
  for (const k in A) { const b = el('button', { type: 'button', innerHTML: `<svg viewBox="-40 -40 80 80" aria-hidden="true">${A[k]}</svg>`, onclick() { n++; put(A[k], 70 + (n % 3) * 34, 220 + (n * 47) % 130, (n * 23) % 40 - 20, k); say(r, `${k} 스티커를 충전기로 끌어 보세요.`); } }); b.setAttribute('aria-label', k + ' 스티커 추가'); $('[data-add]', r).append(b); }
  const text = (v, x, y, rot) => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.innerHTML = '<rect rx="14" height="46" y="-25" fill="#16181c"/><text text-anchor="middle" dominant-baseline="central" y="-1" font-size="24" fill="#ffffff"></text>'; t.lastChild.textContent = v; const w = [...v].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 23 : 14), 30); t.firstChild.setAttribute('width', w); t.firstChild.setAttribute('x', -w / 2); put(t, x, y, rot, v); };
  $('[data-text]', r).onclick = () => { const v = $('#sticker-t').value.trim(); v ? text(v, 130, 330, -6) : say(r, '문구를 한 글자 이상 적어 주세요.', 'bad'); };
  put(A.별, 236, 182, -12, '별'); put(A.웃음, 340, 236, 10, '웃음'); text('천천히 충전', 290, 320, -7); put(A.번개, 110, 150, 14, '번개');
});

run('stock', r => {
  const L = [['딸기', '#ff8fa3', 4], ['포도', '#b79bff', 2], ['레몬', '#ffe066', 5], ['멜론', '#a8e6a1', 0]]; let fix = 0, sel = [], done = false; const S = $$('.slots2 div', r);
  const draw = () => S.forEach((s, i) => { const p = L[sel[i]]; s.className = p ? 'on' : ''; s.style.setProperty('--k', p?.[1] || ''); s.textContent = p ? p[0] : i ? '하나 더' : '첫 번째'; });
  const reset = () => { sel = []; done = false; draw(); say(r, fix ? '두 상품의 재고를 모두 확인해요.' : '첫 번째 상품의 재고만 확인해요.'); };
  $('.fl', r).append(...L.map(([n, k, c], i) => { const b = el('button', { type: 'button', onclick() { if (done || sel.length > 1) reset(); if (fix && !c) return say(r, `${n}은 재고가 없어요.`, 'bad'); sel.push(i); draw(); say(r, sel.length > 1 ? '결제해 보세요.' : '하나 더 고를 수 있어요.'); } }, el('i'), n, el('span', { textContent: `재고 ${c}` })); b.style.setProperty('--k', k); return b; }));
  seg(r, 'fix', v => { fix = v; reset(); });
  $('[data-pay]', r).onclick = () => { if (done || sel.length < 2) { done && reset(); return say(r, '두 개를 먼저 골라 주세요.', 'bad'); } if (!L[sel[0]][2]) return say(r, `${L[sel[0]][0]}은 재고가 없어요.`, 'bad'); done = true; S.forEach((s, i) => { const ok = L[sel[i]][2]; s.classList.add(ok ? 'out' : 'jam'); s.textContent = `${L[sel[i]][0]} ${ok ? '나왔어요' : '안 나왔어요'}`; }); L[sel[1]][2] ? say(r, '두 개 모두 나왔어요.', 'ok') : say(r, '결제는 됐는데 하나만 나왔어요.', 'bad'); };
  reset();
});

run('tz', r => {
  const R = $('#tz-r'), C = $$('.clocks svg', r); let one = 0;
  C.forEach(s => { s.innerHTML = '<circle r="56" fill="none" stroke="currentColor" stroke-width="4"/>' + Array.from({ length: 12 }, (_, i) => `<path d="M0-49V-43" transform="rotate(${i * 30})" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`).join('') + '<path d="M0 6V-26" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M0 8V-40" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'; });
  const f = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const draw = () => { const b = +R.value, s = b + 420, next = s >= 1440; [b, s].forEach((m, i) => { const p = $$('path', C[i]); p.at(-2).setAttribute('transform', `rotate(${m / 2 % 360})`); p.at(-1).setAttribute('transform', `rotate(${m * 6 % 360})`); }); $('[data-be]', r).textContent = `9월 1일 ${f(b)}`; $('[data-se]', r).textContent = `9월 ${next ? 2 : 1}일 ${f(s)}`; C[1].parentElement.classList.toggle('next', next); R.setAttribute('aria-valuetext', `베를린 ${f(b)}, 서울 ${f(s)}`);
    one ? say(r, '양쪽 모두 9월 1일로 계산해요.', 'ok') : next ? say(r, '한쪽은 9월 1일, 다른 쪽은 9월 2일로 계산해 당첨 결과가 달라져요.', 'bad') : say(r, '아직은 같은 날짜라 문제가 안 보여요.'); };
  R.oninput = draw; seg(r, 'tz', v => { one = v; draw(); }); draw();
});

run('seat', r => {
  let fix = 0, pick = 2, cash = false; const used = new Set([0, 4]), B = $('.seats', r), draw = () => { B.replaceChildren(...Array.from({ length: 9 }, (_, i) => { const b = el('button', { type: 'button', textContent: used.has(i) ? '사용 중' : `평상 ${i + 1}`, className: used.has(i) ? 'used' : '', disabled: used.has(i) || cash, onclick() { pick = i; draw(); say(r, `평상 ${i + 1} 선택. 현금을 넣어 주세요.`); B.children[i].focus(); } }); b.setAttribute('aria-pressed', pick === i); return b; })); $('[data-in]', r).disabled = cash || pick < 0; $('[data-out]', r).disabled = !cash; };
  const reset = () => { used.clear(); used.add(0).add(4); pick = 2; cash = false; draw(); say(r, '평상 3 선택. 현금을 넣어 주세요.'); };
  seg(r, 'cash', v => { fix = v; reset(); }); $('[data-in]', r).onclick = () => { cash = true; draw(); say(r, '현금이 들어갔어요. 이제 취소해 보세요.'); $('[data-out]', r).focus(); };
  $('[data-out]', r).onclick = () => { const p = pick; cash = false; if (fix) { draw(); say(r, `결제 취소. 평상 ${p + 1}은 다시 고를 수 있어요.`, 'ok'); } else { used.add(p); pick = -1; draw(); say(r, `현금은 반환됐는데 평상 ${p + 1}이 예약됐어요.`, 'bad'); } $('[data-in]', r).disabled ? B.children[1].focus() : $('[data-in]', r).focus(); }; reset();
});

run('sign', r => {
  const c = $('canvas', r), x = c.getContext('2d'); let S = [], cur = null, W = 1, first = true;
  const draw = () => { const d = Math.min(devicePixelRatio, 2); c.width = c.clientWidth * d; c.height = c.clientHeight * d; W = c.clientWidth; if (first && W) { first = false; const m = Math.min(W, 620), k = m / 620, ox = (W - m) / 2, y = c.clientHeight * .5; S = [Array.from({ length: 90 }, (_, i) => { const t = i / 89; return [ox + (110 + t * 400 + Math.sin(t * 25) * 34) * k, y - (Math.cos(t * 25) * (54 - t * 34) + t * 12) * k]; })]; S.demo = true; } x.scale(d, d); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#16181c'; S.forEach(s => { for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], v = Math.hypot(b[0] - a[0], b[1] - a[1]); x.lineWidth = Math.max(2.5, 8 - v * .22); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); } if (s.length === 1) { x.fillStyle = '#16181c'; x.beginPath(); x.arc(...s[0], 4, 0, 7); x.fill(); } }); };
  const p = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); if (S.demo) S = []; cur = [p(e)]; S.push(cur); draw(); say(r, ''); }; c.onpointermove = e => { if (!cur) return; for (const v of e.getCoalescedEvents?.() || [e]) cur.push(p(v)); draw(); }; c.onpointerup = c.onpointercancel = () => { cur = null; };
  $('[data-undo]', r).onclick = () => { S.pop(); draw(); say(r, ''); }; $('[data-done]', r).onclick = () => S.length && !S.demo ? say(r, '서명을 저장했어요.', 'ok') : say(r, '서명을 먼저 해 주세요.', 'bad'); new ResizeObserver(() => draw()).observe(c);
});

{ const t = $('#halrae'); if (t) $('[data-flip]', t).onclick = e => { const b = e.currentTarget, o = $('output', t), c = $('canvas', t); if (b.busy) return; b.busy = true; o.textContent = ''; const word = Math.random() < .5 ? '할래' : '말래', face = () => c.dispatchEvent(new CustomEvent('face', { detail: word })), end = () => { face(); o.textContent = word; b.busy = false; }; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end(); c.animate([{ transform: 'none' }, { transform: 'translateY(-34%) rotateX(720deg) scale(1.08)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(0) rotateX(1440deg)' }], { duration: 1100, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = end; setTimeout(face, 450); }; }
