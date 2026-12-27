'use strict';
/* Apps Script से बात: POST + JSON, अपने-आप redirect. इंटरनेट/सर्वर की गड़बड़ी = NetError (दोबारा कोशिश लायक). */
class NetError extends Error { constructor(m) { super(m); this.name = 'NetError'; this.retryable = true; } }
function createApi({ url, fetchImpl, timeoutMs = 45000 }) {
  async function call(fn, args) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
    let res, text;
    try {
      res = await fetchImpl(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }), redirect: 'follow', signal: ctl ? ctl.signal : undefined });
      if (!res.ok) { throw new NetError('HTTP ' + res.status); }
      text = await res.text();
    } catch (e) {
      if (e instanceof NetError) { throw e; }
      throw new NetError(e && e.name === 'AbortError' ? 'timeout' : 'network');
    } finally { if (timer) { clearTimeout(timer); } }
    try { return JSON.parse(text); }
    catch (e) { throw new NetError('bad response'); }                 // Apps Script ने गलती वाला HTML पन्ना दिया
  }
  return { call };
}
module.exports = { createApi, NetError };
