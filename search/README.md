# Proceedings article search

The search box on **Previous Conferences → All Past Editions** (`#archive/all-editions`) uses
[Pagefind](https://pagefind.app/). It searches by author name, article title (English and Croatian) and keywords.
It works in both the English and the Croatian version of the page.

## Files

- `search/articles.json`: the catalogue, one record per paper. Each record has the titles, authors,
  keywords and the PDF link (with `#page=N` for papers inside a full proceedings volume).
  The records were extracted from the contents pages and first pages of the PDFs in `proceedings/`.
- `scripts/build-search-index.mjs`: turns the catalogue into the Pagefind index.
- `pagefind/`: the generated index. Commit it, because GitHub Pages serves it as a static folder.

## Add or correct papers

1. Edit `search/articles.json`. To add a paper, copy an existing record and change its fields.
   Give each record a unique `id`.
2. Rebuild the index (Node.js 18 or newer):

   ```bash
   npm install
   npm run build:search
   ```

3. Commit `search/articles.json` and the `pagefind/` folder, then push.

The search code is the last `<script>` block in `index.html`. Its labels in both languages are the `archive.search*` keys
in the `translations` object.
