'use strict';
/* Saa Print Agent का इंजन.
   - Agent हमेशा सर्वर से खींचता है (poll). poll ही धड़कन है. गति सर्वर तय करता है (3s / 10s).
   - एक job: claim (सर्वर ने SENT किया) -> फाइल उतारो -> पन्ने तैयार -> प्रिंट -> नतीजा भेजो.
   - हर कदम से पहले state.json में लिखा जाता है, इसलिए restart / इंटरनेट बंद होने पर कुछ खोता नहीं और दोबारा नहीं छपता.
   - state.inbox = मेरे पास आ चुकी jobs, state.queue = नतीजे जो सर्वर तक पहुँचाने बाकी हैं, state.done = हाल में पूरी हुई job ids */
const cfgConst = require('./config');
const { clean } = require('./log');

function clamp(n, a, b) { n = Number(n); return Math.max(a, Math.min(b, isFinite(n) ? n : b)); }
function short(e) { return clean(e && e.message ? e.message : String(e)).replace(/[\r\n]+/g, ' ').slice(0, 120); }

function createAgent(d) {
  const { api, store, secret, printer, pdf, fs, path, tmpDir, logger, version, pcName } = d;
  const now = d.now || (() => Date.now());
  const sleep = d.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const notify = d.notify || (() => {});
  const emit = d.emit || (() => {});

  let cfg = store.readJson('config.json', {});
  let state = store.readJson('state.json', { inbox: [], queue: [], done: {} });
  state.inbox = state.inbox || []; state.queue = state.queue || []; state.done = state.done || {};
  let running = false, worker = null, backoff = 0, intervalSec = 10, status = 'idle', lastError = '', lastPrint = null, wakeUp = null, open = true;
  const notified = {};

  const save = () => store.writeJson('state.json', state);
  const saveCfg = () => store.writeJson('config.json', cfg);
  const token = () => (cfg.token ? secret.decrypt(cfg.token) : '');
  function snapshot() {
    return { status, signedIn: !!cfg.token, shop: cfg.shop || null, printer: cfg.printer || '', pending: state.inbox.length, unsent: state.queue.length,
      lastPrint, lastError, intervalSec, open, version, pc: pcName };
  }
  function setStatus(s, err) { status = s; if (err !== undefined) { lastError = err; } emit('status', snapshot()); }

  /* ---------- login / session ---------- */
  function saveSession(r) {
    cfg.token = secret.encrypt(r.agentToken); cfg.ownerToken = secret.encrypt(r.ownerToken);
    cfg.shop = { id: r.shop.id, name: r.shop.name, code: r.shop.code }; saveCfg();
  }
  async function login(code, password, pin) {
    const r = await api.call('agentLogin', [code, password, pin, pcName]);
    return afterLogin(r);
  }
  async function firstChange(setupToken, newPassword, newPin) {
    const r = await api.call('agentFirstChange', [setupToken, newPassword, newPin, pcName]);
    return afterLogin(r);
  }
  function afterLogin(r) {
    if (r && r.ok && r.agentToken) { saveSession(r); setStatus('idle', ''); return { ok: true, shop: cfg.shop }; }
    if (r && r.ok && r.mustChange) { return { ok: true, mustChange: true, setupToken: r.setupToken, shopName: r.shopName }; }
    return { ok: false, error: (r && r.error) || '' };
  }
  function getOwnerToken() { return cfg.ownerToken ? secret.decrypt(cfg.ownerToken) : ''; }
  function handleRevoked() {
    cfg.token = ''; cfg.ownerToken = ''; saveCfg(); running = false; if (wakeUp) { wakeUp(); }
    logger.warn('सर्वर ने इस कंप्यूटर का login बंद कर दिया'); setStatus('revoked', '');
  }
  async function signOut() {
    const t = token(); running = false; if (wakeUp) { wakeUp(); }
    if (t) { try { await api.call('agentLogout', [t]); } catch (e) { /* इंटरनेट न हो तो भी ठीक */ } }
    cfg.token = ''; cfg.ownerToken = ''; cfg.shop = null; saveCfg(); state.inbox = []; state.queue = []; save(); setStatus('signed_out', '');
  }
  function setPrinter(name) { cfg.printer = String(name || ''); saveCfg(); emit('status', snapshot()); }

  /* ---------- नतीजे भेजना ---------- */
  function finish(job, st, note) {
    state.inbox = state.inbox.filter((j) => j.id !== job.id);
    state.queue.push({ id: job.id, status: st, note: note || '', at: now() }); state.done[job.id] = now(); save();
    if (st === 'PRINTED') { lastPrint = { id: job.id, customer: job.customer, at: now() }; logger.info('PRINTED ' + job.id); } else { logger.warn('FAILED ' + job.id + ' ' + clean(note)); }
    emit('status', snapshot());
  }
  async function flushQueue() {
    const t = token(); if (!t) { return; }
    for (const item of state.queue.slice()) {
      let r;
      try { r = await api.call('agentMark', [t, item.id, item.status, item.note]); } catch (e) { return false; }     // इंटरनेट नहीं: बाद में
      if (r && r.expired) { handleRevoked(); return false; }
      if (r && r.retry) { return false; }
      state.queue = state.queue.filter((q) => q !== item && q.id !== item.id); save();                              // ok / dup / ignored / "नहीं मिली" = निपटी
    }
    return true;
  }

  /* ---------- एक job छापना ---------- */
  function retryLater(job, note) {
    job.tries = (job.tries || 0) + 1; job.stage = 'claimed';
    if (job.tries >= cfgConst.FILE_TRIES) { return finish(job, 'FAILED', note || 'Could not get the file (no internet)'); }
    job.nextTry = now() + Math.min(60000, 4000 * Math.pow(2, job.tries)); save();
  }
  async function processJob(job) {
    const t = token(); if (!t) { return; }
    job.stage = 'downloading'; save();
    let f;
    try { f = await api.call('agentFile', [t, job.id]); } catch (e) { return retryLater(job); }
    if (f && f.expired) { return handleRevoked(); }
    if (f && f.retry) { return retryLater(job); }
    if (!f || !f.ok) { return finish(job, 'FAILED', 'File not found on the server'); }
    let out;
    try { out = await pdf.buildPrintable({ bytes: Buffer.from(f.data, 'base64'), mime: f.mime, pages: job.pages }); }
    catch (e) { return finish(job, 'FAILED', 'Could not read the file: ' + short(e)); }
    job.stage = 'printing'; save();                                     // यहाँ से आगे "छपा या नहीं" अनिश्चित हो सकता है
    const file = path.join(tmpDir, 'saa-' + job.id + '.pdf');
    try {
      fs.mkdirSync(tmpDir, { recursive: true }); fs.writeFileSync(file, out);
      await printer.print(file, { printer: cfg.printer, copies: job.copies, colour: job.colour, paper: job.paper });
    } catch (e) { try { fs.unlinkSync(file); } catch (x) { /* ठीक है */ } return finish(job, 'FAILED', 'Printer error: ' + short(e)); }
    try { fs.unlinkSync(file); } catch (x) { /* ठीक है */ }
    finish(job, 'PRINTED', '');
  }
  function kickWorker() {
    if (worker) { return worker; }
    worker = (async () => {
      try {
        for (;;) {
          const job = state.inbox.find((j) => !j.nextTry || j.nextTry <= now());
          if (!job) { break; }
          try { await processJob(job); } catch (e) { logger.error(e); retryLater(job, 'Agent error: ' + short(e)); }
          if (!token()) { break; }
          await flushQueue();                                     // नतीजा तुरंत सर्वर को (ग्राहक जल्दी देखे)
        }
      } finally { worker = null; }
    })();
    return worker;
  }
  const idle = async () => { while (worker) { await worker; } };

  /* ---------- restart के बाद सुधार ---------- */
  function recover() {
    state.inbox.slice().forEach((j) => {
      if (j.stage === 'printing') { finish(j, 'FAILED', 'Agent restarted while printing. Please check the printer and ask the customer to print again if needed.'); }
      else { j.stage = 'claimed'; j.nextTry = 0; }
    });
    const cut = now() - cfgConst.DONE_KEEP_MS; Object.keys(state.done).forEach((k) => { if (state.done[k] < cut) { delete state.done[k]; } });
    save();
  }

  /* ---------- एक poll ---------- */
  function netFail(e) {
    backoff = backoff ? Math.min(cfgConst.MAX_BACKOFF_S, backoff * 2) : 3;
    logger.warn('poll: ' + short(e)); setStatus('offline', short(e));
  }
  async function pollOnce() {
    const t = token(); if (!t) { return { signedOut: true }; }
    let r;
    try { r = await api.call('agentPoll', [t, { v: version, printer: cfg.printer || '', pc: pcName, busy: state.inbox.map((j) => j.id) }]); }
    catch (e) { netFail(e); return { net: false }; }
    if (r && r.expired) { handleRevoked(); return { expired: true }; }
    if (!r || !r.ok) { netFail(new Error(r && r.error ? 'server: ' + r.error : 'bad')); return { net: false }; }
    backoff = 0; intervalSec = clamp(r.intervalSec, cfgConst.MIN_DELAY_S, cfgConst.MAX_DELAY_S); open = r.open !== false;
    (r.jobs || []).forEach((j) => {
      if (state.inbox.some((x) => x.id === j.id) || state.queue.some((x) => x.id === j.id) || state.done[j.id]) { return; }       // सर्वर ने दोबारा भेजी तो भी एक ही बार
      state.inbox.push({ id: j.id, name: j.name, pages: j.pages, copies: j.copies, colour: !!j.colour, paper: j.paper || 'A4', pageCount: j.pageCount, customer: j.customer, amount: j.amount, stage: 'claimed', tries: 0, nextTry: 0, at: now() });
    });
    if ((r.jobs || []).length) { save(); }
    (r.cash || []).forEach((c) => { if (!notified[c.id]) { notified[c.id] = 1; notify({ title: 'Cash request | নগদৰ অনুৰোধ', body: c.customer + ' - \u20b9' + c.amount }); emit('cash', c); } });
    setStatus('online', '');
    if (state.inbox.length) { kickWorker(); }
    return { ok: true, jobs: (r.jobs || []).length };
  }

  /* ---------- मुख्य चक्र ---------- */
  function delayMs() { const base = (backoff || intervalSec) * 1000; return Math.round(base * (0.92 + Math.random() * 0.16)); }
  function interruptibleSleep(ms) { return new Promise((res) => { const t = setTimeout(() => { wakeUp = null; res(); }, ms); wakeUp = () => { clearTimeout(t); wakeUp = null; res(); }; }); }
  async function run() {
    if (running) { return; }
    running = true; recover(); if (state.inbox.length) { kickWorker(); }
    while (running) {
      try { await flushQueue(); if (running) { await pollOnce(); } } catch (e) { logger.error(e); }
      if (!running) { break; }
      await (d.sleepFn ? d.sleepFn(delayMs()) : interruptibleSleep(delayMs()));
    }
  }
  function stop() { running = false; if (wakeUp) { wakeUp(); } }

  async function testPrint() {
    try {
      const buf = await pdf.testPage({ shop: cfg.shop && cfg.shop.name, printer: cfg.printer });
      const file = path.join(tmpDir, 'saa-test.pdf'); fs.mkdirSync(tmpDir, { recursive: true }); fs.writeFileSync(file, buf);
      try { await printer.print(file, { printer: cfg.printer, copies: 1, colour: false, paper: 'A4' }); } finally { try { fs.unlinkSync(file); } catch (e) { /* ठीक है */ } }
      return { ok: true };
    } catch (e) { return { ok: false, error: short(e) }; }
  }

  return { login, firstChange, signOut, setPrinter, getOwnerToken, snapshot, pollOnce, flushQueue, kickWorker, idle, recover, run, stop, testPrint,
    get state() { return state; }, get cfg() { return cfg; } };
}
module.exports = { createAgent };
