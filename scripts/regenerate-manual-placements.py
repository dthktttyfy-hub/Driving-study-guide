# Regenerate the manual figure crops from the pinned PDF.
#
# The versioned inventory (src/curriculum/manual-placements.json) records every
# image placement printed in the manual with its source bounding box. The figure
# catalog (src/curriculum/manual-figures.json) records the crop box each bundled
# figure was rendered from. This tool re-renders those crops and then verifies
# the per-page placement counts against the inventory, so a manual update or a
# new crop can be reproduced from the PDF alone.
#
# Requirements: Python 3 with PyMuPDF (pip install pymupdf).
# Usage:
#   python scripts/regenerate-manual-placements.py            # re-render crops + verify
#   python scripts/regenerate-manual-placements.py --check    # verify only
import json, os, sys
import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, 'public', 'manual', 'driver-license-manual-2025-english.pdf')
INVENTORY = os.path.join(ROOT, 'src', 'curriculum', 'manual-placements.json')
FIGURES = os.path.join(ROOT, 'src', 'curriculum', 'manual-figures.json')
OUT = os.path.join(ROOT, 'public', 'manual')
SCALE = 2.6

def placements_from_pdf(doc):
    found = {}
    for page_number in range(doc.page_count):
        for index, info in enumerate(doc[page_number].get_image_info(xrefs=True), 1):
            found[f'{page_number + 1}.{index}'] = { 'page': page_number + 1, 'index': index, 'bbox': list(info['bbox']) }
    return found

def verify(inventory, found):
    problems = []
    if len(inventory['placements']) != len(found):
        problems.append(f"inventory records {len(inventory['placements'])} placements, the PDF prints {len(found)}")
    for entry in inventory['placements']:
        current = found.get(entry['id'])
        if current is None:
            problems.append(f"{entry['id']} is recorded but not printed")
            continue
        if [round(v, 2) for v in current['bbox']] != [round(v, 2) for v in entry['bbox']]:
            problems.append(f"{entry['id']} bbox {entry['bbox']} does not match the PDF box {[round(v, 2) for v in current['bbox']]}")
    return problems

def render_crops(doc, figures):
    for figure_id, figure in figures.items():
        crop = figure.get('crop')
        if not crop:
            continue
        x, y, width, height = crop
        page = doc[figure['page'] - 1]
        pix = page.get_pixmap(matrix=pymupdf.Matrix(SCALE, SCALE), clip=pymupdf.Rect(x, y, x + width, y + height), alpha=False)
        name = (figure.get('file') or figure_id) + ('.jpg' if figure.get('format') == 'jpeg' else '.png')
        target = os.path.join(OUT, name)
        if figure.get('format') == 'jpeg':
            pix.save(target, jpg_quality=72)
        else:
            pix.save(target)
        print('rendered', name, [round(v, 1) for v in crop])

def main():
    check_only = '--check' in sys.argv
    doc = pymupdf.open(PDF)
    inventory = json.load(open(INVENTORY))
    figures = json.load(open(FIGURES))
    problems = verify(inventory, placements_from_pdf(doc))
    if problems:
        for problem in problems:
            print('MISMATCH:', problem)
        sys.exit(1)
    print(f"verified {len(inventory['placements'])} placements against the pinned PDF")
    if not check_only:
        render_crops(doc, figures)

if __name__ == '__main__':
    main()
