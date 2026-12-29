#!/usr/bin/env python3
"""تست پوشش داستان (سند طراحی، بخش ۱۰.۴).

برای هر فایل سناریویی در story/ (به‌جز فایل‌های _common):
  ۱. هر گره === ending_* === دست‌کم یک مسیر قانونی از نقطهٔ شروع دارد
  ۲. هیچ گرهٔ یتیمی نیست (همه از شروع دست‌یافتنی‌اند)
  ۳. هر انتخاب #timed دست‌کم دو گزینه دارد
  ۴. طول متن هر گره ≤ ۱۲۰۰ نویسه
  ۵. هیچ انتخاب سنگینی (#timed / #silence) بدون اثر روی فلگ یا اعتماد نیست
  ۶. هر پایان با ~ ending = "..." و -> END بسته می‌شود

خروجی سبز (exit 0) یعنی سناریو «تمام» حساب می‌شود.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORY = ROOT / "story"
MAX_KNOT_CHARS = 1200

KNOT_RE = re.compile(r"^===\s*(\w+)\s*===")
DIVERT_RE = re.compile(r"->\s*(\w+)")
CHOICE_RE = re.compile(r"^\s*\+\s")
TIMED_RE = re.compile(r"#timed:(\d+)")
SILENCE_RE = re.compile(r"#silence\b")
ASSIGN_RE = re.compile(r"^\s*~\s*(\w+)")
EFFECT_RE = re.compile(r"^\s*~\s*(flag_|trust_)\w+")


class Knot:
    def __init__(self, name):
        self.name = name
        self.lines = []          # همهٔ خطوط بدنه
        self.text_chars = 0      # نویسه‌های متن نمایشی
        self.diverts = []
        self.choices = []        # (خط انتخاب، بدنهٔ خطوط انتخاب)
        self.has_ending_assign = False
        self.has_end = False


def parse(path: Path):
    knots = {}
    order = []
    current = None
    top_divert = None
    for raw in path.read_text(encoding="utf-8").splitlines():
        m = KNOT_RE.match(raw)
        if m:
            current = Knot(m.group(1))
            knots[current.name] = current
            order.append(current.name)
            continue
        if current is None:
            d = DIVERT_RE.search(raw)
            if d and top_divert is None:
                top_divert = d.group(1)
            continue
        current.lines.append(raw)
        if DIVERT_RE.search(raw):
            current.diverts.extend(DIVERT_RE.findall(raw))
        if re.search(r"~\s*ending\s*=", raw):
            current.has_ending_assign = True
        if re.search(r"->\s*END\b", raw):
            current.has_end = True
        if CHOICE_RE.match(raw):
            current.choices.append((raw, []))
        elif current.choices and not re.match(r"^\s*\+\s", raw):
            # بدنهٔ انتخاب جاری تا انتخاب بعدی یا پایان گره
            if current.choices:
                current.choices[-1][1].append(raw)
        # شمارش متن نمایشی: خطوطی که متن‌اند (نه تگ/انتساب/دایورت/انتخاب)
        stripped = raw.strip()
        if stripped and not stripped.startswith(("#", "~", "->", "+", "=")):
            current.text_chars += len(stripped)
    return knots, order, top_divert


def check_file(path: Path, failures: list[str], notes: list[str]):
    knots, order, top_divert = parse(path)
    if not order:
        failures.append(f"{path.name}: هیچ گره‌ای پیدا نشد")
        return
    entry = top_divert or order[0]

    # دست‌یافتنی از نقطهٔ شروع
    reachable = set()
    stack = [entry]
    while stack:
        n = stack.pop()
        if n in reachable or n not in knots:
            continue
        reachable.add(n)
        stack.extend(knots[n].diverts)

    for name in order:
        k = knots[name]
        if name not in reachable:
            failures.append(f"{path.name}: گرهٔ یتیم «{name}» از شروع دست‌یافتنی نیست")
        if k.text_chars > MAX_KNOT_CHARS:
            failures.append(
                f"{path.name}: گرهٔ «{name}» {k.text_chars} نویسه دارد "
                f"(سقف {MAX_KNOT_CHARS})"
            )

    endings = [n for n in order if n.startswith("ending_")]
    if not endings:
        failures.append(f"{path.name}: هیچ گرهٔ ending_* نیست")
    for e in endings:
        k = knots[e]
        if e not in reachable:
            failures.append(f"{path.name}: پایان «{e}» هیچ مسیری ندارد")
        if not k.has_ending_assign:
            failures.append(f"{path.name}: پایان «{e}» متغیر ending را ست نمی‌کند")
        if not k.has_end:
            failures.append(f"{path.name}: پایان «{e}» به -> END ختم نمی‌شود")

    for name in order:
        k = knots[name]
        for line, body in k.choices:
            heavy = TIMED_RE.search(line) or SILENCE_RE.search(line)
            if heavy:
                if len(k.choices) < 2:
                    failures.append(
                        f"{path.name}: انتخاب سنگین در «{name}» فقط یک گزینه دارد"
                    )
                body_text = "\n".join(body)
                if not EFFECT_RE.search(body_text):
                    failures.append(
                        f"{path.name}: انتخاب سنگین در «{name}» روی فلگ/اعتماد اثر ندارد"
                    )
    notes.append(
        f"{path.name}: {len(order)} گره، {len(endings)} پایان، "
        f"شروع: {entry}"
    )


def main():
    failures: list[str] = []
    notes: list[str] = []
    files = sorted(p for p in STORY.glob("*.ink") if not p.name.startswith("_"))
    if not files:
        print("هیچ فایل سناریویی در story/ نیست.")
        return 1
    for f in files:
        check_file(f, failures, notes)
    for n in notes:
        print(f"  {n}")
    if failures:
        print("\n✗ پوشش قرمز:")
        for f in failures:
            print(f"  - {f}")
        return 1
    print("\n✓ پوشش سبز: همهٔ پایان‌ها دست‌یافتنی، بدون گرهٔ یتیم، "
          "انتخاب‌های سنگین اثرگذار.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
