# ارزیاب

سامانه داخلی جذب و ارزیابی همکاران (نسخه وب، راست‌چین).

## اجرا

```bash
cd app
npm install
npm run dev
```

نسخه نمایشی است: داده‌ها در localStorage همان مرورگر ذخیره می‌شوند. از «تنظیمات ← مدیریت» می‌توان داده‌های نمونه را برگرداند.

## حساب‌های نمونه

| ایمیل | رمز | نقش |
|---|---|---|
| ceo@algonet.ir | Arzyab@1405 | مدیرعامل |
| mohebali@algonet.ir | Arzyab@1405 | منابع انسانی |
| sudabeh@algonet.ir | Arzyab@1405 | روان‌شناختی و سرپرست فنی |
| shahed@algonet.ir | Arzyab@1405 | سرپرست تیم |
| nima@algonet.ir | Temp-1405 | سرپرست فنی (رمز موقت، در ورود اول رمز جدید می‌سازد) |
| reza@algonet.ir | Arzyab@1405 | همکار بدون دسترسی به پنل |

## فناوری

Vite، React 19، TypeScript، Tailwind CSS v4، کامپوننت‌های Radix به سبک shadcn، motion، نمودارهای bklit، فونت Vazir FD-WOL و Inter.

## انتشار

فایل `.github/workflows/pages.yml` بعد از ادغام در `main` نسخه ساخته‌شده را روی GitHub Pages منتشر می‌کند. یک بار باید در Settings ← Pages منبع را «GitHub Actions» گذاشت.
