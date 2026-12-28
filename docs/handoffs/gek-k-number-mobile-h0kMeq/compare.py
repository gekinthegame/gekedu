"""Read-only comparison of the 15 #3898 JPEG captures. Pillow, RGB values."""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

root = Path(__file__).resolve().parent
source = root.parent / 'gek-k-cs-mobile-sxlskF/evidence/chrome'
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'evidence/chrome'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compare(original):
    current = output / original.name
    before, after = digest(original), digest(current)
    record = dict(file=original.name, before=before, after=after)
    with Image.open(original) as a, Image.open(current) as b:
        assert a.size == b.size and a.mode == b.mode == 'RGB'
        pixels = ImageChops.difference(a, b)
        record['differenceBounds'] = pixels.getbbox()
        record['maxChannelDelta'] = max(high for low, high in pixels.getextrema())
        record['meanAbsoluteDelta'] = ImageStat.Stat(pixels).mean
        # The first answer lies below this line in each of these five 320-wide scenes.
        if a.width == 320:
            start = 288
            record['identicalFromRow288'] = pixels.crop((0, start, *a.size)).getbbox() is None
            assert record['identicalFromRow288'], original.name
        else:
            assert pixels.getbbox() is None, original.name
    return record


records = [compare(p) for p in sorted(source.glob('*.jpg'))]
assert len(records) == 15
json.dump(records, sys.stdout, indent=2)
sys.stdout.write("\n")
