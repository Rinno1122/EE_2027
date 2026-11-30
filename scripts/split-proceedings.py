"""Cut each EE proceedings paper out of its full volume into proceedings/articles/<id>.pdf.

Search results link to these small per-article PDFs, so a paper opens at its first page in
any PDF viewer (the Adobe Acrobat browser extension and most phone browsers ignore "#page=").

Reads search/articles.json. For every record with "volumePages": [first, last] it copies
those pages (1-based, inclusive) from the PDF named in "volumeUrl".

Usage (needs PyMuPDF:  pip install pymupdf):
    python scripts/split-proceedings.py            # write missing article PDFs
    python scripts/split-proceedings.py --force    # rewrite all of them
"""
import json
import sys
from pathlib import Path
from urllib.parse import unquote

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'proceedings' / 'articles'


def main():
    force = '--force' in sys.argv
    data = json.loads((ROOT / 'search' / 'articles.json').read_text(encoding='utf-8'))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    volumes, written, total = {}, 0, 0
    for a in data['articles']:
        if not a.get('volumePages'):
            continue
        total += 1
        target = ROOT / unquote(a['url'])
        if target.exists() and not force:
            continue
        src = unquote(a['volumeUrl'].split('#')[0])
        if src not in volumes:
            volumes[src] = pymupdf.open(ROOT / src)
        first, last = a['volumePages']
        doc = pymupdf.open()
        doc.insert_pdf(volumes[src], from_page=first - 1, to_page=last - 1)
        doc.set_metadata({
            'title': a['titleEn'] or a['titleHr'],
            'author': ', '.join(a['authors']),
            'subject': f"{a['volumeEn']}, pp. {a['page']}-{a['page'] + last - first}",
            'keywords': ', '.join(a['keywordsEn'] + a['keywordsHr']),
        })
        doc.subset_fonts()  # keep only the glyphs this paper uses (each file carries its own fonts)
        doc.save(target, garbage=4, deflate=True, clean=True)
        doc.close()
        written += 1
    print(f'{written} article PDFs written, {total - written} already present, in {OUT_DIR.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
