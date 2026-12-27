'use strict';
/* प्रिंट से पहले फाइल तैयार: चुने हुए पन्ने (क्रम और दोहराव से बचकर), या फोटो -> A4 PDF */
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const A4 = [595.28, 841.89];

function parseSpec(spec, total) {
  const out = [], seen = {};
  String(spec).split(',').forEach((tok) => {
    tok = tok.trim(); if (!tok) { return; }
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(tok); if (!m) { throw new Error('bad page list'); }
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > total) { throw new Error('page out of range'); }
    for (let n = a; n <= b; n++) { if (!seen[n]) { seen[n] = 1; out.push(n - 1); } }          // 1,3,4,4 -> 1,3,4 (सर्वर भी यही गिनता है)
  });
  if (!out.length) { throw new Error('no pages'); }
  return out;
}

async function buildPrintable({ bytes, mime, pages }) {
  if (mime === 'application/pdf') {
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const total = src.getPageCount(); if (total < 1) { throw new Error('empty pdf'); }
    const spec = String(pages || 'all').trim().toLowerCase();
    if (spec === 'all' || spec === '') { return Buffer.from(bytes); }
    const idx = parseSpec(spec, total), out = await PDFDocument.create();
    (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
    return Buffer.from(await out.save());
  }
  if (mime === 'image/jpeg' || mime === 'image/png') {
    const doc = await PDFDocument.create(), img = mime === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const page = doc.addPage(A4), s = Math.min(A4[0] / img.width, A4[1] / img.height), w = img.width * s, h = img.height * s;
    page.drawImage(img, { x: (A4[0] - w) / 2, y: (A4[1] - h) / 2, width: w, height: h });
    return Buffer.from(await doc.save());
  }
  throw new Error('unsupported type');
}

async function testPage({ shop, printer, when }) {
  const doc = await PDFDocument.create(), page = doc.addPage(A4), f = await doc.embedFont(StandardFonts.HelveticaBold), r = await doc.embedFont(StandardFonts.Helvetica);
  page.drawRectangle({ x: 40, y: 700, width: 515, height: 100, color: rgb(0.09, 0.41, 0.96) });
  page.drawText('Saa Print', { x: 60, y: 745, size: 34, font: f, color: rgb(1, 1, 1) });
  page.drawText('Test page - printer is working', { x: 60, y: 650, size: 20, font: f });
  [['Shop', shop || '-'], ['Printer', printer || '(default)'], ['Time', when || new Date().toISOString().slice(0, 19).replace('T', ' ')]].forEach((kv, i) => { page.drawText(kv[0] + ':  ' + kv[1], { x: 60, y: 600 - i * 28, size: 14, font: r }); });
  page.drawRectangle({ x: 40, y: 380, width: 515, height: 3, color: rgb(0.8, 0.8, 0.8) });
  page.drawText('If you can read this page, printing from Saa Print will work.', { x: 60, y: 350, size: 12, font: r });
  return Buffer.from(await doc.save());
}
module.exports = { buildPrintable, parseSpec, testPage, A4 };
