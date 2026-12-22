// Minimal headless-browser driver over the Chrome DevTools Protocol.
// No dependencies: needs Node 22+ (global WebSocket) and an installed Chrome, Edge, or Chromium.
// Identical copies live in every skill that renders pages; tests/tools.test.mjs enforces that.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function findBrowser(env = process.env) {
  const candidates = [env.CHROME_PATH];
  if (process.platform === 'win32') {
    for (const base of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]) {
      if (!base) continue;
      candidates.push(join(base, 'Google/Chrome/Application/chrome.exe'), join(base, 'Microsoft/Edge/Application/msedge.exe'), join(base, 'Chromium/Application/chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    for (const base of ['/Applications', join(homedir(), 'Applications')]) {
      candidates.push(join(base, 'Google Chrome.app/Contents/MacOS/Google Chrome'), join(base, 'Chromium.app/Contents/MacOS/Chromium'), join(base, 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge'));
    }
  } else {
    for (const dir of (env.PATH || '').split(delimiter)) {
      for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) candidates.push(join(dir, name));
    }
  }
  return candidates.find(path => path && existsSync(path)) || null;
}

// Accept http(s) and file URLs, bare localhost addresses, and paths to local HTML files.
export function toUrl(target) {
  if (/^(https?|file|data):/i.test(target)) return target;
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(target)) return `http://${target}`;
  const path = resolve(target);
  if (!existsSync(path)) throw new Error(`Not a URL or an existing file: ${target}`);
  return pathToFileURL(path).href;
}

export const sleep = ms => new Promise(done => setTimeout(done, ms));

function connect(url) {
  return new Promise((ready, failed) => {
    const socket = new WebSocket(url);
    const pending = new Map(), listeners = new Set();
    let nextId = 0;
    const abandon = reason => {
      for (const { reject } of pending.values()) reject(new Error(reason));
      pending.clear();
    };
    socket.addEventListener('open', () => ready({
      send(method, params = {}, sessionId) {
        return new Promise((resolve, reject) => {
          const id = ++nextId;
          pending.set(id, { resolve, reject, method });
          socket.send(JSON.stringify({ id, method, params, sessionId }));
        });
      },
      on(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      close() { socket.close(); },
    }));
    socket.addEventListener('error', () => failed(new Error('Could not connect to the browser')));
    socket.addEventListener('close', () => abandon('The browser closed the connection'));
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id === undefined) { for (const listener of listeners) listener(message); return; }
      const call = pending.get(message.id);
      pending.delete(message.id);
      if (!call) return;
      if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
      else call.resolve(message.result);
    });
  });
}

export async function launch({ timeout = 20000 } = {}) {
  if (typeof WebSocket === 'undefined') throw new Error('Node 22 or newer is required (global WebSocket is missing).');
  const binary = findBrowser();
  if (!binary) throw new Error('No Chrome, Edge, or Chromium found. Set CHROME_PATH to a browser executable.');
  const profile = mkdtempSync(join(tmpdir(), 'skill-browser-'));
  const extra = (process.env.CHROME_FLAGS || '').split(/\s+/).filter(Boolean);
  const child = spawn(binary, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
    '--hide-scrollbars', '--mute-audio', ...extra, 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  let spawnError = null, exited = false;
  const gone = new Promise(done => {
    child.on('error', error => { spawnError = error; exited = true; done(); });
    child.on('exit', () => { exited = true; done(); });
  });
  const removeProfile = async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try { rmSync(profile, { recursive: true, force: true }); return; } catch { await sleep(200); }
    }
  };
  let connection;
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    const deadline = Date.now() + timeout;
    let address = '';
    while (!address) {
      if (exited) throw new Error(`The browser exited during startup${spawnError ? `: ${spawnError.message}` : ''}. In a container, CHROME_FLAGS=--no-sandbox may be needed.`);
      if (Date.now() > deadline) throw new Error('The browser did not start in time.');
      if (existsSync(portFile)) {
        const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
        if (port && path) address = `ws://127.0.0.1:${port}${path.trim()}`;
      }
      if (!address) await sleep(50);
    }
    connection = await connect(address);
  } catch (error) {
    child.kill();
    await Promise.race([gone, sleep(2000)]);
    await removeProfile();
    throw error;
  }
  return {
    binary,
    newPage: options => openPage(connection, options),
    async close() {
      try { await Promise.race([connection.send('Browser.close'), sleep(2000)]); } catch { /* already closing */ }
      connection.close();
      await Promise.race([gone, sleep(3000)]);
      if (!exited) child.kill();
      await removeProfile();
    },
  };
}

async function openPage(connection, { width = 1280, height = 800, dark = false, reducedMotion = false, touch = false } = {}) {
  const { targetId } = await connection.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await connection.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => connection.send(method, params, sessionId);
  const problems = [], waiters = new Map();
  connection.on(message => {
    if (message.sessionId !== sessionId) return;
    const { method, params } = message;
    if (method === 'Runtime.exceptionThrown') problems.push(`exception: ${params.exceptionDetails.exception?.description?.split('\n')[0] || params.exceptionDetails.text}`);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.push(`console.error: ${params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 200)}`);
    if (method === 'Network.responseReceived' && params.response.status >= 400 && !/favicon/.test(params.response.url)) problems.push(`HTTP ${params.response.status}: ${params.response.url.slice(0, 160)}`);
    if (method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
    for (const done of waiters.get(method) || []) done(params);
    waiters.delete(method);
  });
  const once = (method, timeout) => new Promise(done => {
    waiters.set(method, [...(waiters.get(method) || []), done]);
    setTimeout(done, timeout).unref();
  });
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Network.enable')]);
  const page = {
    send, problems,
    async resize(w, h = height) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    },
    async media({ dark: d = dark, reducedMotion: r = reducedMotion } = {}) {
      await send('Emulation.setEmulatedMedia', { features: [
        { name: 'prefers-color-scheme', value: d ? 'dark' : 'light' },
        { name: 'prefers-reduced-motion', value: r ? 'reduce' : 'no-preference' },
      ] });
    },
    async goto(url, { settle = 300, timeout = 20000 } = {}) {
      const loaded = once('Page.loadEventFired', timeout);
      const result = await send('Page.navigate', { url });
      if (result.errorText) throw new Error(`Could not open ${url}: ${result.errorText}`);
      await loaded;
      await page.evaluate('document.fonts ? document.fonts.ready.then(() => true) : true');
      await sleep(settle);
    },
    async evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    },
    async screenshot({ fullPage = false, maxHeight = 6000 } = {}) {
      const params = { format: 'png' };
      if (fullPage) {
        const { cssContentSize } = await send('Page.getLayoutMetrics');
        params.captureBeyondViewport = true;
        params.clip = { x: 0, y: 0, width: Math.ceil(cssContentSize.width), height: Math.min(maxHeight, Math.ceil(cssContentSize.height)), scale: 1 };
      }
      const { data } = await send('Page.captureScreenshot', params);
      return Buffer.from(data, 'base64');
    },
    async press(key) {
      const codes = { Tab: 9, Enter: 13, Escape: 27, ' ': 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
      const event = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: codes[key] ?? 0 };
      if (key === 'Enter') event.text = '\r';
      if (key === ' ') event.text = ' ';
      await send('Input.dispatchKeyEvent', { type: event.text ? 'keyDown' : 'rawKeyDown', ...event });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
    },
    async click(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    close: () => connection.send('Target.closeTarget', { targetId }),
  };
  await page.resize(width, height);
  await page.media();
  return page;
}
