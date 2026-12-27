'use strict';
/* सादा log फाइल (userData में). कभी token/password नहीं: लंबे hex और "password=..." जैसे हिस्से छुपा दिए जाते हैं. */
const MAX = 1.5 * 1024 * 1024;
function clean(s) {
  return String(s).replace(/[0-9a-f]{40,}/gi, '<hex>').replace(/(password|pin|token|secret)(["']?\s*[:=]\s*)\S+/gi, '$1$2<hidden>').slice(0, 600);
}
function createLogger({ dir, fs, path, now = () => new Date() }) {
  const file = path.join(dir, 'agent.log');
  function write(level, msg) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      try { if (fs.statSync(file).size > MAX) { fs.renameSync(file, path.join(dir, 'agent.old.log')); } } catch (e) { /* पहली बार */ }
      fs.appendFileSync(file, now().toISOString() + ' ' + level + ' ' + clean(msg) + '\n');
    } catch (e) { /* log की गड़बड़ी से काम न रुके */ }
  }
  return { file, info: (m) => write('INFO', m), warn: (m) => write('WARN', m), error: (m) => write('ERROR', m && m.message ? m.message : m), clean };
}
module.exports = { createLogger, clean };
