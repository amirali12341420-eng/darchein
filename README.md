# خونهٔ دارچین

یه بازی پت مجازی فارسی برای مرورگر آیفون: از یه بچه‌گربه مراقبت کن، بهش غذا بده، نازش کن، باهاش بازی کن، حمومش کن، بخوابونش و باهاش «گل یا پوچ» بازی کن.

**بازی کن:** https://amirali12341420-eng.github.io/darchein/
(روی آیفون در Safari باز کن و با Add to Home Screen مثل اپ نصبش کن.)

## اجرا

```bash
npm install
npm run dev
```

- ساخت نسخهٔ نهایی: `npm run build`
- به‌روز کردن نسخهٔ آنلاین (شاخهٔ `gh-pages`): `zsh tools/deploy_pages.sh`

## ساختار

- `src/` — کد بازی با TypeScript و Phaser 3
- `assets/` — تصویرها؛ `layers-source/` و `wear/source/` تصویرهای خام ساخته‌شده با Google Flow‌اند
- `tools/` — اسکریپت‌های Python که از تصویرهای خام، لایه‌ها و شیت‌های انیمیشن را می‌سازند (به `numpy` و `pillow` نیاز دارند)
- `HANDOFF-FA.md` — وضعیت کامل پروژه، قاعده‌های بازی و روش کار
- `ASSET-CHECKLIST.md` — فهرست تصویرها و کارهای مانده
