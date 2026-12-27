// Penulis file .xlsx sederhana: file Excel adalah kumpulan XML di dalam ZIP (di sini tanpa kompresi).
const enc = new TextEncoder()
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n })
const crc32 = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }

function zip(files) {
  const parts = [], central = []
  let offset = 0
  for (const [name, text] of files) {
    const n = enc.encode(name), data = enc.encode(text)
    const head = (sig, extra) => {
      const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46))
      let p = 0
      const u16 = (x) => { v.setUint16(p, x, true); p += 2 }, u32 = (x) => { v.setUint32(p, x, true); p += 4 }
      u32(sig); if (extra) u16(20)
      u16(20); u16(0x0800); u16(0); u16(0); u16(0x21) // UTF-8, tanpa kompresi, tanggal tetap
      u32(crc32(data)); u32(data.length); u32(data.length); u16(n.length); u16(0)
      if (extra) { u16(0); u16(0); u16(0); u32(0); u32(offset) }
      return new Uint8Array(v.buffer)
    }
    central.push(head(0x02014b50, true), n)
    parts.push(head(0x04034b50, false), n, data)
    offset += 30 + n.length + data.length
  }
  const size = central.reduce((a, x) => a + x.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true)
  end.setUint32(12, size, true); end.setUint32(16, offset, true)
  return [...parts, ...central, new Uint8Array(end.buffer)]
}

// Nomor gaya = urutan di <cellXfs> pada STYLES.
export const ST = { text: 0, title: 1, head: 2, rp: 3, pct: 4, date: 5, time: 6, bold: 7, boldRp: 8, int: 9, boldInt: 10, note: 11, boldPct: 12, headNum: 13 }
const xf = (num, font, fill = 0, border = 0, align = '') => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${align ? ` applyAlignment="1"><alignment ${align}/></xf>` : '/>'}`
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;#,##0;\\-&quot;Rp&quot;#,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts>
<fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF4F220A"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><i/><sz val="9"/><color rgb="FF666666"/><name val="Arial"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF4F220A"/></patternFill></fill></fills>
<borders count="2"><border/><border><left/><right/><top style="thin"><color rgb="FF4F220A"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="14">${[xf(0, 0), xf(0, 1), xf(0, 2, 2, 0, 'vertical="center"'), xf(164, 0), xf(10, 0), xf(165, 0, 0, 0, 'horizontal="left"'), xf(166, 0, 0, 0, 'horizontal="left"'), xf(0, 3, 0, 1), xf(164, 3, 0, 1), xf(3, 0), xf(3, 3, 0, 1), xf(0, 4), xf(10, 3, 0, 1), xf(0, 2, 2, 0, 'horizontal="right" vertical="center"')].join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

export const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
/** "2026-12-28T10:30:00+07:00" atau "2026-12-28" -> nomor tanggal Excel, memakai jam yang tertulis. */
export const excelDate = (s) => { const [y, m, d, H = 0, M = 0] = s.match(/\d+/g).map(Number); return Date.UTC(y, m - 1, d, H, M) / 86400000 + 25569 }

/** Sel: null, teks/angka, atau { v: nilai, s: gaya, f: rumus tanpa "=" }. Teks selalu disimpan sebagai teks, tidak pernah sebagai rumus. */
function cellXml(c, ref) {
  if (c === null || c === undefined || c === '') return ''
  const { v, s = 0, f } = typeof c === 'object' ? c : { v: c }
  if (f) return `<c r="${ref}" s="${s}"><f>${esc(f)}</f><v>${v ?? 0}</v></c>`
  if (typeof v === 'number') return `<c r="${ref}" s="${s}"><v>${v}</v></c>`
  return v === null || v === undefined || v === '' ? `<c r="${ref}" s="${s}"/>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
}

function sheetXml({ rows, widths, freeze, filter, landscape }) {
  const data = rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => cellXml(c, colName(j) + (i + 1))).join('')}</row>`).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">${freeze ? `<pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData>${filter ? `<autoFilter ref="${filter}"/>` : ''}<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`
}

/** sheets: [{ name, rows, widths, freeze?, filter?, landscape? }] */
export function buildXlsx(sheets) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
  const names = sheets.map((s, i) => (s.filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${s.name}'!${s.filter.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : '')).join('')
  return new Blob(zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${names ? `<definedNames>${names}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]), { type: `${T}sheet` })
}

export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
