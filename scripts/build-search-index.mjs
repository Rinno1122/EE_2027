// Builds the Pagefind search index for the "Previous Conferences" article search.
//
// Source data: search/articles.json (one record per paper: titles, authors, keywords, PDF link).
// Output:      pagefind/  (static index served by GitHub Pages, loaded by index.html)
//
// Usage:  npm install   (once)
//         npm run build:search
//
// The site is a single bilingual page, so articles are indexed as custom records
// instead of crawled HTML pages. Each record holds both the English and Croatian
// title so the same index answers queries typed in either language.

import { readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as pagefind from 'pagefind';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'pagefind');

// "Bošnjaković" -> "Bosnjakovic", so visitors can search without Croatian diacritics.
const fold = (s) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'dj')
    .replace(/Đ/g, 'Dj');

const withFolded = (s) => {
  const f = fold(s);
  return f === s ? s : `${s} ${f}`;
};

const { articles } = JSON.parse(await readFile(path.join(root, 'search', 'articles.json'), 'utf8'));

const { index, errors } = await pagefind.createIndex({
  forceLanguage: 'en',
  // Keeps "PV/T", "CO2", "ISO 9459-2" etc. searchable as written.
  includeCharacters: '/-',
});
if (errors.length) throw new Error(errors.join('\n'));

for (const a of articles) {
  const keywords = [...a.keywordsEn, ...a.keywordsHr];
  const content = [
    withFolded(a.titleEn),
    a.titleHr && withFolded(a.titleHr),
    withFolded(a.authors.join(', ')),
    keywords.length && withFolded(keywords.join(', ')),
    a.edition,
  ]
    .filter(Boolean)
    .join('. ');

  const { errors: recErrors } = await index.addCustomRecord({
    url: `/${a.id}`,
    content,
    language: 'en',
    meta: {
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
    },
    filters: { edition: [a.edition] },
    sort: { year: String(a.year) },
  });
  if (recErrors.length) throw new Error(`${a.id}: ${recErrors.join('\n')}`);
}

await rm(outputPath, { recursive: true, force: true });
const { errors: writeErrors } = await index.writeFiles({ outputPath });
if (writeErrors.length) throw new Error(writeErrors.join('\n'));
await pagefind.close();

console.log(`Indexed ${articles.length} articles into ${path.relative(root, outputPath)}/`);
