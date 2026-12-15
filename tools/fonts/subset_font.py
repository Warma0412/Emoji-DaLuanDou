"""Build the game's WOFF2. Run with python tools/fonts/subset_font.py."""
from hashlib import sha256
from pathlib import Path
from time import sleep
from urllib.request import urlopen

from fontTools import subset
from fontTools.ttLib import TTFont


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCE = HERE / "LXGW975YuanSC-700W.ttf"
FONT_DIR = ROOT / "assets" / "fonts"
OUTPUT = FONT_DIR / "round.woff2"
REV = "37b753f408b25d3ab3d25cbddb5dd9dacca0289a"
SOURCE_URL = f"https://raw.githubusercontent.com/lxgw/975Yuan/{REV}/TTF/{SOURCE.name}"
DIGEST = "f392de4cba941f3c44c7770cfed7ac3c658b46b7e3a4b2546fe155010109d403"


def ensure_source():
    if SOURCE.exists():
        data = SOURCE.read_bytes()
    else:
        for attempt in range(3):
            try:
                with urlopen(SOURCE_URL, timeout=90) as response:
                    data = response.read()
                break
            except OSError as exc:
                if attempt == 2:
                    raise SystemExit(f"{exc}\nDownload {SOURCE_URL} to {SOURCE}") from exc
                sleep(2)
    if sha256(data).hexdigest() != DIGEST:
        raise ValueError(f"Unexpected font checksum for {SOURCE.name}")
    if not SOURCE.exists():
        SOURCE.write_bytes(data)


def game_characters():
    # Keep printable ASCII for runtime values, along with Chinese and punctuation.
    wanted = set(range(32, 127))
    files = [ROOT / "index.html", ROOT / "style.css", ROOT / "placement.css", *sorted((ROOT / "js").glob("*.js"))]
    for path in files:
        for c in path.read_text(encoding="utf-8-sig"):
            if ("\u00a0" <= c <= "\u22ff" or "\u3000" <= c <= "\u9fff"
                    or "\uf900" <= c <= "\ufaff" or "\uff01" <= c <= "\uffef"
                    or "\U00020000" <= c <= "\U000323af"):
                wanted.add(ord(c))
    return wanted


def build():
    ensure_source()
    license_text = (FONT_DIR / "OFL.txt").read_text(encoding="utf-8")
    with TTFont(SOURCE, recalcTimestamp=False) as font:
        wanted = game_characters()
        missing = wanted.difference(font.getBestCmap())
        if missing:
            print("System fallback:", " ".join(f"U+{n:04X}" for n in sorted(missing)))
        options = subset.Options()
        options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
        sub = subset.Subsetter(options=options)
        sub.populate(unicodes=wanted)
        sub.subset(font)
        # Use a project-specific name and carry the license even in an embedded copy.
        for name_id, value in {
            1: "EmojiDaLuanDou Round", 2: "Bold", 3: "EmojiDaLuanDouRound-Bold-26.207",
            4: "EmojiDaLuanDou Round Bold", 6: "EmojiDaLuanDouRound-Bold", 13: license_text,
        }.items():
            font["name"].setName(value, name_id, 3, 1, 0x409)
        font.flavor = "woff2"
        font.save(OUTPUT)
    with TTFont(OUTPUT) as result:
        assert set(result.getBestCmap()) >= wanted - missing
        print(f"{OUTPUT.name}: {len(result.getBestCmap())} characters, {OUTPUT.stat().st_size} bytes")


if __name__ == "__main__":
    build()
