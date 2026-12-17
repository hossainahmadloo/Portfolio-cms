# CMS Audit & Optimization Plan
## برنامه ممیزی و بهینه‌سازی CMS

**Status:** Active execution plan — baseline recorded; implementation not started  
**Created:** 2026-12-17  
**Repository:** hossainahmadloo/Portfolio-cms  
**Target branch:** feat/migration-reconciliation-tool

---

## 1. هدف و قواعد اجرا

این سند مرجع اجرایی ممیزی و بهینه‌سازی CMS است. هر اصلاح باید از یک یافته ثبت‌شده در همین سند شروع شود و پس از اجرا با شواهد قابل بازبینی بسته شود.

### اصول غیرقابل مذاکره

1. **حفظ داده:** هیچ اصلاحی نباید محتوای موجود، شناسه‌های محتوا، سکشن‌ها، مدیا یا ارتباط‌های آن‌ها را بدون برنامه مهاجرت و تأیید صریح تغییر دهد.
2. **عدم تغییر Production بدون تأیید:** تغییرات دیتابیس و انتشار Production خارج از دامنه این برنامه‌اند، مگر با تأیید جداگانه.
3. **همگام‌سازی مستندات:** هر تغییری در نیازمندی یا ساختار محتوا باید هم‌زمان در PRD و Content Modeling ثبت شود. اگر رفتار بازیابی/ایندکس RAG تغییر کرد، سند RAG نیز باید به‌روزرسانی شود.
4. **شواهد قبل از ادعا:** Build موفق به معنی تأیید رفتار واقعی CMS نیست. هر معیار پذیرش باید با تست یا مشاهده مشخص اثبات شود.
5. **تفکیک وضعیت‌ها:** وضعیت هر مورد یکی از این‌هاست: OPEN، IN_PROGRESS، BLOCKED، VERIFIED یا DEFERRED.
6. **عدم گسترش بی‌دلیل دامنه:** ابتدا ریسک داده و امنیت، سپس گردش‌کار و تجربه ویرایش، بعد کیفیت بصری و عملکرد.

هر یافته باید شدت، وضعیت، اطمینان شواهد، شواهد فعلی، فایل/جدول مرتبط، راه‌حل، وابستگی، معیار پذیرش و شواهد نهایی (commit، migration، test run، screenshot یا query) داشته باشد.

## 2. راهنمای شدت و اطمینان شواهد

| سطح | معنی | قاعده اقدام |
|---|---|---|
| **Critical** | خطر جدی برای یکپارچگی داده، دسترسی غیرمجاز یا انتشار ناخواسته | قبل از توسعه قابلیت جدید بررسی و مهار شود |
| **High** | نقص مهم در چرخه اصلی محتوا یا احتمال از دست رفتن داده | در موج اول اصلاح شود |
| **Medium** | اصطکاک جدی UX یا بدهی فنی با راه‌حل جایگزین موقت | پس از پایدارسازی هسته |
| **Low** | بهبود تکمیلی و غیرمسدودکننده | بر اساس ظرفیت |

- **Verified:** مستقیماً از کد، تنظیمات یا دیتابیس خوانده شده است.
- **Observed:** در ممیزی قبلی ثبت شده، اما در این دور دوباره بررسی نشده است.
- **Needs recheck:** شواهد موجود متعارض یا ناکافی است.

## 3. خط مبنا و محدودیت شواهد

### مخزن

- آخرین شاخه بررسی‌شده: feat/streamlined-content-creation
- SHA شاخه هنگام ایجاد سند: e0043ea18ea8e52eda4f663a132a6b31e14617ea
- اسناد موجود در docs شامل PRD، Content Modeling، الحاقیه‌های workflow، معماری workflow، RAG و Implementation Status هستند.

### وضعیت داده گزارش‌شده در ممیزی زنده اخیر

| شاخص | مقدار گزارش‌شده |
|---|---:|
| محتوای فعال | 15 |
| Case Study منتشرشده | 3 |
| Case Study پیش‌نویس | 8 |
| Article منتشرشده | 4 |
| سکشن‌ها | 112 |
| Revisionها | 43 |
| مدیای فعال | 3 |
| ارتباط content_media | 0 |
| ارتباط content_section_media | 2 |
| رکوردهای content_blocks | 0 |

**اختلاف مهم:** docs/implementation-status.md در snapshotهای مورخ 2026-12-15 مقادیر قدیمی‌تری (از جمله 3 یا 4 محتوا، 14 سکشن، 0 یا 1 مدیا و 0 محتوای منتشرشده) ثبت کرده است. این مقادیر متعلق به زمان‌های متفاوت‌اند و نباید با هم ادغام شوند.

**اقدام الزامی پیش از هر migration یا اصلاح داده:** snapshot تازه و فقط‌خواندنی از شمارش‌ها، constraintها، policyها، bucketها و migration history تهیه و تاریخ/زمان آن ثبت شود.

Build موفق، رفتار RLS، آپلود واقعی، restore، autosave یا parity بصری را اثبات نمی‌کند. هیچ‌یک از موارد این سند به معنی انجام اصلاح در commit ایجادکننده سند نیست.

## 4. فهرست یافته‌ها

### A-01 — بازیابی Revision غیرتراکنشی و تغییر شناسه‌ها
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Verified (code inspection, 2026-12-17)
- **Evidence:** در `app/admin/actions.ts`، `restoreRevision` ابتدا `contents` را update می‌کند، سپس `content_sections` را جداگانه حذف و مجدداً insert می‌کند و بعد `content_blocks` را insert می‌کند. این عملیات transaction واحد نیست؛ خطای delete نیز بررسی نمی‌شود. شناسه سکشن‌ها و blockها در restore دوباره ساخته می‌شود. Snapshot فعلی فقط `content` و `sections` (با `content_blocks` تو‌در‌تو) را نگه می‌دارد و associationهای مدیا، taxonomy و relation را پوشش نمی‌دهد.
- **Files/tables:** `app/admin/actions.ts`; `contents`, `content_sections`, `content_blocks`, `content_revisions`, `content_media`, `content_section_media`, `content_taxonomies`, `content_relations`.
- **Solution:** انتقال restore به عملیات دیتابیسی اتمیک با اعتبارسنجی revision و حفظ شناسه‌های پایدار تا حد ممکن. رفتار شناسه‌های فرزند و داده‌های وابسته پیش از پیاده‌سازی مشخص شود.
- **Dependencies:** snapshot دیتابیس؛ بررسی schema و FKها؛ fixture غیرProduction؛ تصمیم حفظ ID در Content Modeling.
- **Acceptance:** restore یا کامل انجام شود یا هیچ تغییری ندهد؛ شکست تزریق‌شده در هر مرحله محتوای نیمه‌کاره باقی نگذارد؛ ارتباط مدیا/taxonomy/relation معتبر بماند؛ رفتار ID مستند و تست شود.

### A-02 — خطای ثبت Revision نادیده گرفته می‌شود
- **Severity:** High | **Status:** OPEN | **Confidence:** Verified (code inspection, 2026-12-17)
- **Evidence:** helper `recordRevision` در `app/admin/actions.ts` نتیجه خواندن content، sections و آخرین revision را اعتبارسنجی نمی‌کند و نتیجه insert در `content_revisions` را نیز بررسی نمی‌کند. بنابراین action فراخواننده می‌تواند پس از شکست ثبت Revision ادامه یابد و موفقیت گمراه‌کننده گزارش کند.
- **Files/tables:** `app/admin/actions.ts`; `content_revisions`, `contents`, `content_sections`, `content_blocks`.
- **Solution:** بررسی صریح خطای insert و تعیین سیاست واحد: ذخیره و revision اتمیک باشند یا شکست revision شفاف اعلام و retry امن فراهم شود.
- **Dependencies:** تصمیم A-01؛ تعریف رفتار خطا در UX.
- **Acceptance:** خطا در پاسخ action و log قابل تشخیص باشد؛ پیام موفقیت گمراه‌کننده نمایش داده نشود؛ تست موفق/ناموفق و retry بدون revision تکراری وجود داشته باشد.

### A-03 — ابهام در تفکیک Save، Draft و Publish
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Verified (code inspection, 2026-12-17)
- **Evidence:** `saveContent` در `app/admin/actions.ts` مقدار `publication_status: "PUBLISHED"` را hardcode می‌کند و timestamp انتشار را تنظیم می‌کند. فرم `app/admin/[id]/page.tsx` نیز hidden input با مقدار `PUBLISHED` دارد و دکمه‌ها «ذخیره و انتشار محتوا» هستند. علاوه بر این، صفحه عمومی از جداول mutable یعنی `contents` و `content_sections` می‌خواند؛ پس تغییر working content می‌تواند representation عمومی را تغییر دهد. اصلاح Save به Draft پیش از جداسازی read model انتشار، محتوای فعلی را از مسیر عمومی خارج می‌کند؛ تغییر باید با مهاجرت به Published Snapshot هماهنگ شود.
- **Files/tables:** `app/admin/actions.ts`; `app/admin/[id]/page.tsx`; `app/page.tsx`; `app/content/[slug]/page.tsx`; `contents.publication_status`; PRD و workflow addendum.
- **Solution:** تعریف state transition صریح و تفکیک «ذخیره پیش‌نویس»، «پیش‌نمایش» و «انتشار». Save عادی نباید بدون تصمیم محصول انتشار عمومی ایجاد کند.
- **Dependencies:** بررسی PRD جاری؛ تأیید مالک محصول؛ تست RLS و public listing.
- **Acceptance:** Save پیش‌نویس وضعیت انتشار را تغییر ندهد؛ فقط action انتشار وضعیت Published بدهد؛ Draft از مسیر عمومی دیده نشود؛ Preview مدیر بدون انتشار کار کند؛ transitionها در PRD ثبت شوند.

### A-04 — عدم تطابق مدل محتوای ساختاریافته با HTML ذخیره‌شده
- **Severity:** High | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** ویرایشگر HTML را در content_data.html ذخیره می‌کند؛ درحالی‌که الحاقیه Content Modeling از سند ساختاریافته نسخه‌دار و مالکیت محتوا در content_blocks صحبت می‌کند.
- **Files/tables:** app/admin/[id]/page.tsx؛ components/content-renderer.tsx؛ content_sections.content_data؛ content_blocks؛ Content Modeling workflow addendum.
- **Solution:** پیش از افزودن قابلیت بیشتر، قرارداد سند ساختاریافته نسخه‌دار تعریف و migration سازگار با HTML موجود طراحی شود. renderer باید نسخه‌های قدیم و جدید را با مسیر سازگاری روشن پشتیبانی کند.
- **Dependencies:** تصمیم schema در Content Modeling؛ migration/rollback؛ fixture؛ تصمیم درباره editor library.
- **Acceptance:** schema و version مستند و validation‌پذیر باشد؛ محتوای فعلی بدون تخریب نمایش داده شود؛ تبدیل lossless باشد یا موارد غیرقابل تبدیل گزارش شوند؛ renderer برای هر دو نسخه تست داشته باشد؛ PRD و Content Modeling قبل از migration به‌روزرسانی شوند.

### A-05 — ویرایش و مرتب‌سازی Blockها کامل نیست
- **Severity:** High | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** ممیزی قبلی و Implementation Status شکاف edit/reorder را ثبت کرده‌اند؛ افزودن block از مسیر JSON خام گزارش شده است. وضعیت کد فعلی دوباره بررسی شود.
- **Files/tables:** app/admin/[id]/page.tsx؛ content_blocks؛ content_sections.
- **Solution:** CRUD کامل block با کنترل‌های قابل فهم، ترتیب قابل تغییر و validation سمت سرور. JSON خام فقط در ابزار توسعه/حالت پیشرفته باقی بماند.
- **Dependencies:** A-04؛ قرارداد blockها؛ تصمیم UX ترتیب.
- **Acceptance:** ایجاد/ویرایش/حذف/مرتب‌سازی ممکن باشد؛ ترتیب پس از refresh و انتشار حفظ شود؛ payload نامعتبر رد شود؛ block قدیمی تخریب نشود؛ keyboard و accessibility کنترل reorder تست شود.

### A-06 — Autosave و وضعیت ذخیره‌سازی شفاف وجود ندارد
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** autosave با debounce و وضعیت واضح ذخیره‌سازی در شکاف‌های پیاده‌سازی ثبت شده است.
- **Files:** app/admin/[id]/page.tsx و actionهای ذخیره محتوا/سکشن.
- **Solution:** autosave با debounce، وضعیت Saving/Saved/Error، مدیریت تغییرات هم‌زمان و جلوگیری از overwrite ناخواسته. Save و Publish باید جدا بمانند.
- **Dependencies:** A-03؛ A-02؛ قرارداد خطا و conflict؛ تست شبکه ناپایدار.
- **Acceptance:** تغییرات پس از debounce ذخیره شوند؛ وضعیت برای کاربر واضح باشد؛ قطع شبکه امکان retry بدهد؛ خروج حین ذخیره‌سازی باعث از دست رفتن بی‌صدای داده نشود؛ autosave هرگز Publish نکند.

### A-07 — ریسک فایل یتیم و تعویض ناامن مدیا
- **Severity:** High | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** در upload flow گزارش‌شده، ابتدا فایل در Storage ساخته و سپس metadata/association در DB ثبت می‌شود. شکست DB می‌تواند فایل بدون reference باقی بگذارد. ترتیب تعویض cover نیز باید بررسی شود.
- **Files/tables:** app/admin/actions.ts؛ app/admin/media/uploader.tsx؛ contextual uploader؛ media_assets؛ content_media؛ content_section_media؛ Storage buckets.
- **Solution:** upload state machine و cleanup جبرانی امن؛ ایجاد association جدید پیش از حذف قبلی؛ ابزار گزارش/پاک‌سازی فایل یتیم با dry-run و تأیید انسانی.
- **Dependencies:** بازبینی TUS upload؛ bucket_id؛ سیاست حذف؛ محیط تست.
- **Acceptance:** شکست هر مرحله قابل تشخیص و retry باشد؛ در شکست تعویض، cover قبلی حفظ شود؛ پاک‌سازی فقط پس از اثبات نبود reference و با dry-run باشد؛ حذف asset چندمصرفی referenceهای دیگر را نشکند.

### A-08 — مدل metadata مدیا برای contextهای مختلف محدود است
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** Implementation Status گزارش کرده alt_text و caption روی media asset مشترک هستند و metadata مستقل برای هر استفاده/آیتم slideshow وجود ندارد.
- **Files/tables:** media_assets؛ content_media؛ content_section_media؛ Content Modeling.
- **Solution:** نیاز را با مدل محتوا تطبیق دهید؛ در صورت تأیید، metadata وابسته به usage روی association یا ساختار مستقل ذخیره شود، نه با تکثیر asset.
- **Dependencies:** A-04؛ تصمیم gallery/slideshow؛ migration افزایشی.
- **Acceptance:** در صورت تأیید نیاز، یک asset در دو context metadata متفاوت داشته باشد؛ داده فعلی حفظ شود؛ editor و renderer از metadata هم‌خوان استفاده کنند؛ PRD و Content Modeling پیش از migration sync شوند.

### A-09 — ناسازگاری احتمالی Migration history و فایل‌های migration مخزن
- **Severity:** Critical | **Status:** RESOLVED | **Confidence:** Verified (read-only DB history and repository comparison, 2026-12-17)
- **Evidence:** هر ۱۰ رکورد history از ستون `statements` در `supabase_migrations.schema_migrations` بازیابی شد. اکنون ۱۰ فایل با version دقیق ۱۴ رقمی در مخزن وجود دارد و هر ۱۰ متن SQL با statement ثبت‌شده برابر است (اختلاف احتمالی فقط newline انتهایی فایل است). سه نام ۱۲ رقمی قدیمی با نسخه‌های اصلی جایگزین شدند. هیچ SQL روی دیتابیس زنده اجرا یا replay نشده است. GitHub Actions Run #25 دیتابیس محلی خالی را با ۱۱ فایل ساخت، ۴۳ تست pgTAP و ۵ تست ابزار Migration را پاس کرد و lint خطای schema گزارش نکرد. فایل یازدهم یک Migration افزایشی توسعه‌ای است و عمداً در تاریخچه Production وجود ندارد. گزارش: `docs/migration-reconciliation-report-2026-12-17.md`.
- **Files/tables:** `supabase/migrations/*`; `supabase_migrations.schema_migrations`; گزارش تطبیق Migration.
- **Solution:** تاریخچه بازیابی‌شده را immutable نگه داریم؛ Migration جدید فقط با Supabase CLI و timestamp استاندارد ۱۴ رقمی ساخته شود. Bootstrap تمیز در CI ایزوله تأیید شده است؛ این تاریخچه باید immutable بماند.
- **Dependencies:** کنترل عدم اتصال workflow به Production؛ اجرای clean bootstrap در CI با موفقیت انجام شده است.
- **Acceptance:** ۱۰/۱۰ نسخه تاریخی و SQL هم‌تراز شده‌اند؛ سه Migration افزایشی توسعه‌ای با CI موفق آماده شده‌اند؛ clean bootstrap و ۹۱ تست schema در CI موفق است؛ هیچ Migration قدیمی روی Production دوباره اجرا نشود.

### A-10 — ممیزی Policyهای RLS و جدول‌های بدون Policy
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** warningهای policyهای permissive هم‌پوشان و یک جدول دارای RLS بدون policy در ممیزی قبلی گزارش شده است. این warningها به‌تنهایی اثبات آسیب‌پذیری نیستند.
- **Files/tables:** تمام جدول‌های دارای RLS؛ is_portfolio_admin()؛ policyهای public read و admin write.
- **Solution:** ماتریس دسترسی anonymous، authenticated non-admin و admin تهیه شود؛ policyها با تست رفتاری بررسی شوند. حذف/ادغام policy بدون اثبات برابری semantics مجاز نیست.
- **Dependencies:** snapshot schema؛ فهرست policyها؛ fixture غیرProduction؛ تست roleها.
- **Acceptance:** ماتریس CRUD تکمیل شود؛ Draft/Deleted برای anonymous قابل خواندن نباشد؛ non-admin نتواند داده مدیریتی را تغییر دهد؛ جدول بدون policy تعیین تکلیف مستند داشته باشد؛ regression test اجرا شود.

### A-11 — تنظیمات امنیت حساب و Password Protection
- **Severity:** High | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** غیرفعال بودن leaked-password protection در Supabase Advisor گزارش شده است؛ وضعیت فعلی دوباره خوانده شود.
- **Related system:** Supabase Auth project settings.
- **Solution:** امکان فعال‌سازی و اثر آن بر ورود مدیر بررسی و با تأیید مالک پروژه اعمال شود.
- **Dependencies:** دسترسی تنظیمات Auth؛ روش احراز هویت مدیر؛ برنامه بازگشت.
- **Acceptance:** وضعیت تنظیم قابل مشاهده باشد؛ رفتار password ضعیف/لو‌رفته تست شود؛ ورود مدیر مختل نشود؛ نتیجه ثبت شود.

### A-12 — Foreign Keyهای فاقد Index و Indexهای تکراری
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** Advisor قبلاً 9 FK بدون index و 3 index تکراری در kv_store گزارش کرده است.
- **Related tables:** جدول‌های دارای FK؛ kv_store.
- **Solution:** queryهای پرتکرار و execution plan بررسی شود. index لازم با migration افزایشی اضافه و index تکراری فقط پس از بررسی usage/constraint حذف شود.
- **Dependencies:** snapshot schema؛ workload؛ رفع ابهام migration drift در A-09.
- **Acceptance:** برای هر FK تصمیم ثبت شود؛ query plan قبل/بعد مقایسه شود؛ index حیاتی حذف نشود؛ migration در محیط تست ارزیابی شود.

### A-13 — فهرست محتوا، جست‌وجو، فیلتر و Pagination
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** سقف نمایش 100 رکورد و نبود search/filter کامل در ممیزی قبلی گزارش شده؛ شمارنده‌ها نیز ممکن است با سقف query ناسازگار باشند.
- **Files:** routeها و queryهای dashboard/list برای Case Study و Article؛ contents.
- **Solution:** server-side pagination، جست‌وجوی عنوان/slug و فیلتر نوع، وضعیت و تاریخ؛ شمارنده از count معتبر بیاید.
- **Dependencies:** UX list؛ indexها A-12؛ حفظ مسیرهای مجزای Article و Case Study.
- **Acceptance:** بیش از 100 محتوا قابل پیمایش باشد؛ search و filter هم‌زمان کار کنند؛ شمارنده کل مطابق فیلتر باشد؛ loading/empty/error state وجود داشته باشد.

### A-14 — ممیزی UI، Responsive و Accessibility کامل نشده است
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** ممیزی قبلی عمدتاً source/CSS-level بوده؛ بررسی بصری مرورگر، screenshot comparison و accessibility کامل نشده است.
- **Files:** صفحات dashboard، create/edit، media library؛ app/globals.css؛ shared components.
- **Solution:** سناریوهای اصلی در desktop/tablet/mobile بررسی شوند؛ hierarchy، فرم‌ها، focus، keyboard، contrast، error feedback و RTL ارزیابی شود.
- **Dependencies:** Preview قابل دسترسی؛ test content غیرحساس؛ تثبیت مسیرهای اصلی.
- **Acceptance:** screenshot صفحات اصلی در viewportهای تعریف‌شده؛ بدون overflow افقی ناخواسته؛ actionهای اصلی با keyboard؛ focus/label/error/status قابل درک؛ ایرادها با شدت و screenshot ثبت شوند.

### A-15 — پوشش تست خودکار و End-to-End ناکافی است
- **Severity:** High | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** تست‌های RLS، authorization، lifecycle، migration، scheduled publishing، restore و rendering در شکاف‌های قبلی ثبت شده‌اند. package scripts باید دوباره بررسی شوند.
- **Files:** package.json؛ actions؛ renderer؛ migrationها؛ Supabase policies.
- **Solution:** تست‌ها بر اساس ریسک اضافه شوند: unit/validation، integration برای action/DB و E2E مسیرهای حیاتی. تست integration به محیط ایزوله وابسته باشد، نه Production.
- **Dependencies:** A-01 تا A-10؛ انتخاب test runner؛ محیط تست امن و fixtureها.
- **Acceptance:** typecheck/lint/build در CI؛ تست lifecycle/restore/revision failure؛ تست RLS برای سه role؛ renderer برای payload قدیم/جدید؛ E2E از Draft تا Preview و Publish؛ عدم وابستگی به داده Production.

### A-16 — انتشار زمان‌بندی‌شده از مسیر اتمیک Publish عبور نمی‌کند
- **Severity:** High | **Status:** OPEN | **Confidence:** Verified (read-only database inspection, 2026-12-17)
- **Evidence:** Job فعال `portfolio-cms-publish-due` در `pg_cron` هر دقیقه مستقیماً `contents` را از `SCHEDULED` به `PUBLISHED` تغییر می‌دهد و `published_at` را تنظیم می‌کند. این دستور Revision ایجاد نمی‌کند و `content_publications` را به‌روزرسانی نمی‌کند. پس از انتقال سایت عمومی به Snapshot، این مسیر محتوای زمان‌بندی‌شده را منتشر نخواهد کرد؛ همچنین زنجیره تاریخچه انتشار فعلی ناقص می‌ماند.
- **Related objects:** `cron.job` با نام `portfolio-cms-publish-due`; `contents`; `content_revisions`; planned `content_publications`.
- **Solution:** job زمان‌بندی‌شده باید همان عملیات دیتابیسی اتمیک Publish را فراخوانی کند که انتشار دستی استفاده می‌کند. تغییر وضعیت، ایجاد Revision کامل و جایگزینی Snapshot باید در یک transaction انجام شوند؛ retry باید idempotent باشد.
- **Dependencies:** A-01، A-02، A-03، A-09؛ قرارداد `content_publications)؛ تست محیط ایزوله.
- **Acceptance:** محتوای due فقط پس از ایجاد Revision و Snapshot به Published تبدیل شود؛ شکست هر بخش کل عملیات را rollback کند؛ اجرای مجدد Revision تکراری نسازد؛ محتوای هنوز due نشده تغییر نکند؛ انتشار دستی و زمان‌بندی‌شده خروجی Snapshot یکسان تولید کنند.

### A-17 — دو ایندکس تکراری خارج از Migration history
- **Severity:** Medium | **Status:** OPEN | **Confidence:** Verified (read-only catalog inspection, 2026-12-17)
- **Evidence:** Migration `20261014091136_create_kv_table_9cc30208` فقط یک ایندکس `key text_pattern_ops` می‌سازد. دیتابیس زنده سه ایندکس با همین تعریف دارد: `kv_store_9cc30208_key_idx`, `key_idx1`, `key_idx2`. بنابراین دو ایندکس اضافه در Migration history توضیح داده نمی‌شوند. جدول صفر ردیف دارد و در `pg_stat_user_indexes` برای هر سه ایندکس `idx_scan=0` گزارش شده؛ `stats_reset` مقدار ندارد، پس این عدد به‌تنهایی اثبات عدم استفاده نیست. جست‌وجوی مخزن نیز reference مستقیمی پیدا نکرد؛ مالکیت پلتفرمی هنوز روشن نیست.
- **Files/tables:** `public.kv_store_9cc30208`; `pg_indexes`; `pg_stat_user_indexes`; `supabase_migrations.schema_migrations`.
- **Solution:** ابتدا مالکیت و مصرف‌کننده احتمالی جدول را مشخص کنیم. فقط پس از اثبات redundant بودن، حذف دو index اضافه را در یک Migration افزایشی و قابل‌بازبینی آماده کنیم؛ هیچ indexی فعلاً حذف نشود.
- **Dependencies:** تأیید مالکیت جدول؛ تست query و schema در محیط ایزوله؛ بررسی دسترسی و RLS.
- **Acceptance:** یک index از نوع `text_pattern_ops` باقی بماند؛ PK حفظ شود؛ queryهای مرتبط و دسترسی جدول پس از cleanup تست شوند؛ Production بدون تأیید تغییر نکند.

### A-18 — حفاظت از رسانه‌های مورد استفاده در Published Snapshot
- **Severity:** High | **Status:** OPEN — required before public snapshot cutover | **Confidence:** Verified code path + planned architecture
- **Evidence:** تابع `removeMedia` فقط ارتباط‌های جاری `content_media` و `content_section_media` را بررسی می‌کند؛ سپس فایل Storage را حذف می‌کند و بعد `media_assets.deleted_at` را ثبت می‌کند. پس از انتقال سایت عمومی به Snapshot، حذف ارتباط از working copy نباید باعث حذف فایلی شود که Snapshot منتشرشده هنوز به آن ارجاع می‌دهد. همچنین حذف Storage و soft-delete دیتابیس یک عملیات اتمیک نیستند.
- **Files/tables:** `app/admin/actions.ts`؛ `media_assets`؛ `content_media`؛ `content_section_media`؛ planned `content_publications.snapshot.media_objects`.
- **Solution:** پیش از حذف، تمام Snapshotهای عمومی را بر اساس `bucket_id + storage_path` بررسی کن. فایل فقط وقتی قابل پاک‌سازی است که هیچ Snapshot عمومی به آن ارجاع ندهد. جایگزینی رسانه باید دو مرحله‌ای باشد: انتشار Snapshot جدید، سپس cleanup.
- **Dependencies:** A-03؛ قرارداد media manifest در Content Modeling؛ سیاست‌های Storage مبتنی بر Snapshot.
- **Acceptance:** فایل مورد استفاده در Snapshot عمومی حذف نشود؛ پس از Publish نسخه جدید و حذف آخرین reference عمومی، cleanup مجاز باشد؛ شکست حذف Storage/DB باعث metadata یا فایل orphan نشود؛ تست رسانه Article و Case Study در CI.

## 5. ترتیب اجرای پیشنهادی

| فاز | تمرکز | موارد | خروجی |
|---|---|---|---|
| 0 — Re-baseline | تثبیت شواهد | بازبینی همه موارد، snapshot DB، inventory migration/policy، تأیید مسیر فایل‌ها | baseline تاریخ‌دار و اصلاح وضعیت/شدت |
| 1 — Data & Security | یکپارچگی و امنیت | A-01، A-02، A-03، A-09، A-10، A-11 | lifecycle امن، revision قابل اتکا، drift روشن، ماتریس RLS |
| 2 — Content Authoring | معماری محتوا و ویرایشگر | A-04، A-05، A-06 | قرارداد سند نسخه‌دار، ویرایشگر ساختاریافته، ذخیره‌سازی قابل اعتماد |
| 3 — Media | مدیریت رسانه | A-07، A-08 | upload مقاوم و metadata usage در صورت تأیید نیاز |
| 4 — CMS UX/UI | تجربه مدیریت | A-13، A-14 | جست‌وجو، فیلتر، pagination، UI و accessibility audit |
| 5 — Quality & Performance | اطمینان و کارایی | A-12، A-15 | indexهای مبتنی بر شواهد و تست خودکار |

هیچ migration وابسته به مدل داده قبل از تأیید Content Modeling اجرا نمی‌شود.

## 6. مستندات مرجع و همگام‌سازی

| سند | زمان به‌روزرسانی |
|---|---|
| docs/prd-v1.2-fa-single-language-updated.md | تغییر رفتار محصول، lifecycle، workflow یا acceptance criteria |
| docs/content-modeling-v1.2-fa-updated.md | تغییر schema محتوا، field، section، block، media relationship یا versioning |
| docs/prd-v1.2-fa-workflow-addendum.md | تغییر مسیرها یا workflow اختصاصی Case Study/Article |
| docs/content-modeling-v1.2-workflow-addendum.md | تغییر مدل داده مرتبط با workflowهای اختصاصی |
| docs/rag-content-indexing-addendum.md | فقط در صورت تغییر ساختار/معنای داده یا indexing/retrieval |
| docs/implementation-status.md | پس از هر پیاده‌سازی یا تست تأییدشده |
| این سند | وضعیت، شواهد، تصمیم‌ها و معیار پذیرش هر یافته |

### Definition of Done

یک یافته فقط وقتی VERIFIED می‌شود که:
1. راه‌حل در branch هدف commit شده باشد.
2. مستندات وابسته به‌روزرسانی شده باشند.
3. معیارهای پذیرش اجرا و نتیجه ثبت شده باشد.
4. داده موجود و مسیر سازگاری بررسی شده باشد.
5. محدودیت‌های تست‌نشده صریح باقی مانده باشند.
6. Preview و Production جداگانه گزارش شوند.

## 7. Release Gate

تا وقتی موارد زیر اثبات نشده‌اند، CMS نباید Production-ready اعلام شود:
- migration history و schema drift تعیین تکلیف شده باشد.
- Draft/Preview/Publish رفتار صریح و تست‌شده داشته باشند.
- restore و revision در برابر خطا امن باشند.
- ماتریس RLS برای anonymous/non-admin/admin تست شده باشد.
- upload، replace و delete مدیا در برابر شکست ایمن باشند.
- renderer برای payloadهای legacy و جدید تست شده باشد.
- build، lint، typecheck و تست‌های حیاتی موفق باشند.
- تست مرورگر و accessibility مسیرهای اصلی انجام شده باشد.
- PRD، Content Modeling و Implementation Status با کد واقعی هم‌خوان باشند.
- هیچ تغییر Production بدون تأیید صریح انجام نشده باشد.

## 8. Change Log

| تاریخ | تغییر |
|---|---|
| 2026-12-17 | ایجاد نسخه اولیه بر اساس یافته‌های ممیزی قبلی؛ هیچ کد، schema یا داده‌ای تغییر نکرده است. |


---

# Phase 0 — Re-baseline Results (2026-12-17)

**Status:** Completed for the accessible code, live database metadata/data counts, Supabase advisors and current Vercel deployment records. Some repository-tree and browser-level checks remain explicitly blocked; see limitations below.

## 0.1 Current baseline — live Supabase

Project: `portfolio` / `cmqgbrzhgizpamzudyxr`  
Region: `eu-west-2` · PostgreSQL 17.11 · status `ACTIVE_HEALTHY`

### Data counts

| Metric | Current result |
|---|---:|
| Active contents | 15 |
| Soft-deleted contents | 1 |
| Published contents | 7 |
| Draft contents | 8 |
| Published Articles | 4 |
| Published Case Studies | 3 |
| Draft Case Studies | 8 |
| Content sections | 112 |
| Content revisions | 43 |
| Active media assets | 3 |
| content_media links | 0 |
| content_section_media links | 2 |
| content_blocks rows | 0 |

This confirms the previous live counts, with an important correction: there are **7 published records total**, not zero. The 15 active records consist of 7 published and 8 drafts. Do not infer the current titles or IDs from old sample-content notes.

### Current media storage

| Bucket | Visibility | Limit | MIME allowlist |
|---|---|---:|---|
| portfolio-media | Private | 20 MiB | JPEG, PNG, WebP, SVG, PDF |
| portfolio-media-preview | Private | 50 MiB | JPEG, PNG, WebP, GIF, MP4, WebM, PDF |

The Preview bucket is isolated at the Storage layer only. Both buckets use the same Supabase project/database. Storage object policies currently distinguish the two buckets and scope public reads to media referenced by published, non-deleted content and visible sections.

### Schema and relation notes

- The live `content_sections` table has 112 rows; `content_blocks` has 0 rows. Therefore no real block payload corpus exists in the database to validate legacy block conversion.
- `content_section_media` has 2 rows and includes per-use `caption`, `description` and `alt_text` columns. One of the two current rows has alt text; neither has a caption.
- `content_media` currently contains no rows and has no per-association alt/caption columns. A separate cover metadata requirement needs a product decision; the earlier broad claim that all section media lacks per-use metadata is not accurate.
- Deleting a `content_sections` row cascades to `content_section_media`. This matters directly to the current revision restore implementation.
- Admin database policies call `is_portfolio_admin()`, which checks `auth.jwt()->'app_metadata'->>'role' = 'admin'`. This matches the app's `requireAdmin()` role check. A full anonymous/non-admin/admin behavior test was not performed.

## 0.2 Migration inventory — unresolved repository drift

Supabase reports **10 applied migrations**:

1. `20261014091136 create_kv_table_9cc30208`
2. `20261214205311 initial_portfolio_cms`
3. `20261214205452 secure_media_storage`
4. `20261215060528 repair_public_media_asset_rls`
5. `20261215075138 add_section_scoped_media`
6. `20261215075315 allow_section_video_embed_without_asset`
7. `20261215075523 public_section_media_access`
8. `20261216091920 create_portfolio_media_preview_bucket`
9. `20261216091936 allow_video_file_section_media`
10. `20261216092406 restore_existing_section_media_role_constraint`

A complete recursive Git tree inspection at branch HEAD (`042295f51e49acef767ad1836d82c34c1cb2c6eb`) returned 78 entries and exactly three tracked SQL files in `supabase/migrations/`: `202612150001_initial_portfolio_cms.sql`, `202612150002_secure_media_storage.sql` and `202612150003_repair_public_media_asset_rls.sql`. The live database has ten applied versions, with different version strings. Therefore seven applied migrations have no matching tracked migration file, and the original KV migration is also absent from the repository tree. This confirms migration-history/repository drift.

## 0.3 Supabase Advisor — current findings

### Security

| Finding | Current result | Interpretation |
|---|---|---|
| RLS enabled, no policy | 1 table: `public.kv_store_9cc30208` | INFO; requests through RLS are denied by default. Determine whether this generated KV table is intentionally unused before changing it. |
| Leaked-password protection | Disabled | WARN; real security hardening opportunity. |

All 14 other public tables observed have RLS enabled and at least one policy. Admin write policies use `is_portfolio_admin()`. Public read policies are limited by published/visible content or explicitly public reference data. This source inspection does not replace role-based integration tests.

### Performance

| Finding | Current result | Interpretation |
|---|---:|---|
| Foreign keys without covering indexes | 9 | INFO; evaluate against query workload before adding indexes. |
| Multiple permissive policies | 13 | WARN; primarily authenticated SELECT overlap between admin and public-read policies. This is a query-planning/performance warning, not proof of an authorization bypass. |
| Unused indexes | 3 | INFO; all reported on `kv_store_9cc30208`. |
| Duplicate indexes | 1 duplicate group | WARN; the same three KV key indexes are reported as identical. |

Do not merge or delete policies/indexes just to silence Advisor. First preserve the intended access semantics and check usage/constraints.

## 0.4 Code findings — verified against current branch source

### A-01 — Restore is more dangerous than previously described
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** CRITICAL

The current `restoreRevision` in `app/admin/actions.ts`:
- updates the content record;
- deletes all current sections without checking the delete result;
- recreates sections with new IDs;
- recreates blocks with new IDs;
- does not snapshot or restore `content_section_media`, `content_media`, `content_taxonomies` or `content_relations`.

Because `content_section_media.section_id` uses ON DELETE CASCADE, deleting the sections also deletes their media associations. The revision snapshot helper includes the content row, sections and blocks only. Thus restore can lose section-media links even if the remaining steps succeed. Restore is not transactional, does not preserve section/block identity, and can leave partial state after failure.

**Acceptance criteria are expanded:** restore must atomically restore the explicitly defined revision scope, including media associations and any other in-scope relationships; no current associations may disappear silently; stable IDs must be preserved where the data model requires it; failures must roll back fully.

### A-02 — Revision insertion error is ignored
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** HIGH

`recordRevision` in `app/admin/actions.ts` awaits the insert but does not inspect its returned error. It also does not check errors from its preceding content/section/revision-number reads. A save can therefore continue without proving that the revision snapshot exists.

### A-03 — Save currently publishes content
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** CRITICAL

Two independent code paths confirm the issue:
- `app/admin/[id]/page.tsx` sends a hidden `publication_status=PUBLISHED` field and labels the primary action «ذخیره و انتشار محتوا».
- `saveContent` in `app/admin/actions.ts` hardcodes `publication_status: "PUBLISHED"`, sets `published_at`, revalidates the public route and redirects to the public content URL.

This conflicts with the documented Draft-first creation workflow and the PRD's separation of publication controls under Advanced Settings. It is not a stale finding. The desired product transition must be approved and documented before code changes.

### A-04 — Rich-text document contract is not versioned
**Updated status:** OPEN · **Confidence:** VERIFIED for implementation; product/schema decision still open · **Severity:** MEDIUM (reduced from High)

The current `SectionRichEditor` saves `{ html, text }` into `content_sections.content_data`. It can convert legacy `content_blocks` to HTML for initial display, but there are zero live block rows to validate conversion. Content Modeling describes a hybrid section/block model and explicitly leaves the allocation of `content_data` versus `content_blocks` for later resolution. Therefore this is an unresolved contract/versioning decision, not proven live data corruption or a confirmed schema violation. Define the canonical authoring payload and backward-compatibility policy before migration.

### A-05 — Legacy block editing and ordering are incomplete
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** MEDIUM (reduced from High)

The current authoring UI is no longer a raw JSON editor for the main writing path; it is a rich-text HTML editor. Legacy blocks are converted to HTML for display, but the current editor does not provide complete per-block edit/reorder controls. There are currently zero live block rows, so impact on existing user content is not established. Treat structured-block CRUD as a follow-on decision after A-04, not as an urgent destructive migration.

### A-06 — No autosave
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** MEDIUM

The current editor submits through explicit form actions. No debounce/autosave flow or durable unsaved-state indicator was found in the inspected editor source. Autosave must remain separate from Publish.

### A-07 — Upload and replacement can leave inconsistent media state
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** HIGH

The current contextual uploader confirms two failure windows:
- TUS upload completes in Storage before the `media_assets` insert. If metadata insertion fails, an untracked Storage object can remain.
- For cover replacement, the old COVER association is deleted before the new association is inserted. If the new insert fails, the previous cover association has already been lost.

The removal action also removes the Storage object before soft-deleting the DB metadata row; a DB failure can leave metadata pointing at a missing object. These flows need a compensating/transactional design and failure-path tests.

### A-08 — Per-use media metadata
**Updated status:** DEFERRED pending product requirement · **Confidence:** VERIFIED

The previous blanket finding is inaccurate for section media: `content_section_media` already stores `caption`, `description` and `alt_text` per association. `content_media` (cover/content-level relation) does not. Keep this item deferred until the product explicitly requires per-cover/per-content association metadata.

### A-09 — Migration history versus repository files
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** CRITICAL

The complete Git tree at branch HEAD (`042295f51e49acef767ad1836d82c34c1cb2c6eb`, 78 tree entries) contains exactly **3 tracked SQL migration files**:
- `supabase/migrations/202612150001_initial_portfolio_cms.sql`
- `supabase/migrations/202612150002_secure_media_storage.sql`
- `supabase/migrations/202612150003_repair_public_media_asset_rls.sql`

Supabase reports **10 applied migration versions**. Their database version/name pairs are listed in section 0.2. The tracked filenames/versions do not match the live history's version strings, and seven applied database migrations have no corresponding tracked migration file in the inspected tree. The first live migration (`20261014091136 create_kv_table_9cc30208`) is also absent from the repository migration folder. This is a confirmed reproducibility/schema-history gap, not just an unresolved path guess.

**Required before any DDL:** establish which schema changes were applied outside version control; reconcile migration history without replaying old migrations; reconstruct a reviewed, auditable baseline or forward-only repair plan; test clean database bootstrap separately. Do not invent historical SQL from the current schema and do not reset/repair Production as part of this audit.

### A-10 — RLS and permissive policy warnings
**Updated status:** OPEN · **Confidence:** VERIFIED for policy inventory; runtime authorization untested · **Severity:** MEDIUM (reduced from Critical)

The earlier “one table without policies” finding refers specifically to `kv_store_9cc30208`, an RLS-enabled generated KV table with no policies. This means RLS denies access through ordinary API roles; it is not evidence of an open table. The other public tables have policies. The 13 permissive-policy warnings arise from overlapping admin and public SELECT policies for authenticated users; this is a performance warning and not, by itself, a security vulnerability. Verify the KV table's purpose and test all three roles before changing policies.

### A-11 — Leaked-password protection
**Updated status:** OPEN · **Confidence:** VERIFIED by current Advisor · **Severity:** HIGH

Supabase Security Advisor currently reports leaked-password protection disabled. Do not toggle it during this read-only phase; review the Auth setting and test impact before a separately approved change.

### A-12 — Index recommendations
**Updated status:** OPEN · **Confidence:** VERIFIED by current Advisor · **Severity:** MEDIUM

Advisor currently reports 9 unindexed foreign keys, 3 unused indexes and one duplicate index group. The three unused/duplicate indexes are on `kv_store_9cc30208`. No index changes were made. Assess actual query plans and constraints after migration inventory is resolved.

### A-13 — Content list is capped at 100 and has no search/filter
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** MEDIUM

`app/admin/_components/content-list.tsx` queries up to 100 contents and calculates status counters from only those returned rows. It has no search, filter or pagination. `app/admin/media/page.tsx` also limits the media library to 100 rows, although it does provide a filename/alt-text query. The CMS content list needs server-side pagination and accurate total counts.

### A-14 — Browser UI and accessibility verification
**Updated status:** OPEN · **Confidence:** VERIFIED as a test gap · **Severity:** MEDIUM

Source-level review is not a visual or accessibility audit. No authenticated browser session, viewport matrix, keyboard-only run or screen-reader check was performed in this phase.

### A-15 — Automated test coverage
**Updated status:** OPEN · **Confidence:** VERIFIED · **Severity:** HIGH

`package.json` exposes only `build`, `lint` and `typecheck`; it defines no test script. The complete 78-entry repository tree contains no test/spec files and no GitHub Actions workflow files. No automated test suite or CI test workflow is currently tracked.

### A-16 — Deprecated editing API
- **Severity:** Medium | **Status:** OPEN | **Confidence:** VERIFIED
- **Evidence:** `app/admin/_components/section-rich-editor.tsx` uses `document.execCommand` for formatting and insertion. This browser API is deprecated and provides limited control over structured editing and cross-browser behavior.
- **Solution/Dependencies:** Decide the canonical document format under A-04, then select an editor approach compatible with it. Avoid replacing the editor before the content contract is approved.
- **Acceptance:** formatting, selection, links, paste, undo/redo, keyboard behavior and RTL are covered by browser tests; stored content remains compatible.

## 0.5 Vercel deployment baseline

- Latest branch Preview deployment returned: `READY`, commit `042295f51e49acef767ad1836d82c34c1cb2c6eb`, URL `https://portfolio-cw7js1r2y-ahmadloo.vercel.app`.
- This deployment includes the Phase 0 audit-document update and matches the branch HEAD at the time of verification.
- The latest Production-target deployment record returned `ERROR` for commit `bb0ecf60b9e02faf976ea663372b9574a7cea870` with `npm install` exit code 1. This is a failed deployment record; it does not by itself prove whether an older Production deployment remains live or unavailable. No Production deployment was triggered or changed.
- No authenticated browser verification was performed against Preview or Production.

## 0.6 Phase 0 limitations and remaining checks

1. Migration drift is now confirmed by complete repository tree inventory: 3 tracked SQL files versus 10 applied DB migrations. The missing seven SQL files and non-matching version identifiers require a separate reconciliation task.
2. Runtime role simulation for anonymous, authenticated non-admin and admin has not been run.
3. No authenticated browser session was available for editor, media, responsive or accessibility testing.
4. No local integration database was used; transactional failure injection and clean migration replay remain untested.
5. The latest Vercel Production-target record is failed; current live domain behavior was not verified.

## 0.7 Phase 0 decision

**Phase 0 — Re-baseline is complete for repository inventory, current application source, live schema/data metadata, Supabase Advisor findings and Vercel deployment records.** Runtime role tests and authenticated browser/accessibility verification are explicitly outside the completed read-only source baseline and remain release-validation blockers. Migration drift is confirmed and becomes the first dependency to resolve before any schema change.

Recommended order for the next implementation phase:
1. Resolve A-09 migration reproducibility before any schema change.
2. Approve the intended Draft/Save/Preview/Publish state model (A-03) before changing the editor workflow.
3. Design revision snapshot scope and atomic restore (A-01/A-02), including media associations.
4. Address upload consistency (A-07).
5. Only then proceed to the editor contract, autosave and broader UX improvements.

No code, database schema, data rows, Storage objects, policies, Auth settings or deployments were changed during Phase 0.


### Phase 0 final correction — 2026-12-17
- Recursive Git tree inventory confirmed 78 entries and only 3 tracked SQL migrations versus 10 applied DB migration versions.
- Latest Preview deployment is READY for the exact audit-document branch HEAD `042295f51e49acef767ad1836d82c34c1cb2c6eb`.
- Phase 0 status is **COMPLETE (read-only baseline)**. Runtime role tests, authenticated browser testing and Production live-domain verification remain unperformed and must not be represented as passed.

---

## RPC integration package — verification update, 2026-12-17

- **Application wiring implemented:** `saveContent` uses `save_content_metadata`; `recordRevision` uses `record_content_revision` and propagates errors; `publishContentNow` uses `publish_content`. The editor now has separate Save and Publish controls.
- **Frontend verification:** [Run #16](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854480) passed Lint, Type Check, 4 CMS action contract tests and Production Build.
- **Database verification:** [Run #61](https://github.com/hossainahmadloo/Portfolio-cms/actions/runs/50048854403) passed clean bootstrap of all 15 migrations, 91 pgTAP assertions across 4 files, migration reconciler tests and schema lint.
- **Boundary:** verification ran only on the ephemeral CI database. Read-only inspection confirms the shared Supabase project still lacks the three RPCs and `content_publications`; no remote migration was applied.
- **Open critical dependency:** public routes still fall back to mutable working tables unless `CMS_PUBLISHED_SNAPSHOT_READS === "true"`. Consequently, the DB snapshot invariant passes, but end-to-end public isolation after Save is not yet verified. Snapshot route cutover and runtime testing remain required.
- **Other open risks:** non-metadata mutations are not yet transactionally coupled to revision recording; create is not atomic; Restore and scheduled publication still need their own complete integration work.
- Production and the shared database remain unchanged.
