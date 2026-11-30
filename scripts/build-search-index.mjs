// Builds the Pagefind search index for the "Previous Conferences" article search.
//
// Source data: search/articles.json (one record per paper: titles, authors, keywords, abstract, PDF link).
// Output:      pagefind/  (static index served by GitHub Pages, loaded by index.html)
//
// Usage:  npm install   (once)
//         npm run build:search
//
// The site is a single bilingual page, so each article is indexed as a small generated HTML
// document instead of a crawled page. Each document holds both the English and Croatian title,
// so the same index answers queries typed in either language. Weights rank matches in the
// title and author names above keywords, and keywords above the abstract.

import { readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as pagefind from 'pagefind';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'pagefind');

// "Bošnjaković" -> "Bosnjakovic", so visitors can search without Croatian diacritics.
// "đ" has no Unicode decomposition, so both common spellings are indexed: "Đurđević" -> "Djurdjevic", "Durdevic".
const fold = (s, d) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, d)
    .replace(/Đ/g, d.toUpperCase().slice(0, 1) + d.slice(1));

const withFolded = (s) => [...new Set([s, fold(s, 'dj'), fold(s, 'd')])].join(' ');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const weighted = (weight, text) => (text ? `<p data-pagefind-weight="${weight}">${esc(withFolded(text))}</p>` : '');

const metaTag = (key, value) => `<span data-pagefind-meta="${key}[data-value]" data-value="${esc(value)}"></span>`;

const { articles } = JSON.parse(await readFile(path.join(root, 'search', 'articles.json'), 'utf8'));

const { index, errors } = await pagefind.createIndex({
  forceLanguage: 'en',
  // Keeps "PV/T" searchable as written. Hyphens still split words, so "Međimurec" finds "Gaurina-Međimurec".
  includeCharacters: '/',
});
if (errors.length) throw new Error(errors.join('\n'));

for (const a of articles) {
  const meta = {
    title: a.titleEn || a.titleHr,
    titleEn: a.titleEn,
    titleHr: a.titleHr,
    authors: a.authors.join(', '),
    keywordsEn: a.keywordsEn.join(', '),
    keywordsHr: a.keywordsHr.join(', '),
    edition: a.edition,
    volumeEn: a.volumeEn,
    volumeHr: a.volumeHr,
    page: a.page ? String(a.page) : '',
    pdf: a.url,
    volumePdf: a.volumeUrl || '',
  };
  const html = `<html lang="en"><body>
    ${weighted(10, a.titleEn)}
    ${weighted(10, a.titleHr)}
    ${weighted(8, a.authors.join(', '))}
    ${weighted(5, [...a.keywordsEn, ...a.keywordsHr].join(', '))}
    ${weighted(1, a.abstract)}
    <p data-pagefind-weight="1">${esc(a.edition)}</p>
    ${Object.entries(meta).map(([k, v]) => metaTag(k, v)).join('')}
    <span data-pagefind-filter="edition[data-value]" data-value="${esc(a.edition)}"></span>
    <span data-pagefind-sort="year[data-value]" data-value="${a.year}"></span>
  </body></html>`;

  const { errors: recErrors, file } = await index.addHTMLFile({ url: `/${a.id}`, content: html });
  if (recErrors.length) throw new Error(`${a.id}: ${recErrors.join('\n')}`);
  if (file.meta.pdf !== a.url) throw new Error(`${a.id}: metadata was not captured`);
}

await rm(outputPath, { recursive: true, force: true });
const { errors: writeErrors } = await index.writeFiles({ outputPath });
if (writeErrors.length) throw new Error(writeErrors.join('\n'));
await pagefind.close();

console.log(`Indexed ${articles.length} articles into ${path.relative(root, outputPath)}/`);
