// node giro.js <dirección del sitio> <salida.png>   Después: conviértela a img/modo-giro.webp
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto(process.argv[2] + '/modo/herramientas/giro.html'); await p.waitForFunction('window.hoja', { timeout: 55000 }); fs.writeFileSync(process.argv[3], Buffer.from((await p.evaluate('window.hoja')).split(',')[1], 'base64')); await b.close(); })();
