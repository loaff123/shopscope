/* Strict delimited-text reader, shared with the Listwell contact cleaner. */
(() => {
  'use strict';
  function detectDelimiter(text) {
    const counts = new Map([[',', 0], [';', 0], ['\t', 0]]);
    let quoted = false;
    for (const ch of text) {
      if (ch === '"') quoted = !quoted; // Escaped quotes toggle twice.
      if (quoted) continue;
      if (ch === '\n' || ch === '\r') break;
      if (counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
  }

  function parse(text) {
    if (typeof text !== 'string' || /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd]/.test(text)) {
      throw new Error('Use a UTF-8 CSV or TSV file without binary data.');
    }
    if (text.length > 5 * 1024 * 1024) throw new Error('File too large. Use a file under 5 MB.');
    text = text.replace(/^\uFEFF/, '').replace(/^(?:[ \t]*(?:\r\n?|\n))+/, '');
    const sep = detectDelimiter(text);
    const rows = [];
    let headers;
    const recordNumber = () => headers ? rows.length + 2 : 1;
    let row = [], value = '', quoted = false, closed = false;
    // A final sentinel terminates the last field, including an empty one.
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === undefined) throw new Error('Unclosed quote in record ' + recordNumber() + '.');
        if (ch !== '"') value += ch;
        else if (text[i + 1] === '"') { value += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (ch === sep || ch === '\r' || ch === '\n' || ch === undefined) {
        row.push(value);
        if (row.length > 128) throw new Error('Use at most 128 columns.');
        value = '';
        closed = false;
        if (ch === sep) continue;
        if (ch === '\r' && text[i + 1] === '\n') i++;
        if (row.length > 1 || row[0].trim()) {
          if (!headers) {
            headers = row.map(cell => cell.trim());
            if (headers.length < 2 || headers.includes('')) {
              throw new Error('Add a header to every column and use at least two columns.');
            }
          } else {
            if (row.length !== headers.length) {
              throw new Error('Record ' + recordNumber() + ' has ' + row.length +
                ' fields. Expected ' + headers.length + '.');
            }
            if (rows.length >= 5000) throw new Error('Use at most 5,000 data records.');
            rows.push(row);
          }
        }
        row = [];
      } else if (ch === '"' && !closed && !value.trim()) {
        value = '';
        quoted = true;
      } else if (closed || ch === '"') {
        if (ch !== ' ') throw new Error('Unexpected character near a quote in record ' + recordNumber() + '.');
      } else {
        value += ch;
      }
      if (value.length > 32767) throw new Error('A cell exceeds the Excel limit of 32,767 characters.');
    }
    if (!rows.length) throw new Error('Include a header row and at least one data record.');
    return {headers,rows};
  }
  if (typeof module !== 'undefined') module.exports = {parse};
  else globalThis.ShopCSV = {parse};
})();