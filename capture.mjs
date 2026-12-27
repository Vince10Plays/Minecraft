import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
if (!url || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.');
let parsed;
try { parsed = new URL(url); } catch { throw new Error(`Invalid CAPTURE_URL: ${url}`); }
mkdirSync(output, { recursive: true });
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
let config;
try { config = JSON.parse(readFileSync(configPath, 'utf8')); }
catch (error) { console.error(`Cannot read browser config: ${error.message}`); process.exit(75); }
if (process.platform === 'linux' && !process.env.DISPLAY) {
  try { process.env.DISPLAY = `:${readFileSync(join(runtime, 'display'), 'utf8').trim()}`; }
  catch (error) { console.error(`Cannot read browser display config: ${error.message}`); process.exit(75); }
}
const transient = error => Object.assign(error, { exitCode: 75 });
let browser;
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error); });
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(error => { throw transient(error); });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === parsed.origin) errors.push(`HTTP ${response.status()} ${response.url()}`);
    });
    let response;
    try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }); }
    catch (error) { throw transient(error); }
    if (!response?.ok()) {
      const status = response?.status();
      throw Object.assign(new Error(`Preview navigation returned HTTP ${status ?? 'no response'}`), { exitCode: !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1 });
    }
    await page.locator('canvas#game').waitFor({ state: 'visible' }).catch(error => { throw Object.assign(new Error(`Game canvas did not render: ${error.message}`), { exitCode: 1 }); });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('canvas#game');
      if (!canvas || canvas.width < 2 || canvas.height < 2) return false;
      const c = canvas.getContext('2d');
      if (!c) return false;
      const { data } = c.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1);
      return data[3] > 0;
    }, null, { timeout: 30000 }).catch(error => { throw Object.assign(new Error(`Game canvas stayed blank: ${error.message}`), { exitCode: 1 }); });
    const play = page.locator('#resume');
    if (await play.isVisible().catch(() => false)) await play.click().catch(() => {});
    await page.waitForTimeout(1000);
    if (errors.length) throw Object.assign(new Error(`Page rendering error: ${errors.join('; ')}`), { exitCode: 1 });
    await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 }).catch(error => {
      throw Object.assign(error, { exitCode: error.name === 'TimeoutError' || !browser.isConnected() ? 75 : 1 });
    });
    await page.close();
    console.log(`Saved ${join(output, `final-${name}.png`)} (${width}x${height})`);
  }
} catch (error) {
  console.error(error);
  process.exitCode = error.exitCode ?? (error.name === 'TimeoutError' ? 75 : 1);
} finally {
  await browser?.close().catch(error => { console.error(error); process.exitCode ||= 75; });
}
