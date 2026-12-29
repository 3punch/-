# چهارراه

بازی داستان تعاملی شاخه‌ای. داستان با `ink` نوشته می‌شود، پوستهٔ وب با Vite و inkjs.

## اجرا

    npm install
    npm run dev        # پیش‌نمایش توسعه
    npm run build      # کامپایل story/*.ink و بیلد استاتیک در web/dist

## تست‌ها

    npm run coverage   # tools/coverage.py: پوشش پایان‌ها و گره‌های یتیم
    npm run lint:fa    # tools/lint_fa.py: نیم‌فاصله، نقل‌قول، طول گره
    npm run typecheck  # tsc روی web/src

## ساختار

- `story/` منبع روایت (ink). `_common.ink` متغیرهای مشترک، هر سناریو یک فایل.
- `tools/` کامپایل و تست‌های پوشش و لینت فارسی.
- `web/` پوستهٔ RTL، ذخیرهٔ IndexedDB، فونت وزیرمتن (SIL OFL).
