#!/usr/bin/env python3
"""Tworzy PDF regulaminu i polityki prywatności z treści w dist/konfiguracja.js.

Użycie: python3 scripts/dokumenty_pdf.py   (wymaga reportlab i fontu Carlito)
Nazwy plików są te same, co w dist/app.js.
"""
import json, re, subprocess
from pathlib import Path
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, HRFlowable, KeepTogether, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle)

ROOT = Path(__file__).resolve().parent.parent
FONTS = '/usr/share/fonts/truetype/crosextra/Carlito-%s.ttf'
for name, file in (('Text', 'Regular'), ('Bold', 'Bold')):
    pdfmetrics.registerFont(TTFont(name, FONTS % file))
pdfmetrics.registerFontFamily('Text', normal='Text', bold='Bold', italic='Text', boldItalic='Bold')
GREEN, INK, GRAY, LINE = HexColor('#2E7D6B'), HexColor('#1F2A33'), HexColor('#5B6875'), HexColor('#C9D2DA')
S = lambda name, **k: ParagraphStyle(name, fontName='Text', fontSize=11, leading=15, textColor=INK, alignment=TA_LEFT, **k)
body, item = S('b', spaceAfter=6), S('i', leftIndent=18, firstLineIndent=-18, spaceAfter=6)
bullet = S('u', leftIndent=32, firstLineIndent=-12, spaceAfter=5)
note = ParagraphStyle('n', parent=body, fontSize=10, leading=13.5, textColor=GRAY)
head = ParagraphStyle('h', parent=body, fontName='Bold', fontSize=14, leading=18, spaceBefore=12, spaceAfter=7, keepWithNext=1)
title = ParagraphStyle('t', parent=body, fontName='Bold', fontSize=21, leading=25, spaceAfter=6)
label = ParagraphStyle('l', parent=body, fontName='Bold', fontSize=9, leading=12, textColor=GREEN, spaceAfter=2)


def read(key):
    script = "globalThis.window={};require('vm').runInThisContext(require('fs').readFileSync('dist/konfiguracja.js','utf8'));process.stdout.write(JSON.stringify(window.RAWCRAFT_USTAWIENIA[%s]))" % json.dumps(key)
    return json.loads(subprocess.run(['node', '-e', script], cwd=ROOT, check=True, capture_output=True, text=True).stdout).strip()


def esc(text):
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def build(file, running, big, version, facts, intro, text, heading):
    def page(canvas, doc):
        canvas.saveState(); w, h = A4
        canvas.setFont('Bold', 9); canvas.setFillColor(GREEN); canvas.drawString(56, h - 34, 'RAWCRAFT')
        canvas.setFont('Text', 9); canvas.setFillColor(GRAY); canvas.drawRightString(w - 56, h - 34, running)
        canvas.setStrokeColor(LINE); canvas.line(56, h - 42, w - 56, h - 42); canvas.line(56, 44, w - 56, 44)
        canvas.drawString(56, 31, 'rawcraft.pl  •  rawcraft@gmail.com'); canvas.drawRightString(w - 56, 31, 'Strona %d' % doc.page)
        canvas.restoreState()
    doc = BaseDocTemplate(str(ROOT / 'dist/dokumenty' / file), pagesize=A4, leftMargin=56, rightMargin=56, topMargin=60, bottomMargin=60,
                          title=big.replace('\n', ' '), author='RawCraft', subject=version, invariant=1)
    doc.addPageTemplates(PageTemplate(frames=[Frame(56, 56, A4[0] - 112, A4[1] - 112, 0, 0, 0, 0)], onPage=page))
    story = [Paragraph(esc(big).replace('\n', '<br/>'), title), Paragraph(esc(version), note), HRFlowable(width='100%', thickness=1.6, color=GREEN, spaceBefore=6, spaceAfter=10)]
    if facts:
        cells = [[Paragraph(esc(k), label), Paragraph(esc(v), body)] for k, v in facts]
        rows = [[cells[i], cells[i + 1] if i + 1 < len(cells) else ''] for i in range(0, len(cells), 2)]
        story += [Table(rows, colWidths=[(A4[0] - 112) / 2] * 2, style=TableStyle([('BACKGROUND', (0, 0), (-1, -1), HexColor('#EFF3F6')), ('GRID', (0, 0), (-1, -1), .6, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                                                                                      ('LEFTPADDING', (0, 0), (-1, -1), 10), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 3)])), Spacer(1, 9)]
    story += [Paragraph(esc(line), body) for line in intro]
    form = False
    for block in re.split(r'\n\s*\n', text):
        lines = [line.strip() for line in block.strip().split('\n') if line.strip()]
        if not lines:
            continue
        if lines[0].startswith('ZAŁĄCZNIK'):
            form = True
            story += [PageBreak(), Paragraph(esc(lines[0]), label), Paragraph(esc(lines[1]), head)]
            lines = lines[2:]
        for line in ([' '.join(lines)] if not form else lines):
            if re.match(heading, line):
                story.append(Paragraph(esc(line), head))
            elif re.match(r'\d+\.\s', line):
                number, rest = line.split(' ', 1)
                story.append(Paragraph('<font name="Bold">%s</font> %s' % (number, esc(rest)), item))
            elif line.startswith('• '):
                story.append(Paragraph('•&nbsp;&nbsp;' + esc(line[2:]), bullet))
            else:
                story.append(Paragraph(esc(line), body))
    doc.build(story)


def main():
    rules = read('regulamin'); start = rules.index('§ 1.'); top = [l.strip() for l in rules[:start].split('\n') if l.strip()]
    facts = [tuple(l.split(': ', 1)) for l in top if re.match(r'[A-ZĄĆĘŁŃÓŚŹŻ /]+: ', l)]
    build('regulamin-rawcraft-v1-6.pdf', 'Regulamin serwera i doładowań', 'Regulamin serwera,\nstrony i doładowań RawCraft', top[1], facts,
          [l for l in top[2:] if not re.match(r'[A-ZĄĆĘŁŃÓŚŹŻ /]+: ', l)], rules[start:], r'§ \d+\. ')
    privacy = read('polityka_prywatnosci'); start = privacy.index('1. O czym informuje'); top = [l.strip() for l in privacy[:start].split('\n') if l.strip()]
    facts = [tuple(l.split(': ', 1)) for l in top if re.match(r'(ADMINISTRATOR|KONTAKT|ADRES KORESPONDENCYJNY|SERWER): ', l)]
    version = next(l for l in top if l.startswith('Obowiązuje'))
    build('polityka-prywatnosci-rawcraft-2027-01-01.pdf', 'Polityka prywatności', 'Polityka prywatności\ni plików cookies', version, facts, [l for l in top if l.startswith('W SKRÓCIE')], privacy[start:], r'\d+\. (?:[^.]|\.pl){3,70}$')


if __name__ == '__main__':
    main()
