import {Readable} from 'node:stream';
import {readSheet} from 'read-excel-file/node';
import writeExcelFile from 'write-excel-file/node';
import {Refused} from './check.js';

export const MAX_ROWS = 100_000;
const MAX_COLUMNS = 60;

/** CSV as spreadsheets write it: quotes, commas and line breaks inside quotes, and ";" or tabs in some countries. */
export function readCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const first = clean.slice(0, clean.search(/\r?\n|$/));
  const comma = [',', ';', '\t'].map((one) => [one, first.split(one).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < clean.length; index += 1) {
    const letter = clean[index];
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (clean[index + 1] === '"') { cell += '"'; index += 1; } else quoted = false;
    } else if (letter === '"' && !cell) quoted = true;
    else if (letter === comma) { row.push(cell); cell = ''; } else if (letter === '\n' || letter === '\r') {
      if (letter === '\r' && clean[index + 1] === '\n') index += 1;
      rows.push([...row, cell]);
      row = [];
      cell = '';
      if (rows.length > MAX_ROWS + 1) break;
    } else cell += letter;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

const plain = (value) => {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim().slice(0, 300);
};

/** The first sheet of an Excel file, or a CSV file, as {columns, rows} of text. */
export async function readTable(name, data) {
  let cells;
  if (data.subarray(0, 4).toString('latin1') === 'PK\x03\x04') {
    cells = await readSheet(Readable.from(data)).catch(() => { throw new Refused(422, 'This Excel file could not be read. Save it again as .xlsx or .csv.'); });
  } else if (/\.xls$/i.test(name) || data.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) {
    throw new Refused(415, 'This is the old Excel format. Save the file as .xlsx or .csv.');
  } else if (data.includes(0)) throw new Refused(415, 'Use an Excel (.xlsx) or CSV file.');
  else cells = readCsv(data.toString('utf8'));
  const filled = cells.map((row) => row.slice(0, MAX_COLUMNS).map(plain)).filter((row) => row.some(Boolean));
  if (filled.length < 2) throw new Refused(422, 'The file needs a row of headings and at least one student.');
  if (filled.length - 1 > MAX_ROWS) throw new Refused(413, `A file can have at most ${MAX_ROWS.toLocaleString('en-IN')} students.`);
  const columns = filled[0].map((title, index) => title || `Column ${index + 1}`);
  return {columns, rows: filled.slice(1).map((row) => columns.map((_, index) => row[index] || ''))};
}

// A cell that starts like a formula would run when staff open the file. A quote in front makes it text.
const harmless = (text) => (/^[=+\-@\t\r]/.test(text) && !/^[+-]?\d[\d\s.,]*$/.test(text) ? `'${text}` : text);
const shown = (value) => (value instanceof Date ? value.toISOString().replace('T', ' ').slice(0, 16) : Array.isArray(value) ? value.join(', ') : value ?? '');

/** A file to download. `columns` is a list of [heading, (row) => value]. */
export async function writeTable(format, columns, rows) {
  const lines = [columns.map(([title]) => title), ...rows.map((row) => columns.map(([, read]) => shown(read(row))))];
  if (format === 'csv') {
    const cell = (value) => { const text = harmless(String(value)); return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; };
    return {type: 'text/csv; charset=utf-8', data: Buffer.from(`\uFEFF${lines.map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`)};
  }
  const data = lines.map((line, index) => line.map((value) => (typeof value === 'number' ? {value} : {value: harmless(String(value)).slice(0, 32_000), type: String, ...(index === 0 && {fontWeight: 'bold'})})));
  return {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    data: await writeExcelFile(data, {columns: columns.map(([title]) => ({width: Math.max(14, Math.min(40, title.length + 6))})), stickyRowsCount: 1}).toBuffer(),
  };
}
