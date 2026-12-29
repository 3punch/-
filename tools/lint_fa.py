#!/usr/bin/env python3
"""لینت فارسی داستان (سند طراحی، بخش ۱۳).

  - نیم‌فاصله: «می شود» / «نمی شود» / «ها » به‌جای «می‌شود» / «نمی‌شود» / «ها»
  - نقل‌قول: کوتیشن انگلیسی " به‌جای « »
  - طول گره: متن نمایشی هر گره ≤ ۱۲۰۰ نویسه (همان سقف coverage)

خروجی سبز یعنی متن آمادهٔ بازبینی است.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORY = ROOT / "story"
MAX_KNOT_CHARS = 1200

# الگوهای نیم‌فاصلهٔ اشتباه: فاصله به‌جای ZWNJ
# فقط کلمهٔ مستقل (بعد از فاصله/ابتدای خط) که باید به پیشوند/پسوند با نیم‌فاصله چسبیده باشد
HALF_SPACE_PATTERNS = [
    (re.compile(r"(?:^|(?<=\s))(می|نمی)\s+(?=\S)"), "«می/نمی» جدا: باید «می‌شود» با نیم‌فاصله باشد"),
    (re.compile(r"(?<=\S)\s(ها|تر|ترین)(?=[\s،.!؟:]|$)"), "پسوند جدا: باید با نیم‌فاصله چسبیده باشد (مثلاً «انتخاب‌ها»)"),
]
# خطوطی که کد ink هستند (کامنت، انتساب، دایورت، تگ) از کنترل نقل‌قول و فاصله معاف‌اند
CODE_RE = re.compile(r"^\s*(//|VAR\b|CONST\b|~|->|#|\+|\*|=)")

KNOT_RE = re.compile(r"^===\s*(\w+)\s*===")


def main():
    failures: list[str] = []
    files = sorted(STORY.glob("*.ink"))
    for path in files:
        knot = "(سربرگ)"
        chars = 0
        for i, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            m = KNOT_RE.match(line)
            if m:
                if chars > MAX_KNOT_CHARS:
                    failures.append(
                        f"{path.name}: گرهٔ «{knot}» {chars} نویسه دارد "
                        f"(سقف {MAX_KNOT_CHARS})"
                    )
                knot = m.group(1)
                chars = 0
                continue
            stripped = line.strip()
            if stripped and not CODE_RE.match(line):
                chars += len(stripped)
            if CODE_RE.match(line):
                continue
            for pat, msg in HALF_SPACE_PATTERNS:
                if pat.search(line):
                    failures.append(f"{path.name}:{i} [{knot}] {msg}: «{line.strip()[:60]}»")
            if '"' in line:
                failures.append(
                    f"{path.name}:{i} [{knot}] کوتیشن انگلیسی به‌جای « »: «{line.strip()[:60]}»"
                )
        if chars > MAX_KNOT_CHARS:
            failures.append(
                f"{path.name}: گرهٔ «{knot}» {chars} نویسه دارد (سقف {MAX_KNOT_CHARS})"
            )
    if failures:
        print("✗ لینت فارسی:")
        for f in failures:
            print(f"  - {f}")
        return 1
    print("✓ لینت فارسی سبز: نیم‌فاصله و نقل‌قول درست، طول گره‌ها در سقف.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
