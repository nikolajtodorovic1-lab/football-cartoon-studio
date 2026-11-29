// node dev/snap.cjs <html> <out.png> [arg]   (dev helper: screenshot a test page)
const { chromium } = require(require('path').resolve(__dirname, '../../kit/node_modules/playwright'));
const path = require('path');
(async () => {
const [html, out, arg] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.log('[err]', e.message)); p.on('console', m => console.log('[page]', m.text()));
await p.goto(require('url').pathToFileURL(path.resolve(html)).href);
await p.evaluate(a => window.drawSheet(a), arg || '');
await p.screenshot({ path: out });
await b.close();
})();
