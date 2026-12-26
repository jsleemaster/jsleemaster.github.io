// 상품 상자와 아이콘. 상자는 모두 같은 크기, 아이콘은 같은 굵기의 선 그림 한 벌이다
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
// 워커에는 document가 없다
export const mk = (w, h) => typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const F = '"Pretendard Variable", sans-serif';
// 200칸, 선 굵기 15, 둥근 끝, 한 가지 색
const P = {
  luluat: 'M100 22C58 22 40 56 40 92c0 46 28 86 60 86s60-40 60-86c0-36-18-70-60-70ZM76 92v6M124 92v6M80 134c12 11 28 11 40 0',
  migrate: 'M28 70h132M128 36l34 34-34 34M172 134H40M72 100l-34 34 34 34',
  spec: 'M50 22h70l34 34v122H50ZM118 24v36h34M76 96h52M76 126h52M76 154h28',
  nova: 'M100 28a72 72 0 1 0 72 72h-72ZM124 22a56 56 0 0 1 54 54h-54Z',
  evpay: 'M112 20 46 112h46l-8 68 70-96h-48Z',
  sticker: 'M34 34h132v84l-48 48H34ZM166 118h-48v48M74 78v4M118 78v4M74 108c10 9 26 9 36 0',
  gate: 'M100 22c34 44 54 68 54 96a54 54 0 0 1-108 0c0-28 20-52 54-96ZM100 146c-16 0-28-10-28-26',
  ifa: 'M24 60h152v26a15 15 0 0 0 0 30v26H24v-26a15 15 0 0 0 0-30ZM122 62v12M122 94v12M122 126v14',
  resort: 'M22 66c26-24 52-24 78 0s52 24 78 0M22 106c26-24 52-24 78 0s52 24 78 0M22 146c26-24 52-24 78 0s52 24 78 0',
  therapy: 'M32 44h136v128H32ZM32 84h136M70 24v36M130 24v36M74 128l18 18 34-34',
  momu: 'M80 176V24l74 34-74 36M44 176h112',
  style: 'M44 66h96v62a44 44 0 0 1-44 44h-8a44 44 0 0 1-44-44ZM140 82h12a22 22 0 0 1 0 46h-14M76 24v16M108 24v16',
  cltree: 'M28 30h60v36H28ZM112 84h60v36h-60ZM112 142h60v36h-60ZM56 68v92h54M56 102h54',
  pangpang: 'M30 78h140v96H30ZM22 48h156v30H22ZM100 48v126M100 46C84 14 52 20 60 46M100 46c16-32 48-26 40 0',
  drink: 'M48 26h104l-14 150H62ZM56 92c30-18 58 18 88 0',
  myeongdang: 'M160 124A72 72 0 1 1 84 32a58 58 0 0 0 76 92ZM144 34v28M130 48h28',
  halrae: 'M100 26a74 74 0 1 0 .1 0ZM100 60v80M78 82c0-28 44-28 44 0 0 20-44 18-44 38 0 26 44 26 44 0',
  wiki: 'M26 36h148v100H92l-38 34v-34H26ZM66 86v2M100 86v2M134 86v2',
};
export function icon(c, id, x, y, s, col, lw = 15) { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 200, s / 200); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(P[id])); c.restore(); }
export const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const BOX = { w: .5, h: .62, d: .2 };
// 옆면도 앞면 그림의 바탕색 자리를 읽게 해서, 상자 하나를 재질 하나로 한 번에 그린다
export function packGeometry(seg, spot = [.04, .5], cell = [0, 0, 1, 1]) {
  const g = new RoundedBoxGeometry(BOX.w, BOX.h, BOX.d, seg, .01), uv = g.attributes.uv, face = new Uint8Array(uv.count);
  g.groups.forEach(r => face.fill(r.materialIndex, r.start, r.start + r.count)); g.clearGroups();
  for (let i = 0; i < uv.count; i++) { const f = face[i] > 3, u = f ? uv.getX(i) : spot[0], v = f ? uv.getY(i) : spot[1]; uv.setXY(i, cell[0] + u * cell[2], cell[1] + v * cell[3]); }
  return g.translate(0, BOX.h / 2, 0);
}
export const packMaterial = map => new THREE.MeshStandardMaterial({ map, roughness: .47 });
let geo;
export function front(c, it, W, H, word) {
  c.fillStyle = it.bg; c.fillRect(0, 0, W, H); if (it.band) { c.fillStyle = it.band; c.fillRect(0, H * .84, W, H * .16); }
  if (word) { c.fillStyle = it.fg; c.font = `850 ${W * .4}px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, W / 2, H * .5); } else icon(c, it.id, W / 2, H * (it.band ? .42 : .5), W * .62, it.fg);
}
export function makePack(it) {
  const cn = mk(480, 595), c = cn.getContext('2d'); front(c, it, 480, 595); const map = tex(cn);
  const o = new THREE.Mesh(geo ||= packGeometry(3), packMaterial(map)); o.castShadow = o.receiveShadow = true;
  o.userData = { item: it, face(w) { front(c, it, 480, 595, w); map.needsUpdate = true; } }; return o;
}
export const canvasTexture = (w, h, draw) => { const cn = mk(w, h), x = cn.getContext('2d'); x.save(); draw(x, w, h); const t = tex(cn); t.redraw = () => { x.restore(); x.save(); x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; }; return t; };
