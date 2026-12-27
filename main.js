'use strict';
/* Saa Print Agent – Electron का मुख्य हिस्सा.
   काम: (1) दुकान के कंप्यूटर पर चुपचाप प्रिंट करना (2) उसी खिड़की में दुकानदार का dashboard दिखाना.
   खिड़की बंद करने पर app ट्रे (घड़ी के पास) में चलता रहता है, ताकि प्रिंट न रुके. */
const { app, BrowserWindow, Tray, Menu, ipcMain, safeStorage, Notification, shell, nativeImage, session, dialog, net } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const cfg = require('./src/config');
const { createLogger } = require('./src/log');
const { createStore, createSecret } = require('./src/store');
const { createApi } = require('./src/api');
const pdf = require('./src/pdf');
const { createPrinter } = require('./src/printer');
const { createAgent } = require('./src/agent');

let win = null, tray = null, quitting = false, agent = null, logger = null, printerApi = null, updater = null, updateReady = false;
const hidden = process.argv.includes('--hidden');
const ICON = path.join(__dirname, 'build', 'icon.png');

function showWindow() { if (!win) { createWindow(true); return; } if (win.isMinimized()) { win.restore(); } win.show(); win.focus(); }
function send(ch, payload) { try { if (win && !win.isDestroyed()) { win.webContents.send(ch, payload); } } catch (e) { /* ठीक है */ } }

function createWindow(visible) {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 980, minHeight: 640, show: !!visible, backgroundColor: '#F4F7FB', title: 'Saa Print', icon: ICON, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });          // बंद = ट्रे में छुपना
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//i.test(url)) { shell.openExternal(url); } return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!/^file:/i.test(url)) { e.preventDefault(); } });
}

function createTray() {
  try {
    const img = nativeImage.createFromPath(ICON).resize({ width: 20, height: 20 });
    tray = new Tray(img); tray.setToolTip('Saa Print');
    tray.on('click', showWindow); tray.on('double-click', showWindow);
    updateTray();
  } catch (e) { logger.warn('tray: ' + e.message); }
}
function updateTray() {
  if (!tray) { return; }
  const s = agent ? agent.snapshot() : { status: 'idle', printer: '' };
  const label = s.signedIn === false ? 'Not signed in' : (s.status === 'online' ? 'Online' : s.status === 'offline' ? 'Offline (no internet)' : s.status);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Saa Print', click: showWindow },
    { label: 'Status: ' + label, enabled: false },
    { label: 'Printer: ' + (s.printer || '(default)'), enabled: false },
    { type: 'separator' },
    { label: 'Test print', click: () => { if (agent) { agent.testPrint(); } } },
    { type: 'separator' },
    { label: 'Quit (printing will stop)', click: () => { quitting = true; app.quit(); } }
  ]));
}

function notify(n) {
  try {
    if (Notification.isSupported()) { const x = new Notification({ title: n.title, body: n.body, silent: false, icon: ICON }); x.on('click', showWindow); x.show(); }
    if (win && !win.isVisible()) { shell.beep(); }
  } catch (e) { logger.warn('notify: ' + e.message); }
}

async function printerList() {
  try {
    const list = await printerApi.list(), def = await printerApi.getDefault();
    return { list: list.map((p) => p.name), def };
  } catch (e) { logger.warn('printers: ' + e.message); return { list: [], def: '', error: true }; }
}
function startAutostart() { try { app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] }); } catch (e) { logger.warn('autostart: ' + e.message); } }
function autostartOn() { try { return !!app.getLoginItemSettings().openAtLogin; } catch (e) { return false; } }
function startAgent() { if (agent && agent.snapshot().signedIn) { agent.run().catch((e) => logger.error(e)); } }

async function runChecks() {
  const out = { internet: false, server: false, printer: false, test: false, autostart: false };
  try { await net.fetch(cfg.APPS_URL, { method: 'HEAD' }); out.internet = true; } catch (e) { out.internet = false; }
  if (out.internet) { const p = await agent.pollOnce(); out.server = !!(p && p.ok); }
  const pl = await printerList(); const chosen = agent.snapshot().printer;
  out.printer = pl.list.length > 0 && (!chosen || pl.list.indexOf(chosen) >= 0);
  if (out.printer) { out.test = (await agent.testPrint()).ok; }
  startAutostart(); out.autostart = autostartOn();
  return out;
}

function wireIpc() {
  const clean = (r) => (r && r.ok ? { ok: true, mustChange: !!r.mustChange, setupToken: r.setupToken, shopName: r.shopName || (r.shop && r.shop.name) || '' } : { ok: false, error: (r && r.error) || '' });
  ipcMain.handle('state', async () => {
    const pl = await printerList();
    return Object.assign(agent.snapshot(), { printers: pl.list, defaultPrinter: pl.def, autostart: autostartOn(), ownerUrl: cfg.APPS_URL + cfg.OWNER_PAGE, update: updateReady });
  });
  ipcMain.handle('login', async (e, a) => {
    try { const r = await agent.login(String(a.code || ''), String(a.password || ''), String(a.pin || '')); if (r.ok && !r.mustChange) { startAgent(); } updateTray(); return clean(r); }
    catch (err) { return { ok: false, net: true }; }
  });
  ipcMain.handle('firstChange', async (e, a) => {
    try { const r = await agent.firstChange(String(a.setupToken || ''), String(a.newPassword || ''), String(a.newPin || '')); if (r.ok && !r.mustChange) { startAgent(); } updateTray(); return clean(r); }
    catch (err) { return { ok: false, net: true }; }
  });
  ipcMain.handle('ownerToken', () => agent.getOwnerToken());
  ipcMain.handle('setPrinter', (e, name) => { agent.setPrinter(String(name || '')); updateTray(); return { ok: true }; });
  ipcMain.handle('testPrint', () => agent.testPrint());
  ipcMain.handle('checks', () => runChecks());
  ipcMain.handle('signOut', async () => { await agent.signOut(); updateTray(); return { ok: true }; });
  ipcMain.handle('openLog', () => shell.openPath(logger.file));
  ipcMain.handle('installUpdate', () => { if (updater) { quitting = true; updater.quitAndInstall(true, true); } return { ok: true }; });
  ipcMain.handle('quit', () => { quitting = true; app.quit(); });
}

function setupUpdates() {
  if (!app.isPackaged) { return; }
  try {
    updater = require('electron-updater').autoUpdater;
    updater.logger = { info: (m) => logger.info(m), warn: (m) => logger.warn(m), error: (m) => logger.error(m), debug() {} };
    updater.autoDownload = true; updater.autoInstallOnAppQuit = true;
    updater.on('update-downloaded', () => { updateReady = true; logger.info('update ready'); send('agent:update', true); });
    const check = () => { updater.checkForUpdates().catch((e) => logger.warn('update: ' + e.message)); };
    setTimeout(check, 20000); setInterval(check, 6 * 3600 * 1000);
  } catch (e) { logger.warn('updater: ' + e.message); }
}

async function init() {
  const dir = app.getPath('userData');
  logger = createLogger({ dir, fs, path });
  logger.info('Saa Print Agent शुरू v' + app.getVersion());
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(false));
  const store = createStore({ dir, fs, path }), secret = createSecret(safeStorage);
  if (!secret.available()) { logger.error('सुरक्षित storage उपलब्ध नहीं'); dialog.showErrorBox('Saa Print', 'Windows secure storage is not available. Please restart the computer and try again.'); }
  printerApi = createPrinter(require('pdf-to-printer'));
  const fetchImpl = (u, o) => net.fetch(u, o);                                  // Windows की proxy settings भी मानता है
  agent = createAgent({ api: createApi({ url: cfg.APPS_URL, fetchImpl }), store, secret, printer: printerApi, pdf, fs, path, tmpDir: path.join(os.tmpdir(), 'saaprint'), logger,
    version: app.getVersion(), pcName: os.hostname(), notify, emit: (k, v) => { send('agent:' + k, v); if (k === 'status') { updateTray(); } } });
  wireIpc(); createTray(); startAutostart();
  const signedIn = agent.snapshot().signedIn;
  createWindow(!(hidden && signedIn));
  startAgent(); setupUpdates();
  logger.info('तैयार (signedIn=' + signedIn + ')');
}

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on('second-instance', () => showWindow());
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { /* ट्रे में चलता रहे */ });
  app.whenReady().then(init).catch((e) => { try { logger.error(e); } catch (x) { /* ठीक है */ } });
}
module.exports = { init };
