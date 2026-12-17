# Migration Reconciliation Tool

ابزار مستقل و فقط‌خواندنی برای مقایسه‌ی Migration History خروجی‌گرفته‌شده از Supabase با فایل‌های SQL موجود در مخزن.

## مرز ایمنی

- به Supabase یا PostgreSQL وصل نمی‌شود.
- هیچ URL، password، service-role key یا credential دریافت نمی‌کند.
- هیچ SQL را parse یا اجرا نمی‌کند.
- فایل‌های Migration را فقط از نظر نام و شناسه‌ی نسخه فهرست می‌کند؛ محتوای SQL را نمی‌خواند.
- هیچ فایل یا داده‌ی دیتابیسی را تغییر نمی‌دهد.

## پیش‌نیاز

Node.js 22 یا بالاتر. وابستگی خارجی ندارد.

## ورودی History

از خروجی فقط‌خواندنی Migration History یک فایل JSON بسازید. حداقل ساختار قابل قبول:

```json
{
  "migrations": [
    { "version": "20261215000100", "name": "initial_schema" },
    { "version": "20261215000200", "name": "secure_media_storage" }
  ]
}
```

نام کلیدها می‌تواند `migration_version` و `migration_name` نیز باشد. فایل ورودی باید شامل شناسه‌ی نسخه‌ی ۱۴ رقمی باشد.

## اجرا

از ریشه‌ی مخزن:

```bash
node scripts/reconcile-migrations.mjs --history ./migration-history.json --migrations ./supabase/migrations
```

خروجی JSON:

```bash
node scripts/reconcile-migrations.mjs --history ./migration-history.json --migrations ./supabase/migrations --format json --out ./migration-reconciliation.json
```

برای استفاده در CI و شکست دادن فرمان هنگام وجود اختلاف:

```bash
node scripts/reconcile-migrations.mjs --history ./migration-history.json --migrations ./supabase/migrations --strict
```

کد خروج:
- `0`: اجرا موفق؛ در حالت strict اختلافی پیدا نشده است.
- `1`: فقط در حالت strict، اختلاف یا نسخه‌ی تکراری پیدا شده است.
- `2`: خطای ورودی، مسیر یا آرگومان.

## تفسیر نتایج

| وضعیت | معنی |
|---|---|
| `MATCHED_VERSION` | یک فایل با شناسه‌ی نسخه‌ی دقیقاً برابر وجود دارد؛ این فقط تطبیق نام‌فایل است و برابری SQL با schema زنده را اثبات نمی‌کند. |
| `APPLIED_WITHOUT_FILE` | نسخه در History ثبت شده اما فایل هم‌نسخه در پوشه نیست. |
| `POSSIBLE_TIMESTAMP_MISMATCH` | نام نرمال‌شده مشابه است ولی timestamp فرق دارد؛ صرفاً سرنخ بررسی دستی است. |
| `FILE_NOT_IN_HISTORY` | فایل SQL وجود دارد اما نسخه‌اش در History ورودی نیست. |
| `INVALID_FILENAME` | نام فایل با الگوی `YYYYMMDDHHMMSS_description.sql` سازگار نیست. |
| `DUPLICATE_FILE_VERSION` | بیش از یک فایل با یک شناسه‌ی نسخه پیدا شده است. |

## محدودیت مهم

این ابزار نمی‌تواند از روی نام فایل تشخیص دهد که SQL گمشده دقیقاً چه بوده، آیا migration دیگری همان تغییرات را انجام داده، یا schema فعلی با محتوای یک فایل برابر است. برای این موارد باید شواهد مستقل و بررسی انسانی وجود داشته باشد. این ابزار هیچ Migration را بازسازی، rename، حذف یا اجرا نمی‌کند.

## تست

```bash
node --test scripts/reconcile-migrations.test.mjs
```


## استاندارد نام‌گذاری و وضعیت فعلی

- استاندارد Migration جدید در Supabase CLI، timestamp چهارده‌رقمی با الگوی `YYYYMMDDHHMMSS_description.sql` است.
- ابزار برای شناسایی فایل‌های قدیمی، prefix دوازده‌رقمی را هم می‌پذیرد؛ این فقط قابلیت تشخیص اختلاف تاریخی است و مجوز ساخت Migration جدید با timestamp دوازده‌رقمی نیست.
- Migrationهای فعلی این مخزن با نسخه‌های ۱۴ رقمی ثبت‌شده در `supabase_migrations.schema_migrations` هم‌تراز شده‌اند.
- متن SQL تاریخی از ستون `statements` در همان جدول قابل بازیابی است؛ این ابزار عمداً به دیتابیس وصل نمی‌شود و متن SQL را بررسی یا اجرا نمی‌کند.
- برای ایجاد Migration جدید از `supabase migration new <name>` استفاده کنید تا timestamp استاندارد توسط CLI تولید شود.
- گزارش بازیابی ۱۰ Migration: `docs/migration-reconciliation-report-2026-12-17.md`.
