/** SRU Buddy writes Markdown. WhatsApp has its own small set of marks, and no tables, headings or named links. */

const ENTITIES = {'&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'"};
const BOLD = '\u0001';

const link = (_, label, url) => {
  if (!/^https?:\/\//i.test(url)) return label;
  const bare = (value) => value.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '').toLowerCase();
  return bare(label) === bare(url) ? url : `${label}: ${url}`;
};

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
const bold = (text) => `${BOLD}${text.replaceAll(BOLD, '')}${BOLD}`;

/** A table row becomes its first cell in bold, with the others named by their column. */
function table(lines) {
  const [head, ...rows] = lines.filter((line) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(line)).map(cells);
  return rows.map(([first, ...rest]) => {
    if (rest.length === 1) return `• ${bold(first)}: ${rest[0]}`;
    const named = rest.map((cell, index) => (cell && cell !== '—' ? `${head[index + 1]}: ${cell}` : '')).filter(Boolean);
    return named.join(' · ').length < 70 ? `• ${bold(first)}: ${named.join(' · ')}` : `${bold(first)}\n${named.join('\n')}\n`;
  }).join('\n');
}

export function toWhatsApp(markdown) {
  const text = String(markdown ?? '')
    .replace(/\r\n?/g, '\n')
    // SRU Buddy's internal source marks, which its website hides too
    .replace(/[ \t]?\[f(?:act)?(?:\.\w+)+[ \t]*\|[^[\]\n|]{1,80}\|\s*source:[^[\]\n]{1,450}\](?!\()/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^<>\n]*>/gi, '')
    .replace(/&(?:amp|lt|gt|nbsp|quot|#39);/g, (entity) => ENTITIES[entity])
    .replace(/!\[[^\]\n]*\]\([^)\n]*\)/g, '')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)(?:\s+"[^"\n]*")?\)/g, link)
    .replace(/\*{2,3}(?=\S)([^\n]*?\S)\*{2,3}/g, `${BOLD}$1${BOLD}`)
    .replace(/~~(?=\S)([^\n]*?\S)~~/g, '~$1~')
    .replace(/(^|[\s(])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?=[\s).,;:!?]|$)/gm, '$1_$2_');

  const out = [];
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const block = [];
      while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) block.push(lines[index++]);
      index -= 1;
      out.push(table(block));
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push('');
    } else if (/^\s*#{1,6}\s+\S/.test(line)) {
      out.push(bold(line.replace(/^\s*#+\s+/, '').replace(/\s+#+\s*$/, '').trim()));
    } else {
      out.push(line.replace(/^(\s*)[-*+]\s+(?=\S)/, (_, indent) => `${indent.length > 1 ? '   ' : ''}• `).trimEnd());
    }
  }
  return out.join('\n').replaceAll(BOLD, '*').replace(/\n{3,}/g, '\n\n').trim();
}

/** Cuts at a word, and says so with an ellipsis. */
export function shorten(text, limit) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:(–-]+$/, '').replace(/[\uD800-\uDBFF]$/, '')}…`;
}

/** Splits long text at paragraphs, then lines, then words. */
export function split(text, limit = 4096) {
  const parts = [];
  let rest = text;
  while (rest.length > limit) {
    const window = rest.slice(0, limit);
    const at = ['\n\n', '\n', ' '].map((mark) => window.lastIndexOf(mark)).find((found) => found > limit / 3) ?? limit;
    parts.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  return rest ? [...parts, rest] : parts;
}
