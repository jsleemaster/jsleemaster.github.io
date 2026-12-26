// 자판기 장면. 움직이는 것이 있을 때만 그린다. 워커에서 돌기 때문에 document와 window를 쓰지 않는다(stage.js 참고)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { items, rows } from './items.js';
import { makePack, packGeometry, packMaterial, front, tex, canvasTexture, icon, mk } from './packs.js';

const SANS = '"Pretendard Variable", sans-serif', ACC = '#ff5a1f', INK = '#16181c';
// 섹션에 놓인 상품의 카메라 거리, 보이는 높이
const DIST = 1.86, VIEW = 2 * DIST * Math.tan(11 * Math.PI / 180), REST = -.45;
const ease = t => 1 - (1 - t) ** 3, io = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

// 스튜디오 조명: 큰 소프트박스가 도장면과 유리에 비친다
function lights(scene, renderer, k = .6) {
  const e = new THREE.Scene(); e.background = new THREE.Color('#b9bbbd');
  for (const [w, h, x, y, z, i] of [[5, 9, -9, 3, 5, 5], [9, 5, 0, 10, 2, 5], [1.6, 9, 9, 2, 5, 4], [24, 24, 0, -8, 0, .55], [3, 12, 2, 0, 12, .15]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); e.add(o); }
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(e, .015).texture; scene.environmentIntensity = k; p.dispose();
}
function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.setClearAlpha(0); return r;
}

// 캔버스는 항상 화면 전체 크기고, f는 그 안에서 자판기가 서는 자리다. 뽑을 때 캔버스 크기를 바꾸지 않아도 된다
export async function createMachine(canvas, send, area) {
  const R = makeRenderer(canvas); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(); lights(S, R);
  const cam = new THREE.PerspectiveCamera(22, 1, .1, 80), root = new THREE.Group(); S.add(root);
  const key = new THREE.DirectionalLight('#fff', 1.75); key.position.set(-5, 9, 8); key.target.position.set(0, 2.6, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.8, bottom: -4.8, near: 1, far: 24 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  root.add(key, key.target);

  const flat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 }), fixed = [], lit = o => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
  const body = new THREE.MeshStandardMaterial({ color: '#f4f5f5', roughness: .46 }), metal = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: .27 }), black = flat('#17191c'), hole = flat('#07080a'), wall = flat('#eef0f1');
  const box = (w, h, d, x, y, z, m, r = .02) => { const o = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; fixed.push(o); return o; };
  const face = (w, h, x, y, z, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); root.add(o); return o; };
  const rod = (r, h, x, y, z, m, front) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), m); o.position.set(x, y, z); if (front) o.rotation.x = Math.PI / 2; o.castShadow = true; fixed.push(o); return o; };

  // 몸체. 왼쪽은 유리문 안 선반, 오른쪽은 터치 화면과 결제부. 앞면은 z = 1
  const W0 = 4.1, H0 = 6, z = 1, wx = -.9, ww = 2.14, y0 = .56, y1 = 5.84, my = (y0 + y1) / 2, hh = y1 - y0;
  box(W0, H0, .12, 0, H0 / 2 + .14, -.95, body, .03); box(.12, H0, 1.95, -W0 / 2 + .06, H0 / 2 + .14, -.02, body, .05); box(W0, .28, 1.95, 0, 6, -.02, body, .05); box(W0, .4, 1.95, 0, .34, -.02, body, .05); box(1.86, H0 - .1, 1.94, W0 / 2 - .93, H0 / 2 + .14, -.02, body, .05);
  box(ww, hh, .04, wx, my, -.75, wall, 0); for (const s of [-1, 1]) box(.03, hh, 1.7, wx + s * ww / 2, my, .05, wall, 0); box(ww, .04, 1.7, wx, y1, .05, wall, 0); box(ww, .04, 1.8, wx, y0, 0, metal, 0);
  for (const y of [1.6, 3.2, 5]) { const l = new THREE.PointLight('#fff', .9, 4, 1.3); l.position.set(wx, y, z - .1); root.add(l); }
  for (const s of [-1.7, 1.7]) box(.3, .16, 1.6, s, .07, 0, black);

  // 선반 여섯 단, 단마다 상자 세 개. 맨 아래는 상자가 떨어지는 자리
  const slots = [], hits = [], step = .765, drop = y1 - .04 - step * 6;
  items.forEach((it, n) => {
    const r = Math.floor(n / 3), i = n % 3, y = y1 - .04 - step * (r + 1) + .02, sw = ww / 3, x = wx + (i - 1) * sw * .97;
    if (!i) { box(ww - .04, .03, 1.45, wx, y - .015, -.02, metal, 0); box(ww - .04, .07, .03, wx, y - .02, .71, lit({ color: '#fff' }), .01).castShadow = false; }
    const slot = { it, x, y, n, packs: null, up: false };
    const hit = new THREE.Mesh(new THREE.BoxGeometry(sw, step, .4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, y + step / 2 - .02, .75); hit.userData = { it }; root.add(hit); hits.push(hit); slots.push(slot);
  });
  const Z0 = .56, GAP = .3;
  // 가만히 있는 상자 54개는 그림 한 장과 도형 하나로 합쳐 한 번에 그린다. 움직일 칸만 꺼내 따로 그린다
  const CW = 256, CH = 318, PAD = 5, sheet = mk(CW * 3, CH * 6);
  { const c = sheet.getContext('2d'); items.forEach((it, n) => { c.save(); c.translate(n % 3 * CW, Math.floor(n / 3) * CH); c.fillStyle = it.bg; c.fillRect(0, 0, CW, CH); if (it.band) { c.fillStyle = it.band; c.fillRect(0, PAD + (CH - PAD * 2) * .84, CW, CH); } c.translate(PAD, PAD); front(c, it, CW - PAD * 2, CH - PAD * 2); c.restore(); }); }
  const parts = slots.flatMap(s => { const g = packGeometry(1, undefined, [(s.n % 3 * CW + PAD) / sheet.width, 1 - ((Math.floor(s.n / 3) + 1) * CH - PAD) / sheet.height, (CW - PAD * 2) / sheet.width, (CH - PAD * 2) / sheet.height]); return [0, 1, 2].map(k => g.clone().translate(s.x, s.y, Z0 - k * GAP)); });
  const all = mergeGeometries(parts), per = all.attributes.position.count / slots.length, order = Uint16Array.from({ length: per * slots.length }, (_, i) => i); all.setIndex(new THREE.BufferAttribute(order, 1));
  const bulk = new THREE.Mesh(all, packMaterial(tex(sheet))); bulk.castShadow = bulk.receiveShadow = true; root.add(bulk);
  const lift = (s, on) => {
    if (s.up === on) return; s.up = on; for (let i = s.n * per; i < (s.n + 1) * per; i++) order[i] = on ? 0 : i; all.index.needsUpdate = true;
    if (on && !s.packs) { const p = makePack(s.it); s.packs = [p, p.clone(), p.clone()]; s.packs.forEach((o, k) => o.position.set(s.x, s.y, Z0 - k * GAP)); }
    for (const p of s.packs) on ? root.add(p) : root.remove(p);
  };

  // 문틀, 유리, 손잡이
  for (const s of [-1, 1]) box(.08, hh + .1, .08, wx + s * ww / 2, my, z, black); for (const y of [y0, y1]) box(ww, .08, .08, wx, y, z, black);
  const glass = face(ww, hh, wx, my, z + .02, new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .07, roughness: .03, clearcoat: 1, envMapIntensity: 1.3, depthWrite: false })); glass.renderOrder = 5;
  const sheen = face(ww, hh, wx, my, z + .025, lit({ transparent: true, depthWrite: false, map: canvasTexture(420, 1036, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h * .6); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.7, 'rgba(255,255,255,0)'); c.fillStyle = g; for (const [a, b] of [[330, 170], [540, 40]]) { c.beginPath(); c.moveTo(a, 0); c.lineTo(a + b, 0); c.lineTo(a + b - 420, h); c.lineTo(a - 420, h); c.fill(); } }) })); sheen.renderOrder = 6;
  const hx = wx + ww / 2 - .13; rod(.03, 1.5, hx, 3.1, z + .15, metal); for (const y of [2.45, 3.75]) rod(.022, .13, hx, y, z + .085, metal, 1);

  // 터치 화면: 처음 화면에서 회사를 고르고, 회사 화면에서 프로젝트를 고른다
  const cx = W0 / 2 - .93 + .02, TW = 1.5, TH = 3.1, PW = 960, PH = 1984, ty = 4.16; box(TW + .12, TH + .12, .1, cx, ty, z + .02, flat('#101214'), .06);
  let view = { p: 'home' }, zones = [], down = null;
  const say = (c, s, x, y, size, col, wt = 700, al = 'left', max) => { c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.font = `${wt} ${size}px ${SANS}`; if (max) { const w = c.measureText(s).width; if (w > max) c.font = `${wt} ${size * max / w}px ${SANS}`; } c.fillText(s, x, y); };
  const pad = (c, x, y, w, h, bg, act, line) => { const on = down === zones.length; c.fillStyle = bg; c.beginPath(); c.roundRect(x, y, w, h, 40); c.fill(); if (line) { c.strokeStyle = '#d3d8dd'; c.lineWidth = 5; c.stroke(); } if (on) { c.fillStyle = '#0003'; c.fill(); } zones.push({ x, y, w, h, act }); };
  const screenTex = canvasTexture(PW, PH, c => {
    zones = []; c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH); const back = (t, act) => { pad(c, 50, 60, PW - 100, 170, '#fff', act); c.strokeStyle = INK; c.lineWidth = 18; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(112, 105); c.lineTo(72, 145); c.lineTo(112, 185); c.stroke(); say(c, t, 160, 150, 104, INK, 850, 'left', 740); };
    if (view.p === 'home') {
      say(c, '이순명', 60, 178, 188, INK, 850); say(c, 'Product Engineer', 64, 326, 88, '#5c6269', 600);
      rows.forEach((r, i) => { const it = items.find(q => q.row === r.row), y = 450 + i * 292; pad(c, 50, y, PW - 100, 262, it.bg, { list: r.row }, it.band); say(c, r.name, 110, y + 137, 112, it.fg, 750, 'left', 740); });
    } else if (view.p === 'list') {
      back(rows.find(r => r.row === view.row).name, { home: 1 }); const l = items.filter(i => i.row === view.row), h = l.length > 3 ? 210 : 440;
      l.forEach((it, i) => { const y = 270 + i * (h + 22), s = Math.min(h - 40, 260); pad(c, 50, y, PW - 100, h, it.bg, { it }, it.band); icon(c, it.id, 80 + s / 2 + 20, y + h / 2, s * .78, it.fg); say(c, it.label, 130 + s, y + h / 2 + 5, 96, it.fg, 750, 'left', PW - 100 - s - 130); });
    } else {
      const it = view.it; if (view.p === 'item') back('처음으로', { home: 1 });
      pad(c, 180, 330, 600, 600, it.bg, view.p === 'item' ? { it } : {}, it.band); icon(c, it.id, 480, 630, 390, it.fg); say(c, it.label, 480, 1070, 150, INK, 850, 'center', 860);
      const ws = it.line.split(' '), ls = ['']; c.font = `550 82px ${SANS}`; for (const w of ws) { const t = (ls.at(-1) + ' ' + w).trim(); if (c.measureText(t).width > 820) ls.push(w); else ls[ls.length - 1] = t; } ls.forEach((t, i) => say(c, t, 480, 1220 + i * 108, 82, '#5c6269', 550, 'center'));
    }
    if (view.p === 'out') say(c, '나오는 중', 480, 1790, 110, ACC, 800, 'center'); else { pad(c, 50, PH - 290, PW - 100, 230, view.p === 'item' ? ACC : INK, view.p === 'item' ? { it: view.it, go: 1 } : { any: 1 }); say(c, view.p === 'item' ? '뽑기' : '랜덤으로 뽑기', 480, PH - 170, 104, '#fff', 800, 'center'); }
  });
  const scr = face(TW, TH, cx, ty, z + .075, lit({ map: screenTex })); scr.userData = { screen: true }; hits.push(scr);
  const show = v => { if (JSON.stringify([v.p, v.row, v.it?.id]) === JSON.stringify([view.p, view.row, view.it?.id])) return; view = v; down = null; screenTex.redraw(); poke(); };

  // 결제부
  box(.44, .62, .1, cx - .42, 2.14, z + .03, flat('#15171b'), .05); face(.33, .22, cx - .42, 2.27, z + .084, lit({ map: canvasTexture(330, 220, c => { c.fillStyle = '#23282e'; c.fillRect(0, 0, 330, 220); say(c, '카드', 165, 116, 104, '#fff', 750, 'center'); }) })); box(.31, .028, .04, cx - .42, 1.96, z + .08, metal, .01);
  box(.62, .28, .06, cx + .28, 2.27, z + .02, flat('#22252a'), .03); box(.46, .035, .03, cx + .28, 2.27, z + .05, hole, .01); face(.32, .035, cx + .28, 2.36, z + .053, lit({ color: '#53e08a' })); box(.62, .2, .04, cx + .28, 1.95, z + .01, metal, .03); box(.34, .02, .03, cx + .28, 1.95, z + .03, hole, .005);

  // 꺼내는 곳. 문은 위쪽을 축으로 안으로 열린다
  const OY = 1.1, OH = .84, OW = 1.34; box(OW + .14, OH + .14, .05, cx, OY, z - .005, metal, .05); box(OW, OH, .05, cx, OY, z + .005, hole, .03);
  const flap = new THREE.Group(); flap.position.set(cx, OY + OH / 2 - .03, z + .045); const door = new THREE.Mesh(new RoundedBoxGeometry(OW - .08, OH - .08, .03, 3, .03), new THREE.MeshPhysicalMaterial({ color: '#23262a', roughness: .2, clearcoat: 1 })); door.position.y = -(OH - .08) / 2; flap.add(door);
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(.9, .16), lit({ transparent: true, map: canvasTexture(900, 160, (c, w, h) => say(c, '꺼내는 곳', w / 2, h / 2 + 4, 112, '#e9ebee', 650, 'center')) })); txt.position.set(0, -(OH - .08) / 2, .018); flap.add(txt); root.add(flap);

  const under = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(330, 220, (c, w, h) => { for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(10,14,20,${.002 + i * i * .00007})`; c.beginPath(); c.roundRect(i * 1.9 + 4, i * 1.9 + 2, w - i * 3.8 - 8, h - i * 3.8 - 4, 60 - i * 1.6); c.fill(); } }) })); under.rotation.x = -Math.PI / 2; under.position.y = .006; root.add(under);

  // 움직이지 않는 부품을 재질마다 하나로 합친다. 색은 꼭짓점에 넣는다
  const kinds = new Map(); for (const o of fixed) { const m = o.material, k = m.isMeshBasicMaterial ? 'lit' : m === body ? 'body' : m === metal ? 'metal' : 'flat'; (kinds.get(k) || kinds.set(k, []).get(k)).push(o); }
  for (const [k, l] of kinds) {
    const g = mergeGeometries(l.map(o => { o.updateMatrix(); let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; g = g.clone().applyMatrix4(o.matrix); g.clearGroups(); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = o.material.color; for (let i = 0; i < n; i++) c.toArray(a, i * 3); return g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }));
    const o = new THREE.Mesh(g, k === 'lit' ? lit({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: l[0].material.roughness, metalness: l[0].material.metalness })); if (k !== 'lit') o.castShadow = o.receiveShadow = true; root.add(o);
  }

  // 화면 크기와 카메라
  let W = 1, H = 1, f = area, vh = area.H, base = new THREE.Vector3(), look = new THREE.Vector3(), vis = true, dirty = 0, raf = 0, busy = false, ready = false;
  // 느린 기기에서는 움직이는 동안만 해상도를 낮추고, 멈추면 다시 또렷하게 그린다
  let ratio = 1, low = false, weak = false, slow = 0, last = 0; const sharp = on => { if (low === !on) return; low = !on; R.setPixelRatio(ratio * (low ? .6 : 1)); };
  const poke = () => { dirty = 2; if (ready) raf ||= requestAnimationFrame(frame); };
  const cur = { x: 0, y: 0, k: 0, fx: 0, fy: 3, shake: 0 }, aim = { x: 0, y: 0 };
  let side = 0;
  const frameView = () => { const k = cur.k; cam.setViewOffset(f.w, f.h, side * (1 - k) - f.x * (1 - k) - (W - f.w) / 2 * k, -f.y * (1 - k) - (vh - f.h) / 2 * k, W, H); };
  function size(next = f) {
    f = next; if (busy || !f.w || !f.h) return; W = f.W; H = vh = f.H;
    ratio = Math.min(f.dpr, W < 700 ? 2 : 1.75); R.setPixelRatio(ratio * (low ? .6 : 1)); R.setSize(W, H, false); R.setScissor(f.x, H - f.y - f.h, f.w, f.h); R.setScissorTest(true);
    // 넓으면 글 오른쪽에, 좁으면 화면 가운데에 자판기를 세운다
    const wide = f.wide; cam.aspect = f.w / f.h;
    const need = wide ? Math.max(7.5, 4.75 / (cam.aspect * .5)) : Math.max(6.95, 4.95 / cam.aspect), d = need / 2 / Math.tan(cam.fov * Math.PI / 360), a = -.33;
    base.set(Math.sin(a) * d, 3.9, Math.cos(a) * d); look.set(wide ? 0 : -.06, wide ? 3.28 : 3.04, 0);
    side = wide ? -f.w * .235 : 0; frameView();
    cam.updateProjectionMatrix(); poke();
  }

  const tweens = new Set();
  const tween = (ms, fn, e = io) => new Promise(ok => { const t = { t0: performance.now(), ms: fast ? 1 : ms * pace, fn, e, ok }; tweens.add(t); poke(); });
  let fast = false, pace = 1, hover = null; // 두 번째부터는 조금 빠르게
  const springs = new Map(slots.map(s => [s, { v: 0, p: 0 }]));
  function aimCam() { const k = cur.k, L = THREE.MathUtils.lerp; frameView(); cam.position.set(L(base.x + cur.x * 1.6, cur.fx - 1.6, k), L(base.y - cur.y * .5, cur.fy + .5, k) + cur.shake, L(base.z, base.z * .5, k)); cam.lookAt(L(look.x, cur.fx, k), L(look.y, cur.fy, k) + cur.shake, 0); }
  function frame() {
    const now = performance.now(); raf = 0; if (last && !weak) { slow = now - last > 40 ? slow + 1 : Math.max(0, slow - 1); weak = slow > 4; } if (weak && last) sharp(false);
    tick(now); const more = tweens.size || dirty && vis; last = more ? now : 0; if (more) raf ||= requestAnimationFrame(frame); else if (low && !busy) { sharp(true); R.render(S, cam); }
  }
  function tick(now) {
    for (const t of tweens) { const k = Math.min(1, Math.max(0, (now - t.t0) / t.ms)); t.fn(t.e(k)); dirty = 2; if (k === 1) { tweens.delete(t); t.ok(); } }
    if (!vis) return;
    if (!busy) for (const [s, q] of springs) { const goal = hover === s ? 1 : 0; q.v = (q.v + (goal - q.p) * .16) * .72; q.p += q.v; if (Math.abs(q.v) > .0006 || Math.abs(goal - q.p) > .002) { dirty = 2; lift(s, true); R.shadowMap.needsUpdate = true; const p = s.packs[0]; p.position.z = Z0 + q.p * .1; p.position.y = s.y + q.p * .02; p.rotation.y = -q.p * .3; p.scale.setScalar(1 + q.p * .06); } else if (!goal && s.up) { q.p = q.v = 0; lift(s, false); R.shadowMap.needsUpdate = true; dirty = 2; } }
    const dx = aim.x - cur.x, dy = aim.y - cur.y; if (Math.abs(dx) + Math.abs(dy) > .001) { cur.x += dx * .07; cur.y += dy * .07; dirty = 2; }
    if (!dirty) return; dirty--;
    if (busy) R.shadowMap.needsUpdate = true; aimCam(); R.render(S, cam);
  }

  // 좌표는 캔버스 왼쪽 위에서 잰 화면 픽셀이다
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  const at = (x, y) => { ray.setFromCamera(m.set(x / W * 2 - 1, 1 - y / H * 2), cam); const h = ray.intersectObjects(hits)[0]; if (!h) return {}; if (!h.object.userData.screen) return { it: h.object.userData.it }; const u = h.uv.x * PW, v = (1 - h.uv.y) * PH; return { zone: zones.findIndex(q => q.act && Object.keys(q.act).length && u > q.x && u < q.x + q.w && v > q.y && v < q.y + q.h) }; };
  const setHover = it => { const s = slots.find(s => s.it === it) || null; if (s === hover) return false; hover = s; poke(); return true; };
  const point = it => { if (setHover(it)) send({ t: 'hover', id: it?.id }); };
  const press = i => { if (i === down) return; down = i; screenTex.redraw(); poke(); };
  const input = {
    move({ x, y, still }) { if (busy) return; const h = at(x, y); send({ t: 'cursor', on: !!h.it || h.zone >= 0 }); point(h.it); if (!still) { aim.x = (x - f.x) / f.w * 2 - 1; aim.y = 1 - (y - f.y) / f.h * 2; poke(); } },
    down({ x, y }) { if (busy) return; const h = at(x, y); if (h.zone >= 0) press(h.zone); },
    up() { if (down != null) setTimeout(() => press(null), 90); },
    leave() { if (busy) return; point(null); aim.x = aim.y = 0; poke(); },
    click({ x, y, touch }) {
      if (busy) return; const h = at(x, y), tell = (t, it) => send({ t, id: it?.id }); if (h.it) return tell(touch ? 'touch' : 'pick', h.it);
      const a = zones[h.zone]?.act; if (!a) return; send({ t: 'key' });
      if (a.home) { show({ p: 'home' }); tell('touch'); } else if (a.list) show({ p: 'list', row: a.list }); else if (a.any) tell('any'); else tell(a.go || !touch ? 'pick' : 'touch', a.it);
    },
    skip() { if (!busy) return; fast = true; for (const t of tweens) t.ms = 1; poke(); },
    see({ on }) { vis = on; poke(); }, size({ area }) { size(area); }, landed() { landed?.(); },
    show({ id }) { const it = items.find(i => i.id === id); show(it ? { p: 'item', it } : { p: 'home' }); }, tilt({ id }) { if (!busy) setHover(items.find(i => i.id === id)); },
    vend(q) { vend(items.find(i => i.id === q.id), q.vh); },
  };
  let landed = null;

  async function vend(it, seen) {
    const sound = k => send({ t: 'sound', k }); busy = true; hover = null; vh = seen; R.setScissorTest(false); const s = slots.find(s => s.it === it); lift(s, true); const [p, q, r] = s.packs; show({ p: 'out', it });
    for (const [o, sp] of springs) { sp.p = sp.v = 0; if (o !== s) { if (o.up) lift(o, false); if (!o.packs) continue; } const f = o.packs[0]; f.position.set(o.x, o.y, Z0); f.rotation.set(0, 0, 0); f.scale.setScalar(1); }
    // 1. 고른 상품으로 다가간다. 뒤에서 밀려 나온 상자가 선반 끝에서 기우뚱한다
    sound('motor'); cur.fx = s.x; cur.fy = s.y + .3;
    await Promise.all([
      tween(620, t => { const u = Math.min(1, t / .78), w = Math.max(0, (t - .78) / .22); p.position.z = Z0 + u * .25 + w * .03; p.rotation.x = w * w * .3; q.position.z = Z0 - GAP + u * GAP; r.position.z = Z0 - GAP * 2 + u * GAP; }, t => t),
      tween(620, t => { cur.k = t * .84; }),
    ]);
    // 2. 떨어진다. 카메라가 따라 내려가고, 바닥에서 튄다
    const bottom = y0 + .03, fall = Math.max(0, s.y - bottom), fy = cur.fy, lie = t => { p.rotation.z = -t * 1.5708; p.position.x = s.x - .31 * Math.sin(t * 1.5708); }; let hit = false;
    await tween(240 + fall * 70, t => { p.position.y = s.y - (fall - .25) * t * t; p.position.z = Z0 + .28 - .1 * t; p.rotation.x = .3 * (1 - t); lie(t); cur.fy = fy + (1.05 - fy) * t * t; if (t > .95 && !hit) { hit = true; sound('thud'); } }, t => t);
    const yb = p.position.y;
    await tween(300, t => { const b = t < .62 ? Math.sin(t / .62 * Math.PI) * .12 : Math.sin((t - .62) / .38 * Math.PI) * .03; p.position.y = yb + b; p.rotation.z = -1.5708 - Math.sin(t * Math.PI) * .12; cur.shake = Math.sin(t * 40) * .035 * (1 - t) ** 2; }, t => t); cur.shake = 0;
    // 3. 바닥의 벨트가 상자를 오른쪽 꺼내는 곳으로 옮긴다
    const x1 = p.position.x, f1 = cur.fx; sound('motor');
    await tween(460, t => { p.position.x = x1 + (cx - .31 - x1) * t; p.position.z = Z0 + .18 - .1 * t; cur.fx = f1 + (cx - f1) * t; });
    // 4. 문이 열리고 상자가 튀어나온다. 자판기는 아래로 빠져서 화면에 상자만 남는다
    p.castShadow = false; sound('flap'); aimCam(); cam.updateMatrixWorld(); S.attach(p);
    const from = p.position.clone(), rz = p.rotation.z, dir = new THREE.Vector3(), to = new THREE.Vector3(0, 1 - vh / H, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(4.8).add(cam.position); to.y -= .56;
    const yaw = Math.atan2(cam.position.x - to.x, cam.position.z - to.z) + REST;
    await Promise.all([
      tween(200, t => { flap.rotation.x = -t * 1.45; }, ease),
      tween(780, t => {
        const a = Math.min(1, t / .3), b = Math.max(0, (t - .22) / .78), e = 1 - (1 - b) ** 3 * Math.cos(b * 2.2);
        dir.set(from.x, from.y + ease(a) * .06, from.z + ease(a) * 1.1); p.position.lerpVectors(dir, to, e);
        p.rotation.set(0, (Math.PI * 2 + yaw) * ease(b), rz * (1 - ease(Math.min(1, b * 1.6)))); p.scale.setScalar(1 + e * .8);
      }, t => t),
      tween(600, t => { const u = Math.max(0, (t - .3) / .7); root.position.y = -9 * u ** 2.4; }, t => t),
    ]);
    // 여기서부터는 화면 쪽의 2D 캔버스가 이어받아 섹션의 제자리까지 날아간다
    aimCam(); cam.updateMatrixWorld(); const px = v => { v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }, k = p.scale.x;
    const [ax, ay] = px(p.position.clone().add(new THREE.Vector3(0, .31 * k, 0))), [, by] = px(p.position.clone().add(new THREE.Vector3(0, .81 * k, 0)));
    await new Promise(ok => { landed = ok; send({ t: 'handoff', x: ax, y: ay, size: Math.abs(ay - by) / .5 * VIEW }); }); landed = null;
    // 제자리로
    for (const [i, o] of [q, r, p].entries()) { o.position.set(s.x, s.y, Z0 - i * GAP); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
    root.add(p); root.position.y = 0; s.packs = [q, r, p]; p.castShadow = true; lift(s, false); flap.rotation.x = 0; cur.k = 0; aim.x = aim.y = cur.x = cur.y = 0; busy = false; fast = false; pace = .7; size(); show({ p: 'home' }); aimCam(); R.render(S, cam); send({ t: 'done' });
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); send({ t: 'off' }); });
  canvas.addEventListener('webglcontextrestored', () => { lights(S, R); R.shadowMap.needsUpdate = true; aimCam(); R.render(S, cam); shown().then(() => { poke(); send({ t: 'on' }); }); });
  // 그린 장이 실제로 화면에 올라갈 때까지 기다린다. 먼저 알리면 정지 그림이 사라지고 빈 화면이 잠깐 보인다
  const beat = () => new Promise(f => requestAnimationFrame(f)), shown = async () => { const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); await beat(); await beat(); };
  // 셰이더를 미리 준비한 뒤 첫 장을 그리고, 그제야 정지 그림과 바꾼다
  size(); await R.compileAsync(S, cam).catch(() => {}); aimCam(); R.render(S, cam); await shown(); ready = true; poke(); send({ t: 'on' });
  // 정지 그림에서 누른 자리를 알아보는 데 쓴다(build.mjs --capture). 상자 앞면, 바닥, 터치 화면의 [왼쪽, 위, 오른쪽, 아래]
  input.spots = () => { const px = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }, area = (x0, y0, x1, y1, z) => { const p = [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].map(q => px(...q, z)), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    return { ...Object.fromEntries(slots.map(s => [s.it.id, area(s.x - .25, s.y, s.x + .25, s.y + .62, Z0 + .1)])), floor: area(wx - .5, y0 + .03, wx + .5, y0 + .53, Z0 + .1), any: area(cx - TW / 2 + .08, ty - TH / 2 + .09, cx + TW / 2 - .08, ty - TH / 2 + .45, z + .075) }; };
  return input;
}

// 섹션에 놓이는 상품 한 장을 그려서 그림으로 돌려준다. 언제 그릴지는 shelf.js가 정한다
export function createPainter(cv) {
  const R = makeRenderer(cv), S = new THREE.Scene(); lights(S, R, .8);
  const k = new THREE.DirectionalLight('#fff', 1.5); k.position.set(-2, 3, 4); S.add(k);
  const cam = new THREE.PerspectiveCamera(22, 1, .1, 20), hold = new THREE.Group(); S.add(hold); cam.position.set(0, 0, DIST); cam.lookAt(0, 0, 0); R.setPixelRatio(1); let N = 0; const packs = new Map();
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => lights(S, R, .8));
  return ({ id, rx, ry, word, n }) => {
    if (n !== N) R.setSize(N = n, n, false); let p = packs.get(id); if (!p) packs.set(id, p = makePack(items.find(i => i.id === id)));
    if (word !== p.word) p.userData.face(p.word = word); hold.clear(); hold.add(p); p.position.y = -.31; hold.rotation.set(rx, ry, 0); R.render(S, cam);
    return cv.transferToImageBitmap ? cv.transferToImageBitmap() : createImageBitmap(cv);
  };
}
