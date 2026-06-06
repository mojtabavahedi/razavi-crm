# CRM املاک رضوی — Frontend

پایه‌ی پروژه (فاز صفر: زیرساخت). دوزبانه (فارسی RTL پیش‌فرض / انگلیسی LTR).

## Stack

Vite + React 18 + TypeScript · Tailwind + shadcn/ui · TanStack Query v5 · React Router v6 · React Hook Form + Zod · react-i18next

## اجرا

```bash
npm install
npm run dev        # سرور توسعه
npm run build      # بیلد پروداکشن
npm run typecheck  # بررسی تایپ
```

متغیرهای محیطی در `.env` (نمونه در `.env.example`):

- `VITE_API_URL` — آدرس پایه‌ی API.
- `VITE_USE_MOCK_AUTH=true` — ورود ساختگی بدون بک‌اند (برای توسعه). در این حالت **نقش از روی ایمیل** تعیین می‌شود (جدول زیر).
- `VITE_USE_MOCK=true` — داده‌های ساختگی in-memory برای سرویس‌ها.

## ورود با نقش‌های مختلف (حالت توسعه)

وقتی `VITE_USE_MOCK_AUTH=true` باشد، رمز عبور هر چیزی (حداقل ۴ کاراکتر) قابل قبول است و **نقش از بخش قبل از `@` ایمیل** خوانده می‌شود. برای دیدن CRM از دید هر نقش کافی است Logout کرده و با ایمیل مربوطه دوباره وارد شوید (نقش داخل توکن mock ذخیره می‌شود و بعد از رفرش هم باقی می‌ماند):

| ایمیل نمونه       | نقش                     | دسترسی                                                   |
| ----------------- | ----------------------- | -------------------------------------------------------- |
| `agent@test.com`  | مشاور (سارا کریمی)      | فقط فایل‌ها، مشتریان، قیف فروش و قراردادهای **خودش**     |
| `agent2@test.com` | مشاور ارشد (نگار حسینی) | فقط فایل‌ها، مشتریان، قیف فروش و قراردادهای **خودش**     |
| `senior@test.com` | (نگار حسینی) مشاور ارشد | داده‌های خودش + تیمش، و **مدیریت کاربرانِ مشاوران خودش** |
| `admin@test.com`  | مدیر سیستم              | **همه‌چیز** + گزارش‌های مدیریتی + مدیریت کامل کاربران    |

> هر ایمیل دیگری (مثل `ali@razavi.local`) به‌صورت پیش‌فرض `admin` در نظر گرفته می‌شود.

### مدل نقش‌ها و محدودسازی داده

سلسله‌مراتب نقش‌ها: `agent` < `senior` < `admin` (در `src/types/enums.ts`).

- **مشاور (`agent`)** — فقط رکوردهایی که مالکشان خودش است (فایل‌ها بر اساس `agentId`، مشتریان بر اساس `assignedAgentId`، قراردادها بر اساس `agentId`).
- **مشاور ارشد (`senior`)** — داده‌های خودش به‌علاوه‌ی تیمش (مشاورانی که `managerId` آن‌ها برابر شناسه‌ی اوست)، و دسترسی به افزودن/ویرایش/غیرفعال‌کردن مشاوران تیم خودش در بخش «کاربران».
- **مدیر سیستم (`admin`)** — دسترسی کامل، گزارش‌های مدیریتی و مدیریت همه‌ی کاربران.

محدودسازی به‌صورت متمرکز در hook به نام `useDataScope()` انجام می‌شود (مجموعه‌ی شناسه‌های مجاز را برمی‌گرداند؛ `null` یعنی نامحدود/مدیر) و سرویس‌های لیست نتایج را با آن تقاطع می‌گیرند.

## انتشار روی GitHub (خصوصی) + دیپلوی روی Netlify (لینک عمومی)

هدف: **سورس‌کد روی یک مخزن خصوصی GitHub** بماند، ولی نسخه‌ی اجراشده روی Netlify با یک
**لینک عمومی** در دسترس همه باشد تا بدون نیاز به بک‌اند، به‌صورت کامل با برنامه کار کنند
(دمو روی داده و ورود ساختگی in-memory اجرا می‌شود — فایل `netlify.toml` این را تنظیم می‌کند).

### ۱) مخزن خصوصی روی GitHub

پروژه از قبل با git مقداردهی شده و یک کامیت اولیه دارد. کافی است یک مخزن **Private** بسازید و
push کنید:

```bash
# با GitHub CLI (ساده‌ترین راه — مخزن را خصوصی می‌سازد و همان‌جا push می‌کند)
gh repo create razavi-crm --private --source=. --remote=origin --push

# یا به‌صورت دستی: اول روی github.com یک مخزن Private خالی بسازید، سپس:
git remote add origin https://github.com/<USERNAME>/razavi-crm.git
git branch -M main
git push -u origin main
```

> فایل `.env` در `.gitignore` است و push نمی‌شود؛ بنابراین کلیدها/تنظیمات محلی شما لو نمی‌رود.

### ۲) دیپلوی روی Netlify

۱. وارد [netlify.com](https://app.netlify.com) شوید → **Add new site → Import an existing project**.
۲. **GitHub** را انتخاب کرده و به Netlify اجازه‌ی دسترسی به همان مخزن **خصوصی** را بدهید.
۳. تنظیمات بیلد به‌صورت خودکار از `netlify.toml` خوانده می‌شود (نیازی به تغییر دستی نیست):
   - Build command: `npm run build`
   - Publish directory: `dist`
   - متغیرهای محیطی دمو (`VITE_USE_MOCK=true`, `VITE_USE_MOCK_AUTH=true`) از همان فایل اعمال می‌شوند.
۴. **Deploy** را بزنید. پس از اتمام، یک آدرس عمومی مثل `https://razavi-crm.netlify.app` می‌گیرید
   که می‌توانید آن را در اختیار دیگران بگذارید (از Site settings می‌توانید نام دلخواه تنظیم کنید).

> هر `git push` بعدی روی شاخه‌ی `main` به‌صورت خودکار یک دیپلوی جدید روی همان لینک ایجاد می‌کند.

### اتصال به بک‌اند واقعی (بعداً)

برای خروج از حالت دمو، در Netlify (Site settings → Environment variables) مقادیر
`VITE_USE_MOCK` و `VITE_USE_MOCK_AUTH` را روی `false` و `VITE_API_URL` را روی آدرس واقعی API
بگذارید، سپس Redeploy کنید.

## قواعد الزامی

- **بدون string هاردکد در JSX** — همه از `t('key')` با namespace مناسب.
- **RTL-safe** — به‌جای `mr/ml/pl/text-right` از خصوصیات منطقی استفاده شود: `me/ms/ps/text-start`. تغییر زبان به‌صورت خودکار `dir` و `lang` روی `<html>` را عوض می‌کند (`I18nProvider`).

## ساختار

- `src/app/` — providers (Auth, Query, I18n, Theme)، router (Protected/Role)، store (context).
- `src/services/` — کلاینت Axios با interceptor توکن و هندلر 401، سرویس‌های دامنه.
- `src/shared/` — کامپوننت‌های مشترک (layout, ui, DataTable, PageHeader, ConfirmDialog)، hooks، utils.
- `src/features/` — هر ماژول (dashboard, properties, ...) با `index.tsx` به‌صورت lazy لود می‌شود.
- `src/locales/{fa,en}/` — فایل‌های ترجمه به تفکیک namespace.

## وضعیت چک‌لیست فاز صفر

- ✅ تغییر زبان `dir` کل صفحه را toggle می‌کند.
- ✅ Sidebar در هر دو جهت درست نمایش داده می‌شود (logical properties).
- ✅ route های محافظت‌شده + RoleRoute کار می‌کنند.
- ✅ axios توکن را attach و 401 را هندل می‌کند (logout سراسری).
- ✅ هیچ string هاردکدی در JSX نیست (تایپ‌چک کلیدهای i18n فعال است).
