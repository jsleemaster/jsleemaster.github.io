// 섹션마다 놓인 상품. 처음에는 미리 그려 둔 그림을 보여 주고, 움직이면 그리는 쪽에서 받은 그림으로 이어 간다. 끌면 돌아간다
import { items } from './items.js';
const REST = -.45;
export function createShelf(nodes, port, still) {
  const N = innerWidth < 700 ? 400 : 480;
  const list = [...nodes].map(node => ({ node, id: node.dataset.pack, c: null, ry: REST, rx: .06, v: 0, on: false, dirty: false, wait: false, drag: null, last: 0 }));
  let raf = 0; const poke = () => { raf ||= requestAnimationFrame(loop); };
  // 화면에서 멀어지면 캔버스 메모리를 돌려주고 그림으로 돌아간다
  const see = new IntersectionObserver(es => es.forEach(e => { const o = list.find(o => o.node === e.target); o.on = e.isIntersecting; if (o.on) o.last = e.boundingClientRect.top; else if (o.c && !o.word) { o.c = null; o.ry = REST; o.v = 0; o.node.classList.remove('live'); o.node.width = o.node.height = 1; } }), { rootMargin: '200px' });
  for (const o of list) {
    see.observe(o.node);
    o.node.addEventListener('pointerdown', e => { o.drag = e.clientX; o.node.setPointerCapture(e.pointerId); });
    o.node.addEventListener('pointermove', e => { if (o.drag == null) return; o.v = (e.clientX - o.drag) * .011; o.ry += o.v; o.drag = e.clientX; o.dirty = true; poke(); });
    o.node.addEventListener('face', e => { o.word = e.detail; o.dirty = true; poke(); });
    const up = () => { o.drag = null; poke(); }; o.node.addEventListener('pointerup', up); o.node.addEventListener('pointercancel', up);
  }
  const ask = o => port.postMessage({ t: 'paint', id: o.id, rx: o.rx, ry: o.ry, word: o.word, n: N });
  function loop() {
    raf = 0; let more = false;
    for (const o of list) {
      if (!o.on) continue;
      const y = o.node.getBoundingClientRect().top; if (!still.matches && Math.abs(y - o.last) > 1) { if (o.drag == null) o.ry += Math.max(-.2, Math.min(.2, (o.last - y) * .0022)); o.dirty = true; } o.last = y;
      if (o.drag == null && Math.abs(o.v) > .002) { o.v *= .94; o.ry += o.v; o.dirty = true; }
      else if (o.drag == null) { const d = Math.atan2(Math.sin(REST - o.ry), Math.cos(REST - o.ry)); if (Math.abs(d) > .004) { o.ry += d * .07; o.dirty = true; } }
      if (!o.dirty) continue; more = true; if (o.wait) continue; o.dirty = false; o.wait = true; ask(o);
    }
    if (more) poke();
  }
  addEventListener('scroll', poke, { passive: true });
  return {
    painted({ id, map }) {
      const o = list.find(o => o.id === id); o.wait = false; if (!o.on) return map.close();
      if (!o.c) { o.node.width = o.node.height = N; o.c = o.node.getContext('2d'); } o.c.clearRect(0, 0, N, N); o.c.drawImage(map, 0, 0); map.close(); o.node.classList.add('live');
    },
    // 뽑힌 상품은 날아온 그림과 같은 각도로 되돌려 놓는다
    rest(id) { const o = list.find(o => o.id === id); o.ry = REST; o.v = 0; o.dirty = true; },
  };
}
