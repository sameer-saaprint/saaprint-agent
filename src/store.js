'use strict';
/* JSON फाइलें "पूरी लिखो फिर बदलो" तरीके से (बीच में बंद हुआ तो पुरानी फाइल सलामत). */
function createStore({ dir, fs, path }) {
  fs.mkdirSync(dir, { recursive: true });
  const p = (name) => path.join(dir, name);
  return {
    dir,
    readJson(name, def) {
      try { return JSON.parse(fs.readFileSync(p(name), 'utf8')); }
      catch (e) {
        if (e && e.code !== 'ENOENT') { try { fs.renameSync(p(name), p(name + '.bad')); } catch (x) { /* ठीक है */ } }
        return JSON.parse(JSON.stringify(def));
      }
    },
    writeJson(name, obj) {
      const tmp = p(name + '.tmp');
      fs.writeFileSync(tmp, JSON.stringify(obj));
      fs.renameSync(tmp, p(name));
    }
  };
}
/* Windows की सुरक्षित storage (DPAPI) से token को बंद करना; फाइल में कभी साफ़ token नहीं */
function createSecret(safeStorage) {
  return {
    available: () => { try { return !!safeStorage.isEncryptionAvailable(); } catch (e) { return false; } },
    encrypt: (s) => safeStorage.encryptString(String(s)).toString('base64'),
    decrypt: (b) => { try { return safeStorage.decryptString(Buffer.from(String(b), 'base64')); } catch (e) { return ''; } }
  };
}
module.exports = { createStore, createSecret };
