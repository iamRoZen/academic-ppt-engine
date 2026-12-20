// Portable Chromium locator. Prefer CHROME_PATH; otherwise try Playwright's expected executable,
// then discover an installed Chromium/headless-shell under common Playwright browser caches.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

function findExecutable(root, depth = 0) {
  if (!root || depth > 5 || !fs.existsSync(root)) return null;
  let entries;
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return null; }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const full = path.join(root, e.name);
    if (/^chromium/i.test(e.name)) {
      const candidates = [
        'chrome-win64/chrome.exe', 'chrome-win/chrome.exe',
        'chrome-headless-shell-win64/chrome-headless-shell.exe', 'chrome-headless-shell-win/chrome-headless-shell.exe',
        'chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell',
        'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium',
      ];
      for (const rel of candidates) {
        const exe = path.join(full, ...rel.split('/'));
        if (fs.existsSync(exe)) return exe;
      }
    }
    const nested = findExecutable(full, depth + 1);
    if (nested) return nested;
  }
  return null;
}

export function findChromium() {
  if (process.env.CHROME_PATH) {
    if (!fs.existsSync(process.env.CHROME_PATH)) throw new Error(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
    return process.env.CHROME_PATH;
  }
  const expected = chromium.executablePath();
  if (expected && fs.existsSync(expected)) return expected;
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright'),
    path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter(Boolean);
  for (const root of roots) {
    const exe = findExecutable(root);
    if (exe) return exe;
  }
  throw new Error('No Chromium executable found. Install Chromium for Playwright or set CHROME_PATH to an existing Chrome/Chromium/headless-shell executable.');
}
