#!/usr/bin/env python3
"""Renders public/resume/preview.webp from the resume PDF, with the phone number taken out.

The phone number may live in the PDF only, never in anything the site shows, so this
finds it on the page, removes it and the separator after it, and re-centers that line.
Run it after replacing the PDF: `npm run resume:preview`. Needs pdftoppm, pdftotext
(poppler) and ImageMagick's `magick`. Paths come from this file's location.
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, 'public', 'resume', 'Mustafa-Nazeer-Resume.pdf')
OUT = os.path.join(ROOT, 'public', 'resume', 'preview.webp')
DPI = 200
PHONE = re.compile(r'\(?\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}')
WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>')


def main() -> int:
    with tempfile.TemporaryDirectory() as tmp:
        bbox = os.path.join(tmp, 'bbox.html')
        page = os.path.join(tmp, 'page')
        subprocess.run(['pdfinfo', PDF], check=True, capture_output=True)
        subprocess.run(['pdftotext', '-bbox', '-f', '1', '-l', '1', PDF, bbox], check=True)
        subprocess.run(['pdftoppm', '-r', str(DPI), '-png', '-singlefile', '-f', '1', '-l', '1', PDF, page], check=True)
        with open(bbox, encoding='utf-8') as f:
            words = [(float(a), float(b), float(c), float(d), t) for a, b, c, d, t in WORD.findall(f.read())]

        hits = [i for i, w in enumerate(words) if PHONE.fullmatch(w[4])]
        if len(hits) != 1:
            print(f'Expected one phone number on the page, found {len(hits)}; not writing a preview.', file=sys.stderr)
            return 1
        i = hits[0]
        ph = words[i]
        line = [w for w in words if abs(w[1] - ph[1]) < 1]
        k = DPI / 72
        pad = 2
        y0 = int((min(w[1] for w in line) - pad) * k)
        y1 = int((max(w[3] for w in line) + pad) * k)
        h = y1 - y0
        lp = int((min(w[0] for w in line) - pad) * k)
        rp = int((max(w[2] for w in line) + pad) * k)
        # Drop the number and the separator after it: keep everything before the number,
        # and everything from the word after that separator on.
        a = int(ph[0] * k)
        nxt = words[i + 2] if i + 2 < len(words) and abs(words[i + 2][1] - ph[1]) < 1 else None
        b = int(nxt[0] * k) if nxt else int(ph[2] * k) + 1
        left, right = a - lp, rp - b
        newx = lp + ((rp - lp) - (left + right)) // 2
        subprocess.run([
            'magick', page + '.png',
            '(', '+clone', '-crop', f'{left}x{h}+{lp}+{y0}', '+repage', ')',
            '(', '-clone', '0', '-crop', f'{right}x{h}+{b}+{y0}', '+repage', ')',
            '(', '-clone', '0', '-fill', 'white', '-draw', f'rectangle {lp},{y0} {rp},{y1}', ')',
            '-delete', '0',
            '(', '-clone', '2', '-clone', '0', '-geometry', f'+{newx}+{y0}', '-composite', ')',
            '(', '-clone', '3', '-clone', '1', '-geometry', f'+{newx + left}+{y0}', '-composite', ')',
            '-delete', '0-3',
            '-strip', '-quality', '82', OUT,
        ], check=True)
    print(f'Wrote {os.path.relpath(OUT, ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
