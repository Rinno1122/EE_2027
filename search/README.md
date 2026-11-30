# Proceedings article search

The search box on **Previous Conferences → All Past Editions** (`#archive/all-editions`) uses
[Pagefind](https://pagefind.app/). It searches by author name, article title (English and Croatian) and keywords.
It works in both the English and the Croatian version of the page.

## Files

- `search/articles.json`: the catalogue, one record per paper. Each record has the titles, authors,
  keywords and the PDF link. The records were extracted from the contents pages and first pages
  of the PDFs in `proceedings/`. EuroSun 2012 records also have an `abstract` (most EuroSun papers
  have no keywords). The abstract is searchable but not shown, and it ranks below title, author
  and keyword matches.
- `proceedings/articles/`: one PDF per EE paper, cut out of the full volumes. Search results link here,
  because the Adobe Acrobat browser extension and most phone browsers ignore `#page=` links into a
  full volume. Records of these papers also keep `volumeUrl` (full volume at the right page) and
  `volumePages` (first and last page of the paper in the full volume PDF).
- `scripts/split-proceedings.py`: creates the files in `proceedings/articles/` from `volumePages`.
- `scripts/build-search-index.mjs`: turns the catalogue into the Pagefind index.
- `pagefind/`: the generated index. Commit it, because GitHub Pages serves it as a static folder.

## Add or correct papers

1. Edit `search/articles.json`. To add a paper, copy an existing record and change its fields.
   Give each record a unique `id`. For a paper inside a full volume, set `url` to
   `proceedings/articles/<id>.pdf` and fill in `volumeUrl` and `volumePages`.
2. Create the missing article PDFs (Python with PyMuPDF: `pip install pymupdf`):

   ```bash
   python scripts/split-proceedings.py
   ```

3. Rebuild the index (Node.js 18 or newer):

   ```bash
   npm install
   npm run build:search
   ```

4. Commit `search/articles.json`, `proceedings/articles/` and the `pagefind/` folder, then push.

The search code is the last `<script>` block in `index.html`. Its labels in both languages are the `archive.search*` keys
in the `translations` object.
