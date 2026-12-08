---
sidebar_position: 10
title: CLI — النشر والأوامر البعيدة
description: انشر حزمة من CI أو الطرفية برمز وصول، وأدرج التطبيقات والبناءات وعدّل القنوات ونسب الإطلاق وحالة المهام.
keywords: [native-update deploy, ota ci deploy, native-update cli access token, promote build cli, rollout cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` والأوامر البعيدة

تتصل هذه الأوامر [بواجهة الإدارة العامة](/public-api/overview) باستخدام رمز وصول، لتتمكن من نشر إصدار عبر CI أو الطرفية.

تختلف عن `bundle create` و`bundle sign`، اللذين يعملان على ملفات محلية دون رمز وصول.

## المصادقة

أنشئ رمزًا من لوحة التحكم ← **Access Tokens**، ثم:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

فضّل متغير البيئة على `--token`: يظهر الخيار في سجل الصدفة وقائمة العمليات، وقد تلتقطه سجلات CI.

| الإعداد | متغير البيئة | الخيار | الافتراضي |
|---|---|---|---|
| الرمز | `NATIVE_UPDATE_TOKEN` | `-t, --token` | مطلوب |
| الخادم | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

اضبط `NATIVE_UPDATE_SERVER` فقط إذا كنت تشغّل خادمك الخاص.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

مرّر **مجلدًا** ليضغطه الأمر، أو ملف `.zip` جاهزًا.

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| الخيار | الافتراضي | ملاحظات |
|---|---|
| `-a, --app <app>` | مطلوب | المعرّف الرقمي أو UUID `app_id` المستضاف من لوحة التحكم، مثل `550e8400-e29b-41d4-a716-446655440000` |
| `-v, --version <v>` | إصدار `./package.json` | SemVer صارم؛ يجب أن يكون أحدث من رأس القناة |
| `-c, --channel <c>` | `production` | `production` أو`staging` أو`development` |
| `-n, --notes <text>` | — | ملاحظات الإصدار |
| `-r, --rollout <n>` | 100 | نسبة الإطلاق الأولية |
| `--min-native <v>` | —؛ ومع `--ota-tag` تصبح `versionName` في `android/app/build.gradle` | الحد الأدنى لإصدار التطبيق الأصلي |
| `--payload-type <type>` | `web_bundle` | `web_bundle` لتطبيقات Capacitor وReact Native؛ `assets` للملفات التي يقرأها Android أو Flutter؛ `dart_aot` لترقيع Flutter من [`bundle flutter-patch`](./bundle-flutter-patch.md) |
| `--runtime-keys <keys>` | ملف `.runtime-keys` مجاور | لـ`dart_aot` فقط: بصمات محرك مفصولة بفواصل يدعمها الترقيع |
| `--signature <file>` | ملف `.sig` مجاور | توقيع منفصل من [`bundle sign`](./bundle-sign.md)؛ بدونه يوقع الخادم بمفتاح التطبيق المحفوظ |
| `-w, --wait` | معطل | ينتظر حتى يصبح الإصدار منشورًا |
| `--ota-tag <prefix>` | — | ينشر بالإصدار `<version>-<prefix><N>`؛ راجع [وسوم إصدار OTA](#ota-version-tags) |
| `--native-version <v>` | `versionName` في `android/app/build.gradle` | إصدار النسخة الأصلية على الأجهزة، لاستخدامه مع `--ota-tag` |
| `--dry-run` | معطل | يطبع الإصدار والقناة والحد الأدنى لإصدار التطبيق دون رفع |

### وسوم إصدار OTA {#ota-version-tags}

ينشر `--ota-tag nu` إصدار `package.json` مع عداد: `1.16.1-nu1` ثم `1.16.1-nu2` للإصلاح التالي على الإصدار نفسه، و`1.16.2-nu1` عند الانتقال إلى إصدار جديد. يمكن للتطبيق الذي يعرض `NativeUpdate.current()` إظهار أن البناء الحالي وصل عبر الهواء وأن إصدار المتجر لم يصل بعد.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

يُرتّب الوسم **دون** إصداره الأساسي (`1.16.1-nu3` < `1.16.1`)، لذا يتجاوز إصدار المتجر `1.16.1` جميع إصدارات OTA التابعة له. ولهذا يجب أن يكون الإصدار أعلى من `versionName` الجاري على الأجهزة: لا يُعرض `1.16.0-nu1` على هاتف يشغّل `1.16.0`. إذا لم تحدد `--version` وكان إصدار `package.json` غير أعلى، ينتقل الأمر إلى الترقيع التالي من `versionName` (مثل `1.3.0` أصلي ← `1.3.1-nu1`، وهو إصدار المتجر التالي). أما `--version` الصريح غير الصالح فيُرفض. يصبح الحد الأدنى للإصدار الأصلي `versionName` افتراضيًا، فلا تصل الحزمة إلى نسخة أقدم تفتقد إضافة تستخدمها شيفرتها. يتطلب رفع الوسوم علامة خادم `2026.11.20.3` أو أحدث. استخدم `ota-tag` عند توقيع الحزم بنفسك لكي يتطابق إصدار `bundle create --version` مع `deploy --version`.

### استخدم `--wait` دائمًا في CI

تدخل الملفات المرفوعة قائمة معالجة. من دون `--wait` يخرج الأمر بمجرد **قبول** الحزمة، وقد يبدو إصدار فاشل ناجحًا. مع `--wait` يستمع إلى إشارات المهمة ويخرج بالرمز **1** إذا فشلت المعالجة.

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

اعرف هوية الرمز والتطبيقات التي يمكنه إدارتها. شغّله أولًا إذا ظهر 404.

```bash
npx native-update token info
```

```
E2E CLI token
  Server:      https://nativeupdatebe.aoneahsan.com
  Permissions: manage
  Expires:     never

Apps this token can manage:
  ID  APP ID            NAME
  12  550e8400-e29b-41d4-a716-446655440000   Example
```

## `apps list`

```bash
npx native-update apps list
```

يعرض التطبيقات الداخلة في نطاق صلاحية الرمز فقط.

## `builds`

```bash
# List (filterable)
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promote between channels (zero-copy)
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Ramp a rollout
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Stop a bad release, or bring it back
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Delete — needs a token with builds.delete, and --yes
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

يرفض `delete` التنفيذ من دون `--yes` لأن حذف البناء نهائي.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

يعرض مهمة رفع. ينتظر `--wait` حتى تنتهي ويخرج بالرمز 1 عند الفشل؛ ويفيد عند تشغيل `deploy` دون `--wait`.

## رموز الخروج

| الرمز | المعنى |
|---|---|
| 0 | نجاح |
| 1 | خطأ من API، أو فشل المهمة، أو رفض الإدخال |

تُطبع قيمتا `code` و`message` من API لتوجيه التصحيح:

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

يعني `404 APP_NOT_FOUND` غالبًا أن الرمز غير مخوّل للتطبيق، لا أن التطبيق مفقود؛ افحص `token info`.
