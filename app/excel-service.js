'use strict';
const path = require('node:path');
const { listZipEntries, readZipEntry } = require('./archive-service');
const LIMIT = 16 * 1024 * 1024;
const isExcel = name => /\.(xlsx|xlsm|xltx|xltm|xls|xlsb)$/i.test(String(name || ''));
const isXmlExcel = name => /\.(xlsx|xlsm|xltx|xltm)$/i.test(String(name || ''));
function allowedPart(name) {
  return typeof name === 'string' && /^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|styles\.xml|sharedStrings\.xml|theme\/theme\d+\.xml|worksheets\/[a-zA-Z0-9_.-]+\.xml)$/.test(name);
}
async function readWorkbook(file, sheet) {
  if (!isXmlExcel(file)) throw new Error('Bu Excel biçimini Microsoft Excel’de açabilirsin. Dahili önizleme XLSX/XLSM/X LTX/XLTM dosyalarını destekler.'.replace('X LTX','XLTX'));
  const archive = await listZipEntries(file);
  const entries = new Map(archive.entries.map(e => [e.path, e]));
  let total = 0;
  async function part(name, required = false) {
    if (!allowedPart(name)) throw new Error('Geçersiz Excel bölümü.');
    const e = entries.get(name);
    if (!e) { if (required) throw new Error('Excel bölümü bulunamadı: ' + name); return ''; }
    if (e.isDirectory || e.size > LIMIT || e.compressedSize > LIMIT || (total += e.size) > 32 * 1024 * 1024) throw new Error('Excel önizleme boyut sınırı aşıldı. Dosyayı Excel’de açabilirsin.');
    const { data } = await readZipEntry(file, name, LIMIT);
    const xml = data.toString('utf8');
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Güvenli olmayan XML içeriği.');
    return xml;
  }
  if (sheet != null) {
    if (!/^xl\/worksheets\/[a-zA-Z0-9_.-]+\.xml$/.test(String(sheet))) throw new Error('Geçersiz çalışma sayfası.');
    return { sheet: await part(sheet, true) };
  }
  return { workbook: await part('xl/workbook.xml', true), relationships: await part('xl/_rels/workbook.xml.rels', true), styles: await part('xl/styles.xml'), strings: await part('xl/sharedStrings.xml'), theme: await part('xl/theme/theme1.xml') };
}
module.exports = { isExcel, isXmlExcel, allowedPart, readWorkbook };
