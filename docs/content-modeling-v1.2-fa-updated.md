# Content Modeling v1.2
## مدل‌سازی محتوای پورتفولیو و CMS

**نوع سند:** مدل مفهومی محتوا و داده  
**نسخه:** 1.2  
**وضعیت:** به‌روزرسانی‌شده بر اساس تصمیم تک‌زبانه؛ مبنای ادامه طراحی فنی  
**دامنه:** وب‌سایت پورتفولیو فارسی، CMS، ساختار محتوا، تمپلیت‌ها، فایل‌ها و تاریخچه نسخه‌ها

---

## 1. هدف و دامنه سند

این سند مدل مفهومی محتوای پورتفولیو و CMS را تعریف می‌کند. هدف آن ایجاد ساختاری است که بتواند انواع محتوای سایت را مدیریت کند، توسعه‌پذیر باشد و در آینده با تغییر ساختار محتوا، نیاز به بازطراحی پراکنده و ناسازگار بخش‌های مختلف سیستم نداشته باشد.

این سند هنوز **Schema نهایی دیتابیس یا SQL اجرایی نیست**. انتخاب دیتابیس، جزئیات پیاده‌سازی، محدودیت‌های دقیق پایگاه داده و قراردادهای API در مرحله‌های بعد مشخص می‌شوند.

### اصل حاکم بر پروژه: همگامی ساختار محتوا، داده، CMS و Frontend

هر تغییری در ساختار محتوا باید در تمام لایه‌های مرتبط منعکس شود:

1. Content Structure [ساختار محتوا]
2. Data Model [مدل داده]
3. CMS [سیستم مدیریت محتوا]
4. Frontend [رابط عمومی سایت]
5. RAG / Knowledge Index [نمایه دانش]، در صورت استفاده از RAG در محصول

هیچ تغییری نباید فقط در ظاهر یا فقط در مدل داده اعمال شود و لایه‌های دیگر را ناسازگار باقی بگذارد.

### فرایند پیشنهادی تغییر ساختار

`Change Request → Impact Analysis → Data Model Update → CMS Update → Frontend Update → Migration → Validation → Release`

| مرحله | مسئولیت |
|---|---|
| Change Request | ثبت درخواست و دلیل تغییر |
| Impact Analysis | بررسی اثر تغییر بر محتواهای فعلی، محتواها، تمپلیت‌ها و مصرف‌کننده‌های داده |
| Data Model Update | به‌روزرسانی مدل داده و قواعد اعتبارسنجی |
| CMS Update | هماهنگ‌کردن فرم‌ها، ویرایشگرها و مدیریت محتوا |
| Frontend Update | هماهنگ‌کردن نمایش عمومی محتوا |
| Migration | انتقال یا تطبیق داده‌های قبلی، در صورت نیاز |
| Validation | بررسی سازگاری و آزمون سناریوها |
| Release | انتشار تغییر پس از تأیید |

---

## 2. تصمیم‌های محصولی ثبت‌شده

تصمیم‌های مبنای نسخه 1.2:

| موضوع | تصمیم | توضیح و اثر بر مدل |
|---|---|---|
| زبان محصول | فقط فارسی | وب‌سایت عمومی و CMS فقط محتوای فارسی را در سطح محصول پشتیبانی می‌کنند. |
| ترجمه و Localization | خارج از محدوده | نسخه زبانی دوم، ارتباط ترجمه‌ها، وضعیت انتشار مستقل زبان‌ها و فیلدهای ترجمه حذف می‌شوند. |
| مدیریت سکشن‌ها | Hybrid [ترکیبی] | هر تمپلیت ساختار پیش‌فرض دارد؛ سکشن‌ها قابل افزودن، ویرایش، حذف و جابه‌جایی‌اند. سکشن‌های Required [الزامی] قابل حذف نیستند. |
| تاریخچه | Full Version History [تاریخچه کامل نسخه‌ها] | نسخه‌های ثبت‌شده قابل مشاهده، مقایسه و بازیابی‌اند. ذخیره خودکار لزوماً به معنی ثبت نسخه دائمی در هر لحظه نیست. |
| زبان CMS | ثابت و فارسی | انتخاب زبان هنگام ایجاد محتوا حذف می‌شود. |
| جهت رابط | RTL | رابط CMS و وب‌سایت عمومی باید راست‌به‌چپ باشند. |
| نقش‌های CMS | یک مدیر | در نسخه فعلی، CMS برای یک مدیر در نظر گرفته شده است. کنترل دسترسی باید در سمت سرور نیز اعمال شود. |

### تفکیک دامنه فعلی از توسعه آینده

- زبان محتوای محصول فارسی است.
- استفاده از واژه‌ها، نام ابزارها یا اصطلاحات انگلیسی در متن فارسی مجاز است؛ این موضوع به معنی پشتیبانی از زبان دوم در سطح محصول نیست.
- افزودن زبان دیگر در آینده نیازمند Change Request، تحلیل اثر، بازطراحی مدل داده و آزمون مهاجرت است؛ نباید صرفاً با فعال‌کردن یک تنظیم زبان انجام شود.

## 3. معماری منطقی مدل محتوا

مدل تک‌زبانه از یک رکورد اصلی برای هر محتوا و مجموعه‌ای از سکشن‌ها و بلوک‌های فارسی تشکیل می‌شود:

```text
Content [محتوا]
├── Metadata [فراداده فارسی]
├── Sections [سکشن‌ها]
│   └── Blocks [بلوک‌های محتوا]
├── Content Type Data [داده اختصاصی نوع محتوا]
├── Taxonomies & Relations [دسته‌بندی‌ها و روابط]
├── Media References [ارجاع به فایل‌ها]
└── Revision History [تاریخچه نسخه‌ها]

Templates [تمپلیت‌ها]
└── Template Versions [نسخه‌های تمپلیت]
    └── Section Definitions [تعریف سکشن‌های پیش‌فرض]
```

### مسئولیت هر لایه

- `Content`: هویت ثابت محتوا، نوع محتوا، عنوان، اسلاگ، SEO و وضعیت انتشار را نگه می‌دارد.
- `Content Sections`: ساختار و محتوای سکشن‌های فارسی را نگه می‌دارد.
- `Content Blocks`: بلوک‌های قابل مرتب‌سازی داخل سکشن‌ها را نگه می‌دارد.
- `Templates`: ساختارهای پیش‌فرض انواع محتوا را تعریف می‌کند.
- `Media`: فایل‌ها و متادیتای فارسی آن‌ها را مستقل از محتوای متنی مدیریت می‌کند.
- `Revision History`: نسخه‌های ثبت‌شده محتوا را برای بررسی و بازیابی نگه می‌دارد.
- `Taxonomies & Relations`: دسته‌بندی‌ها و ارتباط بین محتواها را مدیریت می‌کند.

## 4. انواع محتوای اصلی سایت

انواع محتوای اصلی در مدل فعلی:

| نوع محتوا | کاربرد |
|---|---|
| Profile | اطلاعات حرفه‌ای، معرفی، رزومه و راه‌های ارتباطی |
| Case Study | روایت عمیق مسئله، شواهد، تصمیم‌ها، فرایند و نتایج یک پروژه |
| Project | نمایش خلاصه یک پروژه یا خروجی، بدون الزام به داشتن کیس‌استادی کامل |
| AI Product | معرفی محصول، آزمایش، ورک‌فلو، ایجنت یا سیستم مبتنی بر AI |
| Article | مقاله‌ها و نوشته‌ها |
| Resource | کتاب، مقاله پژوهشی، ابزار، دوره و منابع یادگیری |

### تفاوت Project و Case Study

- `Project` برای نمایش خلاصه یک پروژه و اطلاعات کلیدی آن است.
- `Case Study` برای توضیح مستند مسئله، شناخت کاربر، شواهد، فرضیه‌ها، تصمیم‌ها، محدودیت‌ها، اعتبارسنجی و نتایج است.
- یک Project می‌تواند بدون Case Study وجود داشته باشد.
- یک Case Study می‌تواند به Project مرتبط شود.
- وجود Project به‌تنهایی به معنی وجود Case Study نیست.

### تمپلیت‌های اولیه Case Study

1. Product Design Case Study
2. AI Product Design Case Study
3. Product Strategy Case Study

#### Product Design Case Study

- Project Overview
- Background
- Problem Definition
- User Research
- User Insights
- Hypotheses
- Design Process
- Design Decisions
- Constraints & Trade-offs
- Validation
- Outcomes
- Learnings

#### AI Product Design Case Study

- Product Overview
- Problem Definition
- AI Opportunity
- User Needs
- AI Capabilities
- Knowledge Boundaries
- AI Behavior Contract
- Human-AI Interaction
- Agent Architecture Overview
- Trust & Transparency
- Evaluation
- Design Decisions
- Outcomes & Limitations

#### Product Strategy Case Study

- Business Context
- Product Context
- Strategic Problem
- Market & Competitive Analysis
- Opportunity Mapping
- Product Hypotheses
- Strategic Alternatives
- Decision Framework
- Roadmap
- Expected Outcomes
- Risks & Constraints

---

## 5. مدل داده پیشنهادی

این بخش ساختار مفهومی موجودیت‌ها و فیلدهای اصلی را مشخص می‌کند. نوع داده‌ها پیشنهادی‌اند و باید هنگام انتخاب دیتابیس و طراحی Schema دقیق بازبینی شوند.

### 5.1. `contents` — محتوای اصلی

هسته اصلی سیستم. هر محتوای منتشرشدنی یک رکورد در این جدول دارد.

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه یکتا و پایدار |
| `content_type` | Enum | نوع محتوا: PROFILE, CASE_STUDY, PROJECT, AI_PRODUCT, ARTICLE, RESOURCE |
| `internal_name` | String | نام داخلی برای مدیریت در CMS |
| `created_by` | UUID | شناسه ایجادکننده |
| `created_at` | Timestamp | زمان ایجاد |
| `updated_at` | Timestamp | آخرین تغییر |
| `deleted_at` | Timestamp / Nullable | زمان حذف نرم؛ مقدار خالی یعنی حذف نشده |

**قواعد:**
- شناسه اصلی محتوا پس از ایجاد ثابت می‌ماند.
- عنوان، اسلاگ، SEO و وضعیت انتشار مستقیماً در رکورد اصلی محتوا نگهداری می‌شوند.
- نوع محتوا تعیین می‌کند کدام ساختار اختصاصی باید وجود داشته باشد.
- حذف محتوا در حالت عادی باید Soft Delete [حذف نرم] باشد تا امکان بررسی وابستگی‌ها و بازیابی وجود داشته باشد.

### 5.2. فیلدهای محتوایی و انتشار در `contents`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `title` | String | عنوان فارسی محتوا |
| `slug` | String | شناسه یکتا در URL؛ سیاست مجاز بودن حروف فارسی یا لاتین باید در طراحی URL مشخص شود |
| `subtitle` | String / Nullable | زیرعنوان |
| `description` | Text / Nullable | توضیح کوتاه |
| `excerpt` | Text / Nullable | خلاصه |
| `seo_title` | String / Nullable | عنوان SEO |
| `seo_description` | String / Nullable | توضیح SEO |
| `publication_status` | Enum | DRAFT, REVIEW, PUBLISHED, ARCHIVED |
| `published_at` | Timestamp / Nullable | زمان انتشار |

**قواعد داده‌ای:**
- هر محتوا یک رکورد اصلی دارد و فیلدها و سکشن‌های محتوایی آن فارسی هستند.
- `slug` در کل مجموعه محتواهای قابل انتشار یکتا است.
- وضعیت انتشار مستقیماً به همان محتوا تعلق دارد.
- Draft یا Review نباید برای عموم قابل مشاهده باشد.
- هیچ منطق ترجمه یا Fallback زبانی در نسخه فعلی وجود ندارد.

### 5.3. `content_sections` — سکشن‌های محتوا

این جدول هسته تصمیم Hybrid [ترکیبی] است.

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه سکشن |
| `content_id` | UUID / FK | محتوای مالک سکشن |
| `section_key` | String | شناسه منطقی سکشن |
| `section_type` | Enum | نوع سکشن |
| `title` | String / Nullable | عنوان نمایشی سکشن |
| `content_data` | JSON | داده‌های ساختاری سکشن |
| `sort_order` | Integer | ترتیب نمایش |
| `is_visible` | Boolean | نمایش یا عدم نمایش |
| `source_definition_id` | UUID / Nullable | ارجاع به تعریف سکشن در تمپلیت |
| `created_at` | Timestamp | زمان ایجاد |
| `updated_at` | Timestamp | زمان تغییر |

انواع اولیه سکشن:

- TEXT
- RICH_TEXT
- IMAGE
- GALLERY
- QUOTE
- METRICS
- CHART
- VIDEO
- FILE
- CUSTOM_BLOCK

**رفتار سکشن‌ها:**
- هنگام ایجاد محتوا، سکشن‌های پیش‌فرض تمپلیت برای همان محتوا ساخته می‌شوند.
- مدیر می‌تواند سکشن‌های مجاز را اضافه، ویرایش، حذف و مرتب کند.
- سکشن Required [الزامی] قابل حذف نیست.
- تمام سکشن‌ها مستقیماً به همان محتوا تعلق دارند و در زبان فارسی ثبت می‌شوند.
- `source_definition_id` مشخص می‌کند سکشن از تعریف تمپلیت آمده یا یک سکشن سفارشی است.
- قاعده نهایی یکتایی `section_key` و امکان تکرار یک نوع سکشن باید در طراحی دیتابیس مشخص شود.

### 5.4. `content_blocks` — بلوک‌های داخل سکشن

برای محتوای بلوکی مانند مقاله‌ها و متن‌های ساختاریافته.

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه بلوک |
| `section_id` | UUID / FK | سکشن مالک |
| `block_type` | Enum | نوع بلوک |
| `block_data` | JSON | محتوای بلوک |
| `sort_order` | Integer | ترتیب بلوک |
| `created_at` | Timestamp | زمان ایجاد |

انواع بلوک پیشنهادی:

- PARAGRAPH
- HEADING
- IMAGE
- IMAGE_CAPTION
- QUOTE
- BULLET_LIST
- NUMBERED_LIST
- CODE_BLOCK
- LINK
- VIDEO_EMBED
- DIVIDER
- CALLOUT

**نکته طراحی:** باید مشخص شود کدام نوع سکشن از `content_blocks` استفاده می‌کند و کدام نوع داده را مستقیماً در `content_data` نگه می‌دارد. یک محتوا نباید هم‌زمان در هر دو محل به‌صورت تکراری ذخیره شود.

### 5.5. `templates` — تمپلیت‌ها

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه تمپلیت |
| `template_type` | Enum | نوع تمپلیت |
| `name` | String | نام |
| `description` | Text / Nullable | توضیح |
| `is_active` | Boolean | فعال یا غیرفعال |
| `created_at` | Timestamp | زمان ایجاد |

### 5.6. `template_versions` — نسخه‌های تمپلیت

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه نسخه تمپلیت |
| `template_id` | UUID / FK | تمپلیت اصلی |
| `version_number` | String | شماره نسخه |
| `schema_definition` | JSON | تعریف ساختار نسخه |
| `created_at` | Timestamp | زمان ایجاد |
| `is_active` | Boolean | فعال بودن برای محتوای جدید |

### 5.7. `template_section_definitions` — تعریف سکشن‌های تمپلیت

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه تعریف |
| `template_version_id` | UUID / FK | نسخه تمپلیت |
| `section_key` | String | کلید سکشن |
| `section_type` | Enum | نوع سکشن |
| `default_title` | String | عنوان پیش‌فرض |
| `default_order` | Integer | ترتیب پیش‌فرض |
| `is_required` | Boolean | الزامی بودن |
| `default_visible` | Boolean | نمایش پیش‌فرض |
| `default_config` | JSON | تنظیمات پیش‌فرض |

**قواعد نسخه‌بندی تمپلیت:**
- تغییر ساختار تمپلیت باید نسخه جدید ایجاد کند.
- نسخه قبلی نباید بازنویسی شود.
- محتوای موجود به نسخه‌ای از تمپلیت که با آن ساخته شده ارجاع می‌دهد.
- محتوای جدید از نسخه فعال استفاده می‌کند.
- انتقال محتوای قدیمی به نسخه جدید باید با Migration [مهاجرت داده] مشخص و قابل بررسی انجام شود.

### 5.8. `content_revisions` — تاریخچه نسخه‌ها

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه نسخه ثبت‌شده |
| `content_id` | UUID / FK | محتوای اصلی |
| `revision_number` | Integer | شماره نسخه در محدوده تعریف‌شده |
| `revision_type` | Enum | MANUAL_SAVE, AUTOSAVE, PUBLISH, RESTORE, ARCHIVE |
| `snapshot` | JSON | تصویر وضعیت محتوا در زمان ثبت |
| `change_summary` | Text / Nullable | شرح تغییر |
| `created_by` | UUID | عامل تغییر |
| `created_at` | Timestamp | زمان ثبت |
| `based_on_revision_id` | UUID / Nullable | نسخه مبنای تغییر یا بازیابی |
| `is_restorable` | Boolean / Not Null, default false | مشخص می‌کند Snapshot [تصویر وضعیت] کامل و قابل بازیابی است یا نه؛ Revisionهای قدیمی ناقص false می‌مانند |

**رفتار تاریخچه:**
1. ذخیره دستی، انتشار، بازیابی و نقاط مشخص Autosave [ذخیره خودکار] می‌توانند Revision [نسخه ثبت‌شده] جدید ایجاد کنند.
2. Autosave به معنی ایجاد نسخه دائمی در هر فشار کلید نیست.
3. نسخه‌های قبلی حذف یا بازنویسی نمی‌شوند.
4. Restore [بازیابی] باید یک نسخه جدید ایجاد کند، نه اینکه نسخه قبلی را پاک یا جایگزین کند.
5. تاریخچه هر محتوا باید مستقل و قابل پیگیری باشد.
6. Snapshot باید داده‌های لازم برای بازسازی وضعیت همان محدوده را داشته باشد؛ از جمله عنوان، اسلاگ، SEO، وضعیت انتشار، سکشن‌ها، بلوک‌ها، ترتیب و ارجاع فایل‌ها.
7. Snapshot کامل نسخه جدید باید `schema_version` و ارتباط‌های `content_media`، `content_section_media`، Taxonomy [دسته‌بندی]، Relation [ارتباط] و شناسه رسانه‌ها را ثبت کند؛ URL امضاشده در آن ذخیره نمی‌شود.
8. Revisionهای فعلی ۴۳گانه به‌دلیل نداشتن رسانه، Taxonomy و Relation کامل، پس از افزودن `is_restorable` با مقدار false باقی می‌مانند. Revisionهای جدید فقط وقتی `is_restorable=true` می‌گیرند که Snapshot کامل و قابل بازیابی ساخته شده باشد.
9. Restore فقط Revision کامل و قابل بازیابی را می‌پذیرد؛ شناسه‌های پایدار Section و Block باید حفظ شوند و Restore نباید Snapshot عمومی را منتشر یا جایگزین کند.
7. دامنه Revision باید روشن باشد: محتوای اصلی یا تمپلیت. طراحی دقیق این دامنه در مرحله دیتابیس باید نهایی شود.
8. پیشنهاد اجرایی: بازیابی یک نسخه منتشرشده ابتدا به Draft تبدیل شود و انتشار مجدد نیازمند اقدام جداگانه باشد. این مورد هنوز تصمیم قطعی محصولی نیست.

### 5.9. جداول اختصاصی انواع محتوا

#### `profiles`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `profile_image_id` | UUID / Nullable | تصویر پروفایل |
| `resume_media_id` | UUID / Nullable | فایل رزومه |
| `contact_email` | String / Nullable | ایمیل تماس |
| `social_links` | JSON | لینک‌های شبکه‌های اجتماعی |

متن معرفی، عنوان حرفه‌ای و توضیحات فارسی در فیلدهای محتوا و/یا سکشن‌های مربوط نگهداری می‌شوند.

#### `case_studies`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `template_version_id` | UUID / FK | نسخه تمپلیت |
| `role` | String | نقش |
| `team` | JSON | اعضا یا ترکیب تیم |
| `duration` | String | مدت پروژه |
| `industry_id` | UUID / Nullable | صنعت |
| `evidence_summary` | JSON | خلاصه وضعیت شواهد |

ساختار اصلی کیس‌استادی در `content_sections` قرار می‌گیرد؛ بنابراین برای هر سکشن نباید ستون جداگانه‌ای در جدول Case Study ساخته شود.

**نکته رابطه با Project:** در مدل اولیه، `project_id` در Case Study مطرح شده بود؛ اما برای جلوگیری از دو منبع حقیقت، رابطه Project و Case Study بهتر است از یک ساختار رابطه‌ای واحد مانند `content_relations` مدیریت شود. وجود هم‌زمان `project_id` و رابطه تکراری در جدول روابط توصیه نمی‌شود.

#### `projects`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `project_type` | Enum | نوع پروژه |
| `industry_id` | UUID / Nullable | صنعت |
| `my_role` | String | نقش |
| `responsibilities` | JSON | مسئولیت‌ها |
| `project_url` | String / Nullable | لینک پروژه |
| `is_featured` | Boolean | نمایش به‌عنوان پروژه منتخب |
| `project_status` | Enum | وضعیت پروژه |

#### `ai_products`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `ai_type` | Enum | PRODUCT, EXPERIMENT, WORKFLOW, AGENT, SYSTEM |
| `product_status` | Enum | CONCEPT, PROTOTYPE, LIVE |
| `problem` | Text / Nullable | مسئله‌ای که محصول یا آزمایش به آن می‌پردازد |
| `ai_capabilities` | JSON | قابلیت‌های AI |
| `human_role` | Text / Nullable | نقش انسان |
| `ai_role` | Text / Nullable | نقش AI |
| `knowledge_boundary` | JSON | مرزهای دانشی سیستم |
| `behavior_contract` | JSON | قرارداد رفتاری سیستم |
| `technical_overview` | JSON | نمای کلی فنی |
| `demo_url` | String / Nullable | لینک دمو |

AI Product / Experiment بخشی مستقل از Project و Case Study است. هر نمونه باید وضعیت واقعی خود را مشخص کند: Concept، Prototype یا Live. صرف استفاده از ابزار AI برای تولید یک ماکاپ، به‌تنهایی آن را به محصول AI تبدیل نمی‌کند.

#### `articles`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `author_name` | String / Nullable | نام نویسنده |
| `reading_time` | Integer / Calculated | زمان مطالعه، ترجیحاً محاسبه‌شده |
| `is_featured` | Boolean | مقاله منتخب |

عنوان، متن، اسلاگ، خلاصه، SEO و وضعیت انتشار مقاله در رکورد اصلی محتوا نگهداری می‌شوند. محتوای مقاله از سکشن‌ها و بلوک‌های مرتب‌شده تشکیل می‌شود.

#### `resources`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / PK, FK | اتصال به محتوای اصلی |
| `resource_type` | Enum | BOOK, RESEARCH_PAPER, ARTICLE, TOOL, COURSE, LEARNING_RESOURCE |
| `author` | String / Nullable | نویسنده |
| `publisher` | String / Nullable | ناشر |
| `external_url` | String / Nullable | لینک منبع |
| `rating` | Number / Nullable | امتیاز شخصی، در صورت نیاز |
| `personal_notes` | Text / Nullable | یادداشت شخصی |

---

## 6. مدل فایل‌ها و رسانه‌ها

فایل‌ها نباید فقط به‌صورت URL پراکنده داخل متن محتوا ذخیره شوند. هر فایل باید یک رکورد مستقل داشته باشد تا امکان استفاده مجدد، مدیریت متادیتا و بررسی وابستگی‌ها وجود داشته باشد.

### 6.1. `media_assets`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه فایل |
| `file_name` | String | نام فایل |
| `storage_key` | String | کلید یا مسیر ذخیره‌سازی |
| `mime_type` | String | نوع فایل |
| `file_size` | Integer | حجم فایل |
| `width` | Integer / Nullable | عرض تصویر |
| `height` | Integer / Nullable | ارتفاع تصویر |
| `access_level` | Enum | PUBLIC یا PRIVATE |
| `uploaded_at` | Timestamp | زمان آپلود |

فرمت‌های موردنیاز می‌توانند شامل JPG، PNG، WebP، SVG، PDF و سایر فایل‌های مجاز پروژه باشند.

فیلدهای `alt_text` و `caption` به‌صورت فارسی و در صورت نیاز مستقیماً به `media_assets` اضافه می‌شوند.

### 6.2. متادیتای فارسی رسانه

برای نسخه فعلی جدول `media_localizations` وجود ندارد. فیلدهای `alt_text` و `caption` در صورت نیاز مستقیماً روی `media_assets` ذخیره می‌شوند.

### 6.3. `content_media`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه رابطه |
| `media_id` | UUID / FK | فایل |
| `content_id` | UUID / FK | محتوای اصلی |
| `section_id` | UUID / Nullable | سکشن مرتبط |
| `usage_type` | Enum | کاربرد فایل |
| `sort_order` | Integer | ترتیب نمایش |

**قواعد مدیریت رسانه:**
- یک فایل می‌تواند در چند محتوا استفاده شود، بدون آپلود مجدد.
- پیش از حذف فایل، وابستگی‌ها و محل‌های استفاده بررسی شوند.
- فایل‌های عمومی و خصوصی باید سطح دسترسی متفاوت داشته باشند.
- Alt Text و Caption به زبان فارسی ثبت شوند.
- ترتیب تصاویر گالری قابل تغییر باشد.
- فایل‌های استفاده‌شده نباید بدون هشدار و بررسی وابستگی حذف شوند.

---

## 7. Taxonomy و دسته‌بندی‌ها

Taxonomy [رده‌بندی] برای دسته‌بندی، فیلتر و اتصال محتواها استفاده می‌شود. Taxonomy خودش یک محتوای منتشرشدنی مانند Article یا Project نیست.

### 7.1. `taxonomies`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه |
| `taxonomy_type` | Enum | نوع دسته‌بندی |
| `label` | String | نام نمایشی فارسی |
| `description` | Text / Nullable | توضیح فارسی |
| `slug` | String | شناسه متنی |
| `parent_id` | UUID / Nullable | دسته والد، در صورت نیاز به ساختار درختی |

انواع اولیه:
- Expertise
- Industry
- Topic
- Skill
- Tool
- Category

### 7.2. متادیتای دسته‌بندی

`taxonomy_localizations` در این مدل وجود ندارد؛ فیلدهای `label` و `description` مستقیماً در `taxonomies` نگهداری می‌شوند.

### 7.3. `content_taxonomies`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `content_id` | UUID / FK | محتوا |
| `taxonomy_id` | UUID / FK | دسته‌بندی |

ترکیب `content_id + taxonomy_id` باید یکتا باشد.

---

## 8. روابط بین محتواها

### 8.1. `content_relations`

برای مدیریت ارتباط بین انواع محتوا، از یک جدول رابطه عمومی استفاده می‌شود.

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه رابطه |
| `source_content_id` | UUID / FK | محتوای مبدأ |
| `target_content_id` | UUID / FK | محتوای مقصد |
| `relation_type` | Enum | نوع رابطه |
| `sort_order` | Integer | ترتیب نمایش |

انواع رابطه اولیه:
- PROJECT_CASE_STUDY
- RELATED_ARTICLE
- RELATED_PROJECT
- RELATED_AI_PRODUCT
- RELATED_RESOURCE

این ساختار امکان می‌دهد یک Project با یک یا چند Case Study مرتبط شود و محتواهای مرتبط دیگر نیز در آینده اضافه شوند.

**مواردی که هنگام پیاده‌سازی باید تعیین شوند:**
- جهت رابطه و معنای Source و Target
- مجاز بودن یا نبودن رابطه تکراری
- جلوگیری از اتصال یک محتوا به خودش
- اعتبار نوع محتوا برای هر نوع رابطه
- رفتار حذف یا آرشیو یکی از دو محتوای مرتبط

---

## 9. تنظیمات عمومی سایت

### `site_settings`

| فیلد | نوع پیشنهادی | توضیح |
|---|---|---|
| `id` | UUID | شناسه |
| `setting_key` | String | کلید تنظیم |
| `setting_value` | JSON | مقدار |
| `updated_at` | Timestamp | آخرین تغییر |

نمونه تنظیمات:
- زبان سایت: فارسی (`fa`)
- جهت نمایش: RTL
- تنظیمات Footer
- اطلاعات تماس عمومی
- SEO عمومی سایت

کلید `setting_key` باید در کل جدول یکتا باشد؛ چون تنظیمات تک‌زبانه وجود ندارد.

Home، Contact و Footer لزوماً نباید به‌عنوان نوع محتوای مستقل جدید تعریف شوند. در مدل فعلی می‌توان آن‌ها را از تنظیمات سایت، Profile و سکشن‌های قابل مدیریت تشکیل داد. جزئیات نهایی این بخش در طراحی CMS مشخص می‌شود.

---

## 10. نمودار رابطه‌های اصلی

```mermaid
erDiagram
    CONTENT ||--o| PROFILE : extends
    CONTENT ||--o| CASE_STUDY : extends
    CONTENT ||--o| PROJECT : extends
    CONTENT ||--o| AI_PRODUCT : extends
    CONTENT ||--o| ARTICLE : extends
    CONTENT ||--o| RESOURCE : extends

    CONTENT ||--o{ CONTENT_SECTIONS : contains
    CONTENT_SECTIONS ||--o{ CONTENT_BLOCKS : contains
    CONTENT ||--o{ CONTENT_REVISIONS : tracks

    TEMPLATE ||--o{ TEMPLATE_VERSIONS : versions
    TEMPLATE_VERSIONS ||--o{ TEMPLATE_SECTION_DEFINITIONS : defines
    TEMPLATE_VERSIONS ||--o{ CASE_STUDY : used_by

    CONTENT ||--o{ CONTENT_RELATIONS : source
    CONTENT ||--o{ CONTENT_RELATIONS : target

    MEDIA_ASSETS ||--o{ CONTENT_MEDIA : attached
    CONTENT ||--o{ CONTENT_MEDIA : uses
    CONTENT_SECTIONS ||--o{ CONTENT_MEDIA : references

    CONTENT ||--o{ CONTENT_TAXONOMIES : classified
    TAXONOMIES ||--o{ CONTENT_TAXONOMIES : classifies
```

این نمودار رابطه‌های منطقی را نشان می‌دهد. کلیدهای خارجی، رفتار حذف، محدودیت‌های یکتایی و قواعد یکپارچگی باید در طراحی دیتابیس مشخص شوند.

---

## 11. رفتار سیستم در سناریوهای کلیدی

### سناریو 1: تغییر ساختار تمپلیت

فرض: نسخه AI Product Case Study از v1.0 به v1.1 تغییر می‌کند.

1. نسخه جدید تمپلیت ساخته می‌شود.
2. تعریف سکشن‌های پیش‌فرض در نسخه جدید ثبت می‌شود.
3. کیس‌استادی‌های جدید از نسخه فعال جدید استفاده می‌کنند.
4. محتواهای قبلی همچنان به نسخه قبلی تمپلیت متصل می‌مانند.
5. مهاجرت محتوای قدیمی فقط با عملیات مشخص، قابل بررسی و قابل اعتبارسنجی انجام می‌شود.
6. تغییر تمپلیت نباید ساختار محتوای قبلی را ناخواسته تغییر دهد.

### سناریو 2: تغییر سکشن محتوا

فرض: مدیر سکشن Research را از یک Case Study حذف می‌کند.

- فقط همان محتوا تغییر می‌کند.
- تاریخچه محتوا یک Revision جدید ثبت می‌کند.
- اگر سکشن حذف‌شده Required باشد، عملیات حذف باید رد شود.

### سناریو 3: بازیابی محتوا

فرض: مدیر یک سکشن را اشتباهی حذف کرده است.

1. وارد Revision History می‌شود.
2. نسخه قبل از حذف را مشاهده می‌کند.
3. نسخه موردنظر را برای بازیابی انتخاب می‌کند.
4. سیستم وضعیت قبلی را بازسازی می‌کند.
5. سیستم یک Revision جدید از نوع RESTORE ثبت می‌کند.
6. نسخه‌های تاریخی قبلی دست‌نخورده باقی می‌مانند.



## 12. قواعد سیستمی و اعتبارسنجی

قواعد زیر باید در طراحی و پیاده‌سازی لحاظ شوند.

| Rule ID | قانون |
|---|---|
| CM-001 | هر محتوا یک شناسه اصلی و پایدار دارد. |
| CM-002 | فیلدها و سکشن‌های محتوایی هر محتوا در نسخه فعلی فارسی هستند. |
| CM-003 | سکشن‌ها و ترتیب آن‌ها مستقیماً به همان محتوا تعلق دارند. |
| CM-004 | تغییر تمپلیت، نسخه قبلی را بازنویسی نمی‌کند. |
| CM-005 | محتوای قدیمی باید با نسخه تمپلیت خودش قابل نمایش باشد. |
| CM-006 | تغییرات ثبت‌شده باید در تاریخچه قابل پیگیری باشند. |
| CM-007 | بازیابی نسخه قدیمی نباید تاریخچه قبلی را حذف کند. |
| CM-008 | فایل‌ها باید از محتوای متنی جدا و قابل استفاده مجدد باشند. |
| CM-009 | تغییر مدل داده باید با CMS و Frontend هماهنگ باشد. |
| CM-010 | تغییر ساختار نباید داده‌های قبلی را بدون Migration مشخص از بین ببرد. |
| CM-011 | Draft و Review نباید در سایت عمومی نمایش داده شوند. |
| CM-012 | Slug در کل محتوای قابل انتشار یکتا باشد. |
| CM-013 | فایل مورد استفاده پیش از حذف باید از نظر وابستگی بررسی شود. |
| CM-014 | نوع محتوای اصلی باید با رکورد اختصاصی نوع محتوا سازگار باشد. |
| CM-015 | سکشن Required قابل حذف نیست. |
| CM-016 | هر محتوا یک وضعیت انتشار مستقل دارد. |
| CM-017 | تغییرات مهم ساختار و محتوا باید قابل ممیزی باشند. |

### نکته درباره سکشن Required

تصمیم قطعی فعلی این است که سکشن Required قابل حذف نباشد. پیشنهاد تکمیلی این است که انتشار محتوا با سکشن Required خالی نیز مجاز نباشد. این شرط دوم هنوز باید تأیید شود و نباید بدون تصمیم محصولی به‌عنوان قانون قطعی پیاده‌سازی شود.

---

## 13. تاریخچه، ذخیره خودکار و بازیابی

برای جلوگیری از شلوغ‌شدن تاریخچه، سه مفهوم باید از هم جدا شوند:

| مفهوم | رفتار |
|---|---|
| Autosave [ذخیره خودکار] | جلوگیری از ازدست‌رفتن تغییرات در حین کار؛ لزوماً هر بار Revision دائمی ایجاد نمی‌کند. |
| Revision [نسخه ثبت‌شده] | ثبت یک نقطه مشخص و قابل بازیابی از محتوا |
| Restore [بازیابی] | بازگرداندن وضعیت یک نسخه قدیمی و ثبت آن به‌عنوان نسخه جدید |

نقاط پیشنهادی ایجاد Revision:
- ذخیره دستی
- انتشار
- آرشیو
- بازیابی
- نقاط مشخص Autosave

مواردی که هنوز در مرحله فنی باید تعیین شوند:
- فاصله زمانی Autosave
- تعریف تغییر معنادار برای ایجاد Revision
- سیاست نگهداری نسخه‌ها و محدودیت احتمالی حجم
- ساختار دقیق Snapshot
- سطح Revision: محتوای اصلی یا تمپلیت
- روش نمایش و مقایسه تفاوت دو نسخه

---

## 14. قواعد کلیدی یکپارچگی داده

موارد زیر برای طراحی دیتابیس باید بررسی و اعمال شوند:

| جدول / محدوده | قاعده پیشنهادی |
|---|---|
| `contents` | یکتایی `slug` در کل مجموعه محتوای قابل انتشار |
| `content_sections` | ایندکس روی `(content_id, sort_order)` |
| `content_blocks` | ایندکس روی `(section_id, sort_order)` |
| `content_revisions` | ایندکس متناسب با محدوده نسخه و شماره Revision |
| `content_media` | ایندکس روی `(content_id, section_id)` |
| `content_taxonomies` | یکتایی `(content_id, taxonomy_id)` |
| `template_versions` | یکتایی `(template_id, version_number)` |
| `template_section_definitions` | یکتایی `(template_version_id, section_key)` |
| `site_settings` | یکتایی `setting_key` |

این موارد پیشنهاد طراحی‌اند؛ جزئیات نهایی باید با دیتابیس انتخاب‌شده تطبیق داده شوند.

---

## 15. نقاط قوت، هزینه‌ها و ریسک‌ها

| تصمیم | مزیت | هزینه یا ریسک |
|---|---|---|
| Hybrid Sections | تعادل بین ساختار پیش‌فرض و انعطاف مدیر | نیازمند مدیریت سکشن‌های الزامی و نسخه‌بندی تمپلیت |
| Full Version History | امکان بررسی، مقایسه و بازیابی | افزایش حجم ذخیره‌سازی و پیچیدگی پیاده‌سازی |
| Versioned Templates | حفظ سازگاری محتوای قدیمی | نیازمند سیاست مهاجرت و پشتیبانی از نسخه‌های قدیمی |
| Reusable Media Library | استفاده مجدد از فایل‌ها و مدیریت متمرکز | نیازمند کنترل وابستگی‌ها و متادیتای فارسی |
| Generic Content Relations | توسعه‌پذیری رابطه بین انواع محتوا | نیازمند اعتبارسنجی نوع و جهت رابطه |

---

## 16. موارد باز برای مرحله توسعه

این موارد مانع استفاده از مدل مفهومی به‌عنوان مبنای ادامه کار نیستند، اما پیش از پیاده‌سازی واقعی باید تعیین تکلیف شوند.

### 16.1. انتخاب فناوری و دیتابیس
- انتخاب دیتابیس و نسخه آن
- انتخاب Storage [فضای ذخیره‌سازی] فایل‌ها
- انتخاب روش احراز هویت و اعمال دسترسی مدیر
- تعیین محل اجرای CMS و Frontend

### 16.2. رفع ابهام‌های مدل داده
- تعیین یک منبع حقیقت برای رابطه Project و Case Study؛ پیشنهاد فعلی استفاده از `content_relations` و پرهیز از رابطه تکراری `project_id`.
- تعیین دامنه Revision و ساختار دقیق شماره‌گذاری نسخه‌ها.
- تعیین اینکه کدام سکشن‌ها از `content_blocks` استفاده می‌کنند و کدام داده را در `content_data` نگه می‌دارند.
- تعیین امکان تکرار سکشن‌ها و قاعده یکتایی `section_key`.
- تعیین محدودیت‌های FK، حذف آبشاری و Soft Delete.
- تضمین سازگاری `content_type` با جدول اختصاصی مربوط به آن.
- تعیین یکتایی و رفتار تنظیمات عمومی سایت.

### 16.3. زبان و SEO
- زبان محتوای نسخه فعلی فارسی است و `lang="fa"` باید در خروجی عمومی صحیح تنظیم شود.
- جهت نمایش صفحات فارسی RTL است.
- برای هر محتوا یک Slug و مجموعه Metadata [فراداده] وجود دارد.
- Canonical باید به URL اصلی همان محتوا اشاره کند.
- Hreflang و منطق Fallback زبانی در نسخه فعلی نیاز نیست.

### 16.4. قواعد انتشار
- تأیید یا رد شرط غیرخالی‌بودن سکشن‌های Required هنگام انتشار.
- تعیین فیلدهای اجباری هر نوع محتوا و هر تمپلیت.
- تعیین قواعد انتشار، آرشیو و بازگردانی.
- تعیین اینکه Restore همیشه به Draft برود یا وضعیت قبلی را حفظ کند.

### 16.5. CMS و ویرایشگر
- جزئیات Autosave و Revision
- Preview [پیش‌نمایش] عمومی
- Rich Text / Block Editor
- Drag & Drop [کشیدن و رهاکردن] برای ترتیب سکشن‌ها و بلوک‌ها
- Media Library [کتابخانه رسانه]
- هشدار درباره سکشن‌های الزامی و فایل‌های در حال استفاده

---

## 17. سناریوهای پذیرش اولیه

این سناریوها مبنای آزمون مدل و CMS در مرحله‌های بعد هستند.

| ID | سناریو | نتیجه مورد انتظار |
|---|---|---|
| AT-001 | ایجاد Case Study فارسی | یک رکورد محتوا با فیلدهای فارسی و وضعیت پیش‌نویس ساخته شود. |
| AT-002 | ایجاد محتوای جدید | محتوا بدون ساخت رکورد ترجمه یا Localization ذخیره شود. |
| AT-003 | حذف یک سکشن اختیاری | همان محتوا تغییر کند و Revision جدید ثبت شود. |
| AT-004 | حذف سکشن Required | سیستم عملیات را رد کند. |
| AT-005 | ایجاد سکشن سفارشی | سکشن فقط به همان محتوا متصل شود. |
| AT-006 | تغییر تمپلیت | نسخه جدید ساخته شود و محتوای قبلی به نسخه قدیمی متصل بماند. |
| AT-007 | بازیابی Revision | وضعیت قبلی بازیابی و یک Revision جدید ثبت شود. |
| AT-008 | درخواست محتوای منتشرنشده | هیچ Draft یا Review در سایت عمومی نمایش داده نشود. |
| AT-009 | محتوای فارسی Draft | محتوای Draft در سایت عمومی نمایش داده نشود. |
| AT-010 | استفاده مجدد از یک تصویر | فایل دوباره آپلود نشود و ارجاع جدید ایجاد شود. |
| AT-011 | حذف فایل در حال استفاده | سیستم وابستگی‌ها را نشان دهد و حذف بی‌هشدار انجام نشود. |
| AT-012 | تغییر ساختار مقاله | بلوک‌های قدیمی بعد از تغییر Schema قابل خواندن بمانند. |
| AT-013 | تغییر مدل داده | CMS و Frontend نیز هماهنگ و آزمون شوند. |
| AT-014 | انتشار با سکشن Required خالی | نتیجه باید مطابق تصمیم نهایی محصول باشد؛ این قاعده هنوز تأیید نشده است. |

---

## 18. جمع‌بندی وضعیت

مدل مفهومی نسخه 1.2 تک‌زبانه برای ادامه طراحی و توسعه به‌عنوان مبنا پذیرفته می‌شود؛ اما نباید آن را Schema نهایی دیتابیس یا دستور اجرایی ساخت CMS تلقی کرد. جزئیات فنی و محدودیت‌های اجرایی باید در مرحله معماری و آزمون Payload اعتبارسنجی شوند.

### آنچه در این نسخه تثبیت شده است
- هر محتوا یک رکورد اصلی با داده‌های فارسی دارد.
- موجودیت Localization و منطق ترجمه در نسخه فعلی وجود ندارد.
- ساختار سکشن‌ها Hybrid است.
- سکشن‌های Required قابل حذف نیستند.
- تمپلیت‌ها نسخه‌بندی می‌شوند.
- تاریخچه نسخه‌ها و بازیابی در معماری دیده شده است.
- فایل‌ها مستقل و قابل استفاده مجدد هستند.
- روابط بین محتواها ساختار عمومی دارند.
- تغییر محتوا باید در مدل داده، CMS و Frontend منعکس شود.
- زبان سایت و CMS فارسی است و هنگام ایجاد محتوا نیازی به انتخاب زبان نیست.

### آنچه برای مرحله بعد باقی مانده است
1. بازبینی و تکمیل ابهام‌های مدل.
2. انتخاب دیتابیس و فناوری‌های اجرایی.
3. تهیه Data Dictionary [فرهنگ داده] نهایی.
4. تعریف جدول‌ها، کلیدهای خارجی، Constraints [محدودیت‌ها] و Indexes [ایندکس‌ها].
5. طراحی API و قرارداد داده بین CMS و Frontend.
6. پیاده‌سازی مرحله‌ای همراه با آزمون سازگاری و مهاجرت.

**وضعیت نهایی این سند:** مبنای نسخه بعدی طراحی؛ قابل توسعه و اصلاح در مرحله بعد، بدون ادعای نهایی‌بودن جزئیات فنی.


---

## Change Log — v1.2

- حذف `content_localizations` و تمام روابط وابسته به Localization.
- انتقال عنوان، اسلاگ، SEO و وضعیت انتشار به رکورد اصلی `contents`.
- اتصال مستقیم `content_sections` و `content_revisions` به محتوا.
- حذف `media_localizations` و `taxonomy_localizations`؛ متادیتای فارسی در رکورد اصلی نگهداری می‌شود.
- حذف تنظیمات زبان جایگزین، Fallback و قواعد انتشار چندزبانه.
- حفظ نسخه‌بندی تمپلیت‌ها، تاریخچه، کتابخانه رسانه، روابط محتوا و قواعد Required Sections.

---

# UX Update — Content Creation Flow (2026-12-15)

## 17. Initial content creation

The initial creation screen collects only two user-entered values:

| Field | Required | Meaning |
|---|---:|---|
| `title` | Yes | عنوان اصلی محتوا |
| `description` | Yes | توضیحات مختصر برای معرفی و شناسایی محتوا |

Submitting this step creates a `DRAFT` record in `contents`. The system derives `internal_name` from the title and generates an initial unique `slug` from a normalized title plus a short identifier. These are generated defaults, not additional user inputs. The slug remains editable in Advanced Settings.

## 18. Type-specific continuation

### Case Study

After creating the Draft, the user must select one active template before entering the editor:

- `PRODUCT_DESIGN` — روایت مسئله، تحقیق، فرضیه‌ها، فرایند طراحی، تصمیم‌ها و نتایج.
- `AI_PRODUCT_DESIGN` — فرصت AI، قابلیت‌ها، مرزهای دانش، رفتار سیستم، تعامل انسان و AI و ارزیابی.
- `PRODUCT_STRATEGY` — زمینه کسب‌وکار، مسئله استراتژیک، تحلیل بازار، فرصت‌ها، گزینه‌ها و نقشه راه.

The selected active `template_version_id` is assigned to the content and its `template_section_definitions` are instantiated as `content_sections`. The editor is entered only after this explicit selection.

### Article

Article creation skips the Case Study template-selection step. The system assigns the active `ARTICLE` template and instantiates its initial body section before opening the Article editor.

## 19. Advanced Settings

The following fields are excluded from the initial creation form and are managed in a collapsed Advanced Settings area after Draft creation:

- `internal_name` — نام مدیریتی محتوا که برای مخاطب نمایش داده نمی‌شود.
- `slug` — شناسه متنی انتهای URL صفحه.
- `excerpt` — خلاصه کوتاه برای کارت‌ها و فهرست محتوا.
- `seo_title` — عنوان پیشنهادی برای نتایج موتور جست‌وجو.
- `seo_description` — توضیح کوتاه برای معرفی صفحه در نتایج جست‌وجو.
- `publication_status` — وضعیت چرخه انتشار.
- `scheduled_at` — زمان انتشار زمان‌بندی‌شده.
- Taxonomies — دسته‌بندی‌ها و برچسب‌های محتوا.
- Content Relations — ارتباط محتوا با پروژه‌ها یا محتواهای مرتبط.

Each technical field must include a concise helper explanation. Advanced Settings must not obstruct the primary writing task.

## 20. Multi-selection interaction rule

Every CMS control that accepts multiple values must use a reusable chip-based multi-select pattern:

- Selected values are visible as removable chips.
- Option lists are searchable when they can grow beyond a short list.
- Each selected value can be removed individually.
- Native multi-select controls that require Ctrl/Command are not permitted.
- Single-choice fields, including Case Study template selection, remain radio/single-select controls and are not represented as multi-select chips.

This is a CMS interaction rule; it does not change taxonomy IDs, content relations, database entities or RAG metadata contracts.\n\n---\n\n# Media Data Model Update — 2026-12-16\n\n## Media asset bucket resolution
The existing `media_assets.bucket_id` identifies the Storage bucket for each file. Readers and signed-URL generation must use this field rather than hardcoding a bucket name. Existing rows remain associated with `portfolio-media` and their storage paths and IDs are preserved.

## Cover association
- A content cover is represented by `content_media` with `usage_type = COVER`.
- The editor enforces a single active COVER association per content when replacing it. Replacement deletes only the old association; it does not delete the old asset.
- Homepage cards resolve the related asset by `bucket_id` and `storage_path` and create a signed URL from the corresponding bucket.

## Section media
`content_section_media` remains the contextual per-section relation, with `media_role`, order, caption, description, alt text and optional source URL. The allowed roles are:
- `SINGLE_IMAGE`: one image.
- `GALLERY_IMAGE`: ordered image items; `content_sections.content_data.gallery_layout` controls `GRID` or `SLIDESHOW`.
- `ATTACHMENT`: uploaded PDF or MP4/WebM; video is rendered using the native video player based on MIME type.
- `VIDEO_EMBED`: existing validated YouTube/Vimeo URL; backward compatibility retained.
- `ATTACHMENT`: uploaded PDF.

## Preview Storage constraints
- Bucket: `portfolio-media-preview`, private.
- Per-file cap: 52,428,800 bytes (50 MiB).
- MIME allowlist: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`, `video/webm`, `application/pdf`.
- Existing `portfolio-media` bucket settings and stored objects are not changed.
- TUS resumable upload is a transport mechanism and does not alter the content schema or bypass bucket limits.
- Preview bucket is separate at the Storage layer only; database records still reside in the same Supabase project.

## Compatibility
- Existing content and media IDs remain stable.
- Existing `content_media` associations and legacy section media remain readable.
- Existing assets default to `portfolio-media`; all new Preview uploads store `bucket_id = portfolio-media-preview`.
- RAG indexing and retrieval contracts do not change in this update; no RAG ingestion is performed.


---

## اصلاح قرارداد نمایش پیوست‌های رسانه‌ای — 2026-12-16

### قاعده رندر
نقش رسانه (`media_role`) مشخص می‌کند فایل از چه مسیر محتوایی به سکشن متصل شده است؛ اما به‌تنهایی نوع نمایش را تعیین نمی‌کند. رندرکننده باید ترکیب نقش رسانه و MIME را بررسی کند:

| شرط MIME | نمایش مورد انتظار |
|---|---|
| `image/*` | تصویر درون‌صفحه‌ای با متن جایگزین و کپشن |
| `video/*` | پخش‌کننده بومی ویدئو |
| `application/pdf` و سایر انواع | لینک فایل |

این قاعده برای پیوست‌های سکشن با نقش `ATTACHMENT` و پیوست‌های سطح محتوا اعمال می‌شود. مسیرهای اختصاصی `COVER`، `SINGLE_IMAGE` و `GALLERY_IMAGE` همچنان حفظ می‌شوند.

### اثر بر مدل داده
- هیچ جدول، ستون، Constraint یا رابطه جدیدی لازم نیست.
- `media_assets.mime_type` منبع تشخیص نوع فایل است.
- شناسه‌های موجود `media_assets` و ارتباط‌های `content_media` و `content_section_media` بدون تغییر حفظ می‌شوند.
- این تغییر صرفاً قرارداد نمایش فرانت‌اند است و رفتار بازیابی/ایندکس RAG را تغییر نمی‌دهد.


---

# Addendum — Revision, Publication Safety & Editor Architecture (2026-12-17)

**Status:** Approved implementation direction; not yet implemented in code or database.
**Compatibility rule:** Additive changes only. Existing content IDs, section IDs, block IDs, media references and historical revisions must be preserved unless an explicitly reviewed restore operation changes the working copy.

## 16.1 Separate working content from published content

The current application edits the same `contents` and `content_sections` records that the public website reads. This means saving changes to an already published item can alter its public representation before an explicit publish action.

To prevent this without replacing the CMS tables, introduce an additive published read model:

### `content_publications` — current pointer to an immutable public snapshot

Each published snapshot value is immutable after publication. A later Publish atomically replaces the row's snapshot with a new complete version; the historical revision remains in `content_revisions`.

| Field | Type | Purpose |
|---|---|---|
| `id` | UUID | Publication record ID |
| `content_id` | UUID / FK, unique | Content represented by the publication |
| `revision_id` | UUID / nullable FK | Revision explicitly published; nullable only for legacy backfill when no exact historical publish revision can be proven |
| `snapshot` | JSONB | Complete immutable public snapshot |
| `is_public` | Boolean | Whether this snapshot is currently publicly readable |
| `published_at` | Timestamp | Explicit publication time |
| `created_at` | Timestamp | Record creation |
| `updated_at` | Timestamp | Last publication pointer update |

The public website must read published content from this table, not from mutable working rows. The snapshot must contain all data required to render the public page: content metadata, ordered sections, ordered blocks, template version reference, media associations and the media metadata needed to resolve referenced files, taxonomy references and content relations that are part of the public experience.

Snapshot contract:
- Include a `schema_version` so future snapshot formats can be migrated deliberately.
- Include a flattened `media_objects` array with `bucket_id` and `storage_path` for every file referenced by content-level media, section media or media blocks. Include asset metadata, but never store expiring signed URLs; the server resolves URLs at read time.
- Public Storage read policies must authorize objects through active `content_publications` snapshots after cutover, not through mutable working associations.
- Store relation targets as `target_content_id` only. Public readers resolve the target through an active `content_publications` row; do not copy target titles or slugs from mutable working tables into another content's snapshot.
- A media asset or Storage object referenced by any `is_public = true` snapshot must not be soft-deleted or physically removed. Media replacement is two-phase: publish a snapshot that no longer references the old object, then allow cleanup only after no public snapshot references it.
- A legacy backfill may have a null `revision_id` when the historical revision corresponding to the current public state cannot be proven. Every new manual or scheduled Publish must set `revision_id` to the newly created PUBLISH revision.

The existing content tables remain the CMS working model. They are not replaced.

### Publication rules

1. Creating content creates a Draft; it does not create a public snapshot.
2. Saving content or sections never publishes.
3. Editing an already published item updates the working copy and records a revision; the existing public snapshot remains unchanged.
4. Preview reads the working copy and remains private.
5. Publish is a separate, explicit action. It creates a complete revision and atomically replaces the public snapshot.
6. Archive/unpublish/soft-delete must make the publication non-public without deleting its historical snapshot.
7. Public read policies for mutable working tables must only be removed after every public route has moved to the published read model and has passed access tests.
8. Scheduled publication must use the same atomic publication operation as manual Publish. When a scheduled item becomes due, the operation must create a complete PUBLISH revision and replace the public snapshot in the same transaction. A failed operation must not leave the item marked Published without a corresponding snapshot; retries must be idempotent and must not create duplicate publication revisions.
9. If a public RAG/retrieval index is implemented, its source of truth is the published snapshot. Draft edits must not update the public index; successful manual or scheduled publication updates the eligible revision, while unpublish, archive and soft-delete remove or invalidate the corresponding public retrieval entry. Private/admin retrieval, if ever introduced, must be separately authorized.

## 16.2 Revision contract

A revision is an immutable, reconstructable snapshot of one content item at a point in time.

A complete new-format snapshot includes:
- `contents` fields required to reconstruct the content;
- ordered `content_sections`, retaining stable section IDs and source-definition references;
- ordered `content_blocks`, retaining stable block IDs;
- `content_media` and `content_section_media` associations, including role, order, caption, description, alt text and source URL;
- taxonomy associations;
- content relations that are in the defined revision scope;
- template version reference and publication metadata.

Rules:
1. Revision numbers are allocated transactionally while locking the parent content row; concurrent saves must not produce duplicate numbers.
2. A content mutation and its revision insert must succeed or fail together.
3. A failed revision insert must never be silently ignored.
4. Existing revisions are immutable. New behavior must not rewrite old snapshots in place.
5. `based_on_revision_id` identifies the source revision for a restore or an explicitly branched working copy.
6. Restore applies a selected snapshot to the working copy in one database transaction and creates a new `RESTORE` revision.
7. Restore never changes the currently published snapshot. Republishing requires a separate explicit action.
8. Legacy snapshots that do not contain the full required scope must be identified as legacy and must not be presented as safely restorable. The current 43 revisions are known to omit media, taxonomy and relation associations from their snapshot payload.
9. Snapshot scope and revision type are separate concepts: `revision_type` describes the event; publication state is represented by the publication read model.

## 16.3 Content Editor architecture

The editor is a set of type-aware authoring workflows over the existing content model, not one generic form and not a CMS rewrite.

**Shared editor shell**
- Save state, unsaved-change indicator, preview, revision history and publication controls.
- Shared media, taxonomy and relation components.
- Shared validation, error feedback, keyboard and RTL conventions.

**Case Study editor**
- Uses the selected immutable template version as the source for initial section definitions.
- Uses typed section editors based on `section_type` and the section's configuration.
- Keeps section ordering, visibility, required state and media associations explicit.
- Does not expose raw JSON as the normal authoring interface.

**Article editor**
- Uses ordered content blocks as the canonical structured body.
- Supports the block types defined in the database contract.
- Provides block insertion, editing, reordering and removal.
- A compatibility adapter must continue to read existing `content_data.html` / `content_data.text` content until a tested conversion is approved.
- No existing content is bulk-converted or deleted as part of the editor refactor.

**Editor behavior**
- Save and Publish are separate actions.
- Preview is private and does not change publication state.
- Autosave is a separate persistence behavior, not a publication action. It is introduced only after the editor's canonical payload and failure handling are tested.
- The deprecated `document.execCommand` implementation is not the long-term editor contract. Select a replacement only after the canonical document format and backward-compatibility adapter are tested.

## 16.4 Migration and test-data safety

- Production migration baseline reconciliation is complete: all 10 historical SQL statements were recovered from `supabase_migrations.schema_migrations.statements`, restored with matching 14-digit versions, and compared against the stored statements (10/10 exact). The development branch now contains 13 migration files: those 10 immutable historical files plus three additive development-only migrations: `20261217094635_add_content_publications.sql`, `20261217095629_add_revision_snapshot_v1.sql` and `20261217101601_revision_and_manual_publish.sql`. All were generated with `supabase migration new` by `.github/workflows/prepare-migration.yml`. GitHub Actions Run #46 rebuilt an empty local Supabase database, applied all 13 migrations, ran deterministic fixtures, passed 91 pgTAP assertions and 5 migration-reconciler tests, passed the CLI help check, and reported no public-schema lint errors. The migrations add the Published Snapshot read model, complete revision snapshot builder/`is_restorable`, and transactional revision recording, working-copy metadata Save and manual Publish. All three are development-only and have not been applied to the shared Supabase project: live Production still has 10 migration history rows, no `content_publications` table and no `is_restorable` column. No historical SQL was guessed or replayed against the live database.
- New schema work must be additive and forward-only. No reset, replay, destructive cleanup or reconstruction of missing historical SQL is allowed.
- Draft migrations must be committed to the development branch for review and must not be applied to the shared live database without separate approval.
- The Preview environment currently shares the Supabase database with Production; a separate Storage bucket does not isolate database rows. Therefore test records must not be inserted into the shared database.
- Once an isolated test database is available (prefer the ephemeral CI Supabase stack; a managed Supabase branch requires separate cost approval), use the deterministic test content ID `00000000-0000-4000-8000-00000000c001` and marker `CMS_HARDENING_TEST_2026_12_17`. All related test rows must carry or reference this marker and be removable without touching real content.

## 16.5 Explicit non-goals

- No full CMS rewrite.
- No deletion of existing content or historical revisions.
- No bulk conversion of legacy rich-text payloads.
- No automatic publication on Save or Preview.
- No database cleanup based only on an unused-index or overlapping-policy warning.
- No Production schema, data, Storage, Auth or deployment changes without explicit approval.


### Transactional lifecycle functions — implementation contract
- `record_content_revision(content_id, revision_type, change_summary)` locks the parent content row, assigns the next revision number, links `based_on_revision_id`, builds a schema-version-1 complete snapshot and inserts the revision with `is_restorable=true`.
- `save_content_metadata(content_id, payload, change_summary)` updates editable metadata and creates a MANUAL_SAVE revision in the same database transaction. It rejects lifecycle fields such as `publication_status`, `published_at`, `scheduled_at` and `deleted_at`; it does not change the Published Snapshot.
- `publish_content(content_id, change_summary)` validates the content, changes publication state, creates a PUBLISH revision, builds the public snapshot and updates `content_publications` in the same transaction. Any failure rolls back the status, revision and snapshot together.
- These functions are prepared in migration `20261217101601_revision_and_manual_publish.sql` and CI-tested. The current application actions have not yet been refactored to call them. Do not treat the feature as active until the matching code and public-route cutover are complete.

---

## قرارداد داده‌ای Save و Published Snapshot — 2026-12-17

### تفکیک Working Copy و نسخه عمومی
- `contents` و روابط محتوایی آن منبع Working Copy [نسخه در حال ویرایش] هستند.
- `content_publications` منبع نسخه عمومی منتشرشده است.
- Save اطلاعات Metadata [فراداده] باید از `save_content_metadata` استفاده کند و در همان تراکنش یک Revision کامل از نوع `MANUAL_SAVE` ثبت کند.
- تابع `save_content_metadata` نباید فیلدهای چرخه انتشار شامل `publication_status`، `published_at`، `scheduled_at` و `deleted_at` را بپذیرد.
- ثبت Revision مستقل باید از `record_content_revision` عبور کند؛ شماره نسخه، زنجیره `based_on_revision_id`، Snapshot کامل و `is_restorable` در دیتابیس تعیین می‌شوند.
- انتشار دستی باید از `publish_content` انجام شود؛ تغییر وضعیت، ثبت Revision از نوع `PUBLISH`، ساخت Snapshot عمومی و تغییر اشاره‌گر انتشار باید در یک تراکنش باشند.
- Save پس از انتشار فقط Working Copy و تاریخچه را تغییر می‌دهد؛ Snapshot عمومی تا Publish بعدی ثابت می‌ماند.
- خطا در هر RPC باید عملیات متناظر را ناموفق کند و نباید به‌عنوان ذخیره یا انتشار موفق نمایش داده شود.

### مرز فعلی پیاده‌سازی
- این قرارداد برای Save اطلاعات اصلی، ثبت Revision از مسیر helper و Publish دستی اعمال می‌شود.
- تغییرات سکشن، بلاک، مدیا، Taxonomy [دسته‌بندی] و Relation [ارتباط] هنوز در همه مسیرها با ثبت Revision در یک تراکنش مشترک نیستند؛ تا زمان تکمیل آن RPCها، این ریسک باید در وضعیت پیاده‌سازی باز بماند.
