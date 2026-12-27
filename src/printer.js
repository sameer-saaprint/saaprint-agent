'use strict';
/* pdf-to-printer (उसके साथ SumatraPDF आता है, इसलिए कुछ अलग install नहीं करना) */
function createPrinter(ptp) {
  return {
    async list() { return (await ptp.getPrinters()).map((p) => ({ name: p.name, paperSizes: p.paperSizes || [] })); },
    async getDefault() { const d = await ptp.getDefaultPrinter(); return d ? d.name : ''; },
    async print(file, o) {
      const opts = { silent: true, monochrome: !o.colour, paperSize: o.paper || 'A4', copies: Math.max(1, Math.min(99, Number(o.copies) || 1)) };
      if (o.printer) { opts.printer = o.printer; }
      await ptp.print(file, opts);
    }
  };
}
module.exports = { createPrinter };
