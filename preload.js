'use strict';
/* खिड़की (renderer) को सिर्फ़ ये चुने हुए काम मिलते हैं; Node की बाकी ताक़त नहीं */
const { contextBridge, ipcRenderer } = require('electron');
const call = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('saa', {
  state: call('state'), login: call('login'), firstChange: call('firstChange'), ownerToken: call('ownerToken'), setPrinter: call('setPrinter'),
  testPrint: call('testPrint'), checks: call('checks'), signOut: call('signOut'), openLog: call('openLog'), installUpdate: call('installUpdate'), quit: call('quit'),
  on: (ev, cb) => { const ch = 'agent:' + ev, fn = (e, v) => cb(v); ipcRenderer.on(ch, fn); return () => ipcRenderer.removeListener(ch, fn); }
});
