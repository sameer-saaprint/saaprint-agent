'use strict';
/* Saa Print Agent की खिड़की: पहली बार का सेटअप (login -> printer -> जाँच), फिर रोज़ का view.
   भाषा: English + অসমীয়া (सिर्फ़ दो). */
(function () {
  var S = {
    agentName: ['Print Agent', 'প্ৰিণ্ট এজেণ্ট'], stLogin: ['Login', 'লগ ইন'], stPrinter: ['Printer', 'প্ৰিণ্টাৰ'], stCheck: ['Check', 'পৰীক্ষা'],
    loginTitle: ['Log in to your shop', 'আপোনাৰ দোকানত লগ ইন কৰক'], codePh: ['Shop code', "দোকানৰ ক'ড"], passPh: ['Password', 'পাছৱৰ্ড'], pinPh: ['4-digit PIN', '৪ অংকৰ PIN'],
    login: ['Log In', 'লগ ইন'], needAll: ['Enter shop code, password and PIN.', "দোকানৰ ক'ড, পাছৱৰ্ড আৰু PIN দিয়ক।"],
    netErr: ['Could not reach the server. Check the internet and try again.', 'ছাৰ্ভাৰৰ লগত সংযোগ হোৱা নাই। ইণ্টাৰনেট পৰীক্ষা কৰি আকৌ চেষ্টা কৰক।'],
    revoked: ['This computer was disconnected from the shop. Log in again to continue.', 'এই কম্পিউটাৰ দোকানৰ পৰা আঁতৰোৱা হৈছিল। আগবাঢ়িবলৈ আকৌ লগ ইন কৰক।'],
    firstTitle: ['Set your own password and PIN', 'নিজৰ পাছৱৰ্ড আৰু PIN ঠিক কৰক'], firstInfo: ['This is your first login. Choose a new password and PIN that only you know.', 'এয়া আপোনাৰ প্ৰথম লগ ইন। কেৱল আপুনি জনা নতুন পাছৱৰ্ড আৰু PIN বাছনি কৰক।'],
    newPass: ['New password', 'নতুন পাছৱৰ্ড'], newPass2: ['Repeat password', 'পাছৱৰ্ড আকৌ লিখক'], newPin: ['New 4-digit PIN', 'নতুন ৪ অংকৰ PIN'], newPin2: ['Repeat PIN', 'PIN আকৌ লিখক'],
    pwRule: ['Password: at least 8 characters with letters and numbers.', 'পাছৱৰ্ড: কমেও ৮টা আখৰ, আখৰ আৰু সংখ্যা দুয়োটা।'], saveContinue: ['Save and continue', 'সংৰক্ষণ কৰি আগবাঢ়ক'],
    mismatchPw: ['Passwords do not match.', 'পাছৱৰ্ড দুটা মিলা নাই।'], mismatchPin: ['PINs do not match.', 'PIN দুটা মিলা নাই।'], pinFmt: ['PIN must be exactly 4 digits.', "PIN ঠিক ৪ অংকৰ হ'ব লাগিব।"],
    printerTitle: ['Choose the printer', 'প্ৰিণ্টাৰ বাছনি কৰক'], printerInfo: ['Pick the printer used for customer prints. If Notepad can print on it, Saa Print can too.', 'গ্ৰাহকৰ প্ৰিণ্টৰ বাবে ব্যৱহাৰ কৰা প্ৰিণ্টাৰ বাছনি কৰক। Notepad-এ প্ৰিণ্ট কৰিব পাৰিলে Saa Print-এও পাৰিব।'],
    noPrinter: ['No printer found. Install the printer driver, turn the printer on, then press Refresh.', 'কোনো প্ৰিণ্টাৰ পোৱা নগ\'ল। প্ৰিণ্টাৰৰ ড্ৰাইভাৰ ইনষ্টল কৰক, প্ৰিণ্টাৰ অন কৰক, তাৰ পিছত Refresh টিপক।'],
    refresh: ['Refresh', 'ৰিফ্ৰেচ'], next: ['Next', 'আগলৈ'], again: ['Check again', 'আকৌ পৰীক্ষা কৰক'], openDash: ['Open dashboard', 'ডেচব\'ৰ্ড খোলক'], openAnyway: ['Open dashboard anyway', 'তথাপি ডেচব\'ৰ্ড খোলক'],
    checkTitle: ['Checking everything', 'সকলো পৰীক্ষা কৰি আছে'],
    cInternet: ['Internet', 'ইণ্টাৰনেট'], cServer: ['Server login', 'ছাৰ্ভাৰ লগ ইন'], cPrinter: ['Printer found', 'প্ৰিণ্টাৰ পোৱা গ\'ল'], cTest: ['Test print', 'টেষ্ট প্ৰিণ্ট'], cAuto: ['Auto-start with Windows', 'Windows-ৰ সৈতে নিজে চালু'],
    fInternet: ['No internet. Connect this computer to the internet.', 'ইণ্টাৰনেট নাই। এই কম্পিউটাৰ ইণ্টাৰনেটত সংযোগ কৰক।'],
    fServer: ['Server login failed. Log in again, or check the internet.', 'ছাৰ্ভাৰ লগ ইন বিফল। আকৌ লগ ইন কৰক, বা ইণ্টাৰনেট পৰীক্ষা কৰক।'],
    fPrinter: ['No printer found or the chosen printer is missing. Install the driver and choose the printer again.', 'প্ৰিণ্টাৰ পোৱা নগ\'ল বা বাছনি কৰা প্ৰিণ্টাৰ নাই। ড্ৰাইভাৰ ইনষ্টল কৰি আকৌ প্ৰিণ্টাৰ বাছনি কৰক।'],
    fTest: ['Test print failed. Check that the printer is on, has paper, and is the right printer.', 'টেষ্ট প্ৰিণ্ট বিফল। প্ৰিণ্টাৰ অন আছে নে, কাগজ আছে নে, আৰু সঠিক প্ৰিণ্টাৰ নে চাওক।'],
    fAuto: ['Could not set auto-start. Open Saa Print yourself after turning on the computer.', 'নিজে চালু কৰিব পৰা নগ\'ল। কম্পিউটাৰ অন কৰি Saa Print নিজে খোলক।'],
    testHint: ['A test page will be printed.', 'এখন টেষ্ট পৃষ্ঠা প্ৰিণ্ট হ\'ব।'],
    online: ['Online', 'অনলাইন'], offline: ['Offline', 'অফলাইন'], connecting: ['Connecting…', 'সংযোগ হৈ আছে…'], revokedPill: ['Disconnected', 'বিচ্ছিন্ন'],
    printer: ['Printer', 'প্ৰিণ্টাৰ'], waiting: ['Waiting', 'অপেক্ষাত'], unsent: ['Not yet sent', 'এতিয়াও পঠোৱা হোৱা নাই'], lastPrint: ['Last print', 'শেহতীয়া প্ৰিণ্ট'], defaultP: ['(default)', '(ডিফল্ট)'],
    testPrint: ['Test print', 'টেষ্ট প্ৰিণ্ট'], changePrinter: ['Change printer', 'প্ৰিণ্টাৰ সলনি'], openLog: ['Log', 'লগ'], signOut: ['Sign out', 'লগ আউট'], updateReady: ['Update ready - restart', 'আপডেট সাজু - ৰিষ্টাৰ্ট কৰক'],
    offNote: ['No internet. Jobs already received will still print. New jobs and the dashboard need internet.', 'ইণ্টাৰনেট নাই। পোৱা প্ৰিণ্ট চলি থাকিব। নতুন প্ৰিণ্ট আৰু ডেচব\'ৰ্ডৰ বাবে ইণ্টাৰনেট লাগিব।'],
    signAsk: ['Sign out of this computer? Printing from customers will stop until you log in again.', 'এই কম্পিউটাৰৰ পৰা লগ আউট কৰিব নেকি? আকৌ লগ ইন নকৰালৈকে গ্ৰাহকৰ প্ৰিণ্ট বন্ধ থাকিব।'],
    cancel: ['Cancel', 'বাতিল'], save: ['Save', 'সংৰক্ষণ'], testOk: ['Test page sent to the printer.', 'টেষ্ট পৃষ্ঠা প্ৰিণ্টাৰলৈ পঠোৱা হ\'ল।'], testBad: ['Test print failed. Check the printer.', 'টেষ্ট প্ৰিণ্ট বিফল। প্ৰিণ্টাৰ পৰীক্ষা কৰক।'], saved: ['Saved', 'সংৰক্ষণ হ\'ল']
  };
  var lang = 'both'; try { lang = localStorage.getItem('saa.lang') || 'both'; } catch (e) { /* ठीक */ }
  if (lang !== 'en' && lang !== 'as') { lang = 'both'; }
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pair(a, b) { return lang === 'en' ? esc(a) : lang === 'as' ? esc(b) : '<span class="en">' + esc(a) + '</span><span class="as">' + esc(b) + '</span>'; }
  function bi(k) { var p = S[k]; return p ? pair(p[0], p[1]) : esc(k); }
  function tx(k) { var p = S[k]; if (!p) { return k; } return lang === 'en' ? p[0] : lang === 'as' ? p[1] : p[0] + '\n' + p[1]; }
  function one(k) { var p = S[k]; return lang === 'as' ? p[1] : p[0]; }
  function srv(msg) { var s = String(msg || ''), i = s.lastIndexOf(' | '); return i < 0 ? esc(s) : pair(s.slice(0, i), s.slice(i + 3)); }
  function setErr(id, html) { var e = $(id); e.innerHTML = html || ''; e.classList.toggle('bi', lang === 'both'); }
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, 4200); }
  function busy(b, on) { if (on) { b.dataset.h = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="sp"></span>'; } else { b.disabled = false; if (b.dataset.h) { b.innerHTML = b.dataset.h; } } }

  var st = null, setupToken = '', chosen = '', handoff = null, view = '';

  function applyLang() {
    qa('[data-i]').forEach(function (el) { el.innerHTML = bi(el.getAttribute('data-i')); el.classList.toggle('bi', lang === 'both'); });
    var ph = { lCode: 'codePh', lPass: 'passPh', lPin: 'pinPh', fPass: 'newPass', fPass2: 'newPass2', fPin: 'newPin', fPin2: 'newPin2' };
    Object.keys(ph).forEach(function (id) { var p = S[ph[id]]; $(id).placeholder = lang === 'en' ? p[0] : lang === 'as' ? p[1] : p[0] + ' · ' + p[1]; });
    if (st) { paintBar(); }
  }
  $('langBtn').onclick = function () { lang = lang === 'both' ? 'en' : lang === 'en' ? 'as' : 'both'; try { localStorage.setItem('saa.lang', lang); } catch (e) { /* ठीक */ } applyLang(); };

  /* ---------- कौन-सा पन्ना ---------- */
  function showCard(id) { ['p-login', 'p-first', 'p-printer', 'p-check'].forEach(function (c) { $(c).style.display = c === id ? 'block' : 'none'; }); }
  function stepper(n) { [1, 2, 3].forEach(function (i) { var li = $('s' + i); li.className = i < n ? 'done' : i === n ? 'on' : ''; }); }
  function showView(v) { view = v; $('v-setup').style.display = v === 'setup' ? 'flex' : 'none'; $('v-app').style.display = v === 'app' ? 'flex' : 'none'; }

  function route() {
    return window.saa.state().then(function (s) {
      st = s;
      if (!s.signedIn) { showView('setup'); showCard('p-login'); stepper(1); $('revokedNote').style.display = s.status === 'revoked' ? 'block' : 'none'; applyLang(); return; }
      if (!s.printer) { showView('setup'); showPrinterStep(); return; }
      openApp();
    });
  }

  /* ---------- 1. login ---------- */
  function doLogin() {
    var code = $('lCode').value.trim(), pw = $('lPass').value, pin = $('lPin').value.trim(), b = $('lBtn'); setErr('lErr', '');
    if (!code || !pw || !pin) { setErr('lErr', bi('needAll')); return; }
    if (b.disabled) { return; } busy(b, true);
    window.saa.login({ code: code, password: pw, pin: pin }).then(function (r) {
      busy(b, false);
      if (!r.ok) { setErr('lErr', r.net ? bi('netErr') : srv(r.error)); return; }
      $('lPass').value = ''; $('lPin').value = '';
      if (r.mustChange) { setupToken = r.setupToken; showCard('p-first'); return; }
      afterLogin();
    }, function () { busy(b, false); setErr('lErr', bi('netErr')); });
  }
  function doFirst() {
    var p1 = $('fPass').value, p2 = $('fPass2').value, n1 = $('fPin').value.trim(), n2 = $('fPin2').value.trim(), b = $('fBtn'); setErr('fErr', '');
    if (p1 !== p2) { setErr('fErr', bi('mismatchPw')); return; }
    if (!/^\d{4}$/.test(n1)) { setErr('fErr', bi('pinFmt')); return; }
    if (n1 !== n2) { setErr('fErr', bi('mismatchPin')); return; }
    if (b.disabled) { return; } busy(b, true);
    window.saa.firstChange({ setupToken: setupToken, newPassword: p1, newPin: n1 }).then(function (r) {
      busy(b, false);
      if (!r.ok) { setErr('fErr', r.net ? bi('netErr') : srv(r.error)); return; }
      setupToken = ''; ['fPass', 'fPass2', 'fPin', 'fPin2'].forEach(function (i) { $(i).value = ''; }); afterLogin();
    }, function () { busy(b, false); setErr('fErr', bi('netErr')); });
  }
  function afterLogin() { window.saa.state().then(function (s) { st = s; if (s.printer) { openApp(); } else { showPrinterStep(); } }); }
  $('lBtn').onclick = doLogin; $('fBtn').onclick = doFirst;
  ['lCode', 'lPass', 'lPin'].forEach(function (i) { $(i).addEventListener('keydown', function (e) { if (e.key === 'Enter') { doLogin(); } }); });
  ['fPass', 'fPass2', 'fPin', 'fPin2'].forEach(function (i) { $(i).addEventListener('keydown', function (e) { if (e.key === 'Enter') { doFirst(); } }); });

  /* ---------- 2. printer ---------- */
  function printerRadios(into, list, pick) {
    into.innerHTML = list.map(function (n) { return '<label><input type="radio" name="pr-' + into.id + '" value="' + esc(n) + '"' + (n === pick ? ' checked' : '') + '><span>' + esc(n) + '</span></label>'; }).join('');
  }
  function picked(into) { var r = into.querySelector('input:checked'); return r ? r.value : ''; }
  function showPrinterStep() {
    showCard('p-printer'); stepper(2); setErr('pErr', '');
    window.saa.state().then(function (s) {
      st = s; var list = s.printers || [];
      if (!list.length) { $('plist').innerHTML = ''; setErr('pErr', bi('noPrinter')); return; }
      var pick = s.printer && list.indexOf(s.printer) >= 0 ? s.printer : (s.defaultPrinter && list.indexOf(s.defaultPrinter) >= 0 ? s.defaultPrinter : list[0]);
      printerRadios($('plist'), list, pick);
    });
  }
  $('pRefresh').onclick = showPrinterStep;
  $('pNext').onclick = function () { var n = picked($('plist')); if (!n) { setErr('pErr', bi('noPrinter')); return; } window.saa.setPrinter(n).then(function () { showChecks(); }); };

  /* ---------- 3. जाँच ---------- */
  var CHECKS = [['internet', 'cInternet', 'fInternet'], ['server', 'cServer', 'fServer'], ['printer', 'cPrinter', 'fPrinter'], ['test', 'cTest', 'fTest'], ['autostart', 'cAuto', 'fAuto']];
  function showChecks() { showCard('p-check'); stepper(3); runChecks(); }
  function runChecks() {
    var ul = $('clist'); $('cDone').disabled = true; $('cSkip').style.display = 'none';
    ul.innerHTML = CHECKS.map(function (c) { return '<li id="ck-' + c[0] + '"><span class="ic"><span class="sp"></span></span><div><b>' + bi(c[1]) + '</b></div></li>'; }).join('');
    window.saa.checks().then(function (r) {
      var all = true;
      CHECKS.forEach(function (c) {
        var okv = !!r[c[0]]; all = all && okv; var li = $('ck-' + c[0]);
        li.className = okv ? 'ok' : 'bad'; li.querySelector('.ic').textContent = okv ? '\u2714' : '\u2716';
        if (!okv) { li.querySelector('div').insertAdjacentHTML('beforeend', '<small class="' + (lang === 'both' ? 'bi' : '') + '">' + bi(c[2]) + '</small>'); }
      });
      $('cDone').disabled = !all; $('cSkip').style.display = all ? 'none' : 'inline'; applyLang2();
    }, function () { toast(tx('netErr')); });
  }
  function applyLang2() { qa('#clist .bi').forEach(function () { /* सिर्फ़ शैली */ }); }
  $('cAgain').onclick = runChecks; $('cDone').onclick = function () { openApp(); }; $('cSkip').onclick = function () { openApp(); };

  /* ---------- रोज़ का view ---------- */
  function openApp() {
    window.saa.state().then(function (s) {
      st = s; showView('app'); applyLang(); paintBar();
      var f = $('dash'); if (!f.getAttribute('src')) { f.setAttribute('src', s.ownerUrl); }
    });
  }
  function paintBar() {
    if (!st) { return; }
    var pill = $('stPill'), on = st.status === 'online';
    pill.className = 'pill ' + (on ? 'on' : 'off');
    $('stTxt').textContent = on ? one('online') : st.status === 'revoked' ? one('revokedPill') : st.status === 'offline' ? one('offline') : one('connecting');
    var bits = [];
    bits.push(one('printer') + ': ' + (st.printer || one('defaultP')));
    if (st.pending) { bits.push(one('waiting') + ': ' + st.pending); }
    if (st.unsent) { bits.push(one('unsent') + ': ' + st.unsent); }
    if (st.lastPrint) { var d = new Date(st.lastPrint.at); bits.push(one('lastPrint') + ': ' + (st.lastPrint.customer || '') + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)); }
    $('stInfo').textContent = bits.join('  \u00b7  ');
    $('offNote').style.display = st.status === 'offline' ? 'block' : 'none';
    $('bUpdate').style.display = st.update ? 'inline-flex' : 'none';
  }
  window.saa.on('status', function (s) { st = Object.assign({}, st || {}, s); paintBar(); if (s.status === 'revoked' && view === 'app') { $('dash').removeAttribute('src'); route(); } });
  window.saa.on('update', function () { if (st) { st.update = true; paintBar(); } });

  $('bTest').onclick = function () { var b = $('bTest'); busy(b, true); window.saa.testPrint().then(function (r) { busy(b, false); toast(r.ok ? tx('testOk') : tx('testBad')); }, function () { busy(b, false); }); };
  $('bLog').onclick = function () { window.saa.openLog(); };
  $('bUpdate').onclick = function () { window.saa.installUpdate(); };
  $('bPrinter').onclick = function () {
    window.saa.state().then(function (s) { st = s; var list = s.printers || []; printerRadios($('plist2'), list, s.printer || s.defaultPrinter); $('ovPrinter').classList.add('show'); });
  };
  $('p2Cancel').onclick = function () { $('ovPrinter').classList.remove('show'); };
  $('p2Save').onclick = function () { var n = picked($('plist2')); if (!n) { return; } window.saa.setPrinter(n).then(function () { $('ovPrinter').classList.remove('show'); toast(tx('saved')); return window.saa.state(); }).then(function (s) { if (s) { st = s; paintBar(); } }); };
  $('bOut').onclick = function () {
    if (!window.confirm(tx('signAsk'))) { return; }
    postToDash({ type: 'SAA_AGENT_LOGOUT' });                                   // dashboard अपना login खुद हटा ले
    setTimeout(function () { window.saa.signOut().then(function () { $('dash').removeAttribute('src'); route(); }); }, 250);          // संदेश पहुँचने का समय दो
  };

  /* ---------- dashboard को login सौंपना (दुकानदार को दोबारा login नहीं) ---------- */
  function nested(top, src, depth) {
    try { for (var i = 0; i < top.frames.length; i++) { var f = top.frames[i]; if (f === src) { return true; } if (depth < 2 && nested(f, src, depth + 1)) { return true; } } } catch (e) { /* cross-origin ठीक है */ }
    return false;
  }
  function broadcast(win, msg, depth) {
    try { win.postMessage(msg, '*'); } catch (e) { /* ठीक है */ }
    try { if (depth < 2) { for (var i = 0; i < win.frames.length; i++) { broadcast(win.frames[i], msg, depth + 1); } } } catch (e) { /* ठीक है */ }
  }
  function postToDash(msg) { var f = $('dash'); if (f && f.contentWindow) { broadcast(f.contentWindow, msg, 0); } }
  window.addEventListener('message', function (e) {
    var d = e.data, f = $('dash');
    if (!d || d.type !== 'SAA_OWNER_READY' || !f || !f.contentWindow) { return; }
    if (e.source !== f.contentWindow && !nested(f.contentWindow, e.source, 0)) { return; }          // सिर्फ़ हमारे अपने dashboard से
    window.saa.ownerToken().then(function (t) { if (t) { try { e.source.postMessage({ type: 'SAA_AGENT_LOGIN', token: t }, '*'); } catch (x) { /* ठीक है */ } } });
  });
  $('dash').addEventListener('load', function () {
    clearTimeout(handoff); handoff = setTimeout(function () { window.saa.ownerToken().then(function (t) { if (t) { postToDash({ type: 'SAA_AGENT_LOGIN', token: t }); } }); }, 1500);   // अगर READY संदेश छूट गया
  });

  applyLang(); route();
})();
