// portfolio/ 를 만든다.  node build.mjs            글, 스타일, 코드만 바꿨을 때
//                        node build.mjs --capture  자판기나 상품 그림이 바뀌었을 때(정지 그림을 다시 찍는다)
import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module';
import { build } from 'esbuild'; import sharp from 'sharp'; import subset from 'subset-font';
import { html } from './content.mjs'; import { items, rows } from './items.js';
const here = new URL('.', import.meta.url).pathname, out = path.resolve(here, process.env.OUT || '../portfolio') + '/', cap = here + 'capture/';
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) fs.rmSync(out + f, { recursive: true });

// 글꼴: 쓰는 글자만 남긴다. 첫 화면 글자는 HTML에 넣고, 자판기에 그릴 글자와 나머지는 따로 받는다
const ttf = fs.readFileSync(here + 'node_modules/pretendard/dist/public/variable/PretendardVariable.ttf'), uniq = s => [...new Set(s)].filter(c => c >= ' ').sort().join('');
const hero = html.slice(html.indexOf('<nav'), html.indexOf('id="list"')).replace(/<[^>]+>/g, ''), ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const js = ['main', 'scene', 'shelf', 'demos'].map(f => fs.readFileSync(here + f + '.js', 'utf8').replace(/^\s*\/\/.*$/gm, '')).join('');
const head = uniq(hero + '랜덤으로뽑기처음으로하나더소리끄켜이프로젝트 '), core = uniq(ascii + items.map(i => i.label + i.line).join('') + rows.map(r => r.name).join('') + '처음으로나오는중뽑기랜덤으로꺼내는곳카드이순명할래말래하나더이프로젝트소리끄켜').split('').filter(c => !head.includes(c)).join(''), rest = uniq(html.replace(/<[^>]+>/g, '') + js).split('').filter(c => !(head + core).includes(c)).join('');
const hex = n => n.toString(16), range = s => { const l = []; for (const c of [...s].map(c => c.codePointAt(0))) l.at(-1)?.[1] === c - 1 ? l.at(-1)[1] = c : l.push([c, c]); return l.map(([a, b]) => `U+${hex(a)}${a === b ? '' : '-' + hex(b)}`).join(','); };
const fonts = [['head', head], ['core', core], ['rest', rest]], bin = {}; for (const [n, t] of fonts) fs.writeFileSync(`${out}font-${n}.woff2`, bin[n] = await subset(ttf, t, { targetFormat: 'woff2', variationAxes: { wght: { min: 500, max: 850 } } })); fs.rmSync(out + 'font-head.woff2');
const faces = fonts.map(([n, t]) => `@font-face{font-family:"Pretendard Variable";font-weight:500 850;font-display:swap;src:url(${n === 'head' ? 'data:font/woff2;base64,' + bin.head.toString('base64') : `font-${n}.woff2`}) format("woff2");unicode-range:${range(t)}}`).join('');

// 화면 캡처는 WebP로 줄인다. 눌러서 크게 보니 크기는 그대로 둔다
for (const f of fs.readdirSync(here + 'img')) await sharp(here + 'img/' + f).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(out + f.replace(/\.\w+$/, '.webp'));
for (const f of fs.readdirSync(here + 'static')) fs.copyFileSync(here + 'static/' + f, out + f);

const opt = { bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16.4'], legalComments: 'none' };
const css = (await build({ stdin: { contents: faces + fs.readFileSync(here + 'style.css', 'utf8'), loader: 'css' }, bundle: false, minify: true, write: false, target: ['safari16.4'] })).outputFiles[0].text.trim();

if (process.argv.includes('--capture')) await capture();
const size = {}; for (const f of fs.readdirSync(cap).filter(f => !f.endsWith('.json'))) { fs.copyFileSync(cap + f, out + f); const m = await sharp(cap + f).metadata(); size[f] = [m.width, m.height]; }

// 자판기를 그리는 코드는 워커로 따로 묶고, 그 파일 이름을 main.js에 넣는다
const st = await build({ ...opt, entryPoints: [here + 'stage.js'], outdir: out, entryNames: '[name]-[hash]', metafile: true }), stage = path.basename(Object.keys(st.metafile.outputs)[0]);
const r = await build({ ...opt, define: { STAGE: JSON.stringify(stage) }, entryPoints: [here + 'main.js'], outdir: out, splitting: true, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', metafile: true });
const files = Object.entries(r.metafile.outputs), entry = files.find(([, o]) => o.entryPoint?.endsWith('main.js')), pre = entry[1].imports.filter(i => i.kind === 'import-statement').map(i => path.basename(i.path));
let t = html.replace('<script type="module" src="main.js"></script>\n', '').replace('</head>', `<script type="module" src="${path.basename(entry[0])}"></script>\n${pre.map(p => `<link rel="modulepreload" href="${p}">\n`).join('')}</head>`);
const [ww, wh] = size['poster-wide.webp'], [nw, nh] = size['poster.webp'];
t = t.replace('{{css}}', () => css).replaceAll('{{ww}}', ww).replaceAll('{{wh}}', wh).replace('{{nw}}', nw).replace('{{nh}}', nh);
fs.writeFileSync(out + 'index.html', t); if (/\{\{/.test(t)) throw new Error('채우지 못한 자리가 있다');
for (const f of fs.readdirSync(out).filter(f => /js$|html$|woff2$|poster/.test(f))) console.log(f, fs.statSync(out + f).size);

// 실제 장면을 투명 배경으로 찍어 정지 그림을 만든다. 첫 화면 그림 두 장과 상품 그림 18장
async function capture() {
  const { chromium } = createRequire(import.meta.url)('playwright'), tmp = fs.mkdtempSync('/tmp/cap-');
  await build({ ...opt, entryPoints: { s: here + 'scene.js', i: here + 'items.js' }, outdir: tmp }); fs.copyFileSync(out + 'font-core.woff2', tmp + '/font-core.woff2');
  fs.writeFileSync(tmp + '/index.html', `<!DOCTYPE html><style>${faces}html,body{margin:0;background:none}#m{position:absolute;inset:0;width:100%;height:100%}</style><canvas id="m"></canvas>`);
  const T = { html: 'text/html', js: 'text/javascript', woff2: 'font/woff2' }, srv = http.createServer((q, s) => { const f = tmp + (q.url === '/' ? '/index.html' : q.url); if (!fs.existsSync(f)) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': T[f.split('.').pop()] }); s.end(fs.readFileSync(f)); }).listen(0), U = `http://localhost:${srv.address().port}/`;
  fs.mkdirSync(cap, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // [파일, 화면 폭, 높이, 배율, 자를 가로 중심, 자를 폭]  중심과 비율은 scene.js의 size와 같아야 한다
  const spots = {};
  for (const [f, w, h, d, cx, cw] of [['poster', 600, 500, 2, 300, 500], ['poster-wide', 1800, 900, 1.5, 1323, 900]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); await p.goto(U);
    await p.evaluate(async () => { await document.fonts.load('700 40px "Pretendard Variable"', '이순명Product'); const { createMachine } = await import('./s.js'); window.spots = (await createMachine(document.querySelector('#m'), () => {}, { W: innerWidth, H: innerHeight, x: 0, y: 0, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, wide: innerWidth > 640 })).spots(); }); await p.waitForTimeout(700);
    const sp = await p.evaluate(() => window.spots); spots[f === 'poster' ? 'tall' : 'wide'] = Object.fromEntries(Object.entries(sp).map(([k, [a, b, c, e]]) => [k, [(a - cx + cw / 2) / cw, b / h, (c - cx + cw / 2) / cw, e / h].map(v => +v.toFixed(4))]));
    const png = await p.screenshot({ omitBackground: true, clip: { x: cx - cw / 2, y: 0, width: cw, height: h } }); await sharp(png).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${cap}${f}.webp`); await sharp(png).avif({ quality: 62, effort: 7 }).toFile(`${cap}${f}.avif`); await p.close();
  }
  fs.writeFileSync(cap + 'spots.json', JSON.stringify(spots));
  const p = await b.newPage({ viewport: { width: 1000, height: 800 } }); await p.goto(U);
  const urls = await p.evaluate(async () => { const { createPainter } = await import('./s.js'), { items } = await import('./i.js'), c = document.createElement('canvas'), paint = createPainter(c); return items.map(i => { paint({ id: i.id, rx: .06, ry: -.45, n: 480 }); return [i.id, c.toDataURL()]; }); });
  for (const [id, u] of urls) await sharp(Buffer.from(u.split(',')[1], 'base64')).resize(400).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${cap}pack-${id}.webp`);
  await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true });
}
