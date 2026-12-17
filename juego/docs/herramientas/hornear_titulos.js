const { chromium } = require('playwright'); const fs = require('fs');
const filt = fs.readFileSync('proj/cielo-rojo-3d/motor/pagina.tpl.html', 'utf8').match(/<filter id="crack"[\s\S]*?<\/filter>/)[0];
const html = (inner, fs_) => `<!doctype html><meta charset=utf-8><style>@font-face{font-family:'RY Anton';src:url(http://localhost:8123/proj/cielo-rojo-3d/assets/fonts/anton-latin-400-normal.woff2)}
html,body{margin:0;background:transparent}#t{display:inline-block;padding:30px 36px;font:400 ${fs_}px/.95 'RY Anton';text-transform:uppercase;letter-spacing:.015em;white-space:nowrap;color:#ece6d6;filter:url(#crack) drop-shadow(0 6px 10px rgba(0,0,0,.75))}
#t i{font-style:normal;color:#e0231f}#t b{font-weight:400;color:#e0231f}#t div{display:block}</style><svg width=0 height=0 style="position:absolute">${filt}</svg><div id=t>${inner}</div>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ deviceScaleFactor: 2, viewport: { width: 1400, height: 700 } }); const p = await ctx.newPage();
  const jobs = [['titulo', '<i>R</i>EFUGIO <b>YA</b>', 200], ['logo', '<div>REFUGIO</div><div><b>YA</b></div>', 128], ['logo_ajustes', 'REFUGIO <b>YA</b>', 72]];
  const out = {};
  for (const [n, inner, f] of jobs) {
    require('fs').writeFileSync('test/bake_tmp.html', html(inner, f).replace('http://localhost:8123/proj/cielo-rojo-3d/assets/fonts/','../proj/cielo-rojo-3d/assets/fonts/')); await p.goto('http://localhost:8123/test/bake_tmp.html'); await p.evaluate(() => document.fonts.load("200px 'RY Anton'")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    const el = await p.$('#t'); const bb = await el.boundingBox();
    await el.screenshot({ path: `test/${n}.png`, omitBackground: true });
    out[n] = { w: bb.width, h: bb.height, f };
  }
  console.log(JSON.stringify(out)); await b.close();
})();
