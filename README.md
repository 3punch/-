# چهارراه

بازی داستان تعاملی شاخه‌ای. داستان با `ink` نوشته می‌شود، پوستهٔ وب با Vite و inkjs.

چهار سناریو، هر کدام سه اپیزود و چهار پایان (روی هم ۱۶ پایان):

| سناریو | شخصیت | پایان‌ها |
| --- | --- | --- |
| `aida` — نسخهٔ نهایی | آیدا، دانشجوی ارشد | `aida_kept` نمره · `aida_spent` تاریخ جدید · `aida_broke` قبول · `aida_redone` عدد واقعی |
| `saman` — شیفت پنج | سامان، رانندهٔ تاکسی شب | `saman_returned` پاکت برگشت · `saman_late` پاکت دیر رسید · `saman_kept` پاکت ماند · `saman_both` هر دو |
| `narges` — تخت خالی | نرگس، پرستار اورژانس | `narges_kept` تخت هفت · `narges_spent` تخت خالی · `narges_broke` برگهٔ جور شده · `narges_two` دو تخت |
| `kian` — لیست ۱۸ نفره | کیان، مربی آکادمی فوتبال | `kian_kept` آرش · `kian_spent` پارسا · `kian_broke` سینا · `kian_nineteen` نوزدهمی |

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
- `web/public/art/` تصویرسازی صحنه‌ها (SVG)، `web/public/story/` خروجی کامپایل.
