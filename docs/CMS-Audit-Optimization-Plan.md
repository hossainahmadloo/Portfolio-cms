# CMS Audit & Optimization Plan
## برنامه ممیزی و بهینه‌سازی CMS

**Status:** Draft — baseline recorded, implementation not started  
**Created:** 2026-12-17  
**Repository:** hossainahmadloo/Portfolio-cms  
**Target branch:** feat/streamlined-content-creation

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
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** طبق بررسی قبلی، restoreRevision ابتدا محتوا را update می‌کند، سپس سکشن‌ها را حذف و در چند درخواست جداگانه بازسازی می‌کند. شکست میانه عملیات می‌تواند درخت محتوا را ناقص کند؛ شناسه‌های سکشن/بلاک نیز مجدداً ساخته می‌شوند.
- **Files/tables:** فایل Server Action حاوی restoreRevision (مسیر دقیق در شروع فاز تأیید شود)؛ contents، content_sections، content_blocks، content_revisions.
- **Solution:** انتقال restore به عملیات دیتابیسی اتمیک با اعتبارسنجی revision و حفظ شناسه‌های پایدار تا حد ممکن. رفتار شناسه‌های فرزند و داده‌های وابسته پیش از پیاده‌سازی مشخص شود.
- **Dependencies:** snapshot دیتابیس؛ بررسی schema و FKها؛ fixture غیرProduction؛ تصمیم حفظ ID در Content Modeling.
- **Acceptance:** restore یا کامل انجام شود یا هیچ تغییری ندهد؛ شکست تزریق‌شده در هر مرحله محتوای نیمه‌کاره باقی نگذارد؛ ارتباط مدیا/taxonomy/relation معتبر بماند؛ رفتار ID مستند و تست شود.

### A-02 — خطای ثبت Revision نادیده گرفته می‌شود
- **Severity:** High | **Status:** OPEN | **Confidence:** Observed
- **Evidence:** helper مربوط به recordRevision طبق ممیزی قبلی نتیجه insert در content_revisions را بررسی نمی‌کند؛ ممکن است ذخیره محتوا موفق به نظر برسد ولی snapshot تاریخچه ثبت نشده باشد.
- **Files/tables:** helper/action مربوط به recordRevision؛ content_revisions.
- **Solution:** بررسی صریح خطای insert و تعیین سیاست واحد: ذخیره و revision اتمیک باشند یا شکست revision شفاف اعلام و retry امن فراهم شود.
- **Dependencies:** تصمیم A-01؛ تعریف رفتار خطا در UX.
- **Acceptance:** خطا در پاسخ action و log قابل تشخیص باشد؛ پیام موفقیت گمراه‌کننده نمایش داده نشود؛ تست موفق/ناموفق و retry بدون revision تکراری وجود داشته باشد.

### A-03 — ابهام در تفکیک Save، Draft و Publish
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** در ممیزی قبلی گزارش شد saveContent مقدار publication_status='PUBLISHED' را hardcode می‌کند؛ در مقابل PRD و Implementation Status از چرخه Draft/Preview/Publish صحبت می‌کنند. کد و تصمیم محصول باید دوباره بررسی شوند.
- **Files/tables:** action حاوی saveContent؛ contents.publication_status؛ PRD و workflow addendum.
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
- **Severity:** Critical | **Status:** OPEN | **Confidence:** Needs recheck
- **Evidence:** بررسی قبلی تعداد migrationهای ثبت‌شده در DB را بیشتر از فایل‌های SQL موجود در repo گزارش کرده است.
- **Files/tables:** پوشه migrationهای Supabase (مسیر دقیق تأیید شود)؛ migration history؛ schema فعلی.
- **Solution:** مقایسه کامل history، فایل‌های versioned و schema live؛ تولید drift report. فایل گمشده با حدس بازسازی یا دوباره اجرا نشود.
- **Dependencies:** دسترسی read-only به DB و repo؛ توقف تغییر schema تا روشن شدن drift.
- **Acceptance:** اختلاف‌ها و علتشان مستند شود؛ اجرای migration در محیط تازه schema مورد انتظار بسازد؛ migration قدیمی روی Production دوباره اجرا نشود؛ rollback یا forward-fix آینده مستند باشد.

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
