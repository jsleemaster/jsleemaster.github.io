// 자판기를 그리는 쪽. 보통은 워커에서 돌아 화면을 멈추지 않는다. 워커에서 WebGL을 못 쓰는 브라우저에서는
// 같은 코드를 화면 쪽에서 불러 attach에 MessageChannel의 한쪽 끝을 넘긴다.
import { createMachine, createPainter } from './scene.js';
import { mk } from './packs.js';

export function attach(port, own) {
  let input = null, paint = null; const send = (m, move = []) => port.postMessage(m, move);
  port.onmessage = async ({ data: m }) => {
    try {
      if (m.t === 'init') {
        await Promise.all((m.fonts || []).map(async ([src, unicodeRange]) => { const f = new FontFace('Pretendard Variable', src, { weight: '500 850', unicodeRange }); self.fonts.add(f); await f.load().catch(() => {}); }));
        input = await createMachine(m.canvas || own, send, m.area);
      } else if (m.t === 'paint') { paint ||= createPainter(mk(1, 1)); const map = await paint(m); send({ t: 'painted', id: m.id, map }, [map]); }
      else input?.[m.t]?.(m);
    } catch (e) { console.error(e); if (m.t === 'init') send({ t: 'fail' }); }
  };
}
if (typeof document === 'undefined') { attach(self); let ok = false; try { const g = new OffscreenCanvas(1, 1).getContext('webgl2'); ok = !!g && !!self.requestAnimationFrame; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} self.postMessage({ t: 'hello', ok }); }
