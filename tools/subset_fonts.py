"""
把台灣圓體縮小成只含網頁用到的字（woff2），輸出到 fonts/。

網頁文字有改動後，重新執行：
  python tools/subset_fonts.py

預設從「下載」資料夾讀取原始 TTF；放在別處的話：
  python tools/subset_fonts.py --src "D:/字型/台灣圓體"
"""
import argparse
import pathlib
import string

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "fonts"

# 原始檔名 -> 輸出檔名
WEIGHTS = {
    "TaiwanPearl-Regular.ttf": "TaiwanPearl-Regular.woff2",
    "TaiwanPearl-SemiBold.ttf": "TaiwanPearl-SemiBold.woff2",
}

# 掃描這些檔案裡出現的字
SCAN = ["*.html", "css/*.css", "js/*.js"]

# 一定保留：英數、常用標點，之後小改文字也比較不會缺字
EXTRA = string.printable + "，。、；：？！「」『』（）《》〈〉…—–・·｜％＋－×÷→←↑↓①②③④⑤⑥⑦⑧⑨⑩０１２３４５６７８９"


def collect_text() -> str:
    chars = set(EXTRA)
    for pattern in SCAN:
        for f in ROOT.glob(pattern):
            chars.update(f.read_text(encoding="utf-8"))
    return "".join(sorted(c for c in chars if c.isprintable() or c == " "))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default=str(pathlib.Path.home() / "Downloads"))
    args = parser.parse_args()
    src = pathlib.Path(args.src)

    text = collect_text()
    OUT.mkdir(exist_ok=True)
    for ttf, woff2 in WEIGHTS.items():
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        font = subset.load_font(str(src / ttf), options)
        subsetter = subset.Subsetter(options)
        subsetter.populate(text=text)
        subsetter.subset(font)
        out = OUT / woff2
        subset.save_font(font, str(out), options)
        print(f"{out.relative_to(ROOT)}  {out.stat().st_size / 1024:.0f} KB")
    print(f"共 {len(text)} 個字元")


if __name__ == "__main__":
    main()
