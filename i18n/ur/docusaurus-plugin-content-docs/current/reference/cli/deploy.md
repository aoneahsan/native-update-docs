---
sidebar_position: 10
title: "CLI — deploy اور remote کمانڈز"
description: "Access token سے CI یا terminal پر بنڈل شائع کریں؛ deploy، apps، builds، jobs اور token کی کمانڈز۔"
keywords: [native-update deploy, ota ci deploy, native-update cli access token, promote build cli, rollout cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` اور remote کمانڈز

یہ کمانڈز access token کے ساتھ [Public Management API](/public-api/overview) استعمال کرتی ہیں، تاکہ CI یا terminal سے ریلیز شائع کی جا سکے۔ `bundle create` اور `bundle sign` کے برعکس یہ سرور سے رابطہ کرتی ہیں؛ وہ صرف مقامی فائلوں پر چلتی ہیں۔

## شناخت فراہم کریں

Dashboard → **Access Tokens** میں token بنا کر:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

`--token` کے بجائے environment variable بہتر ہے؛ flag shell history اور process list میں آ سکتا ہے، جسے CI logs بھی اٹھا سکتے ہیں۔

| ترتیب | Env | Flag | پہلے سے قدر |
|---|---|---|---|
| Token | `NATIVE_UPDATE_TOKEN` | `-t, --token` | —، ضروری |
| بیک اینڈ | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

`NATIVE_UPDATE_SERVER` صرف اپنا سرور چلانے پر دیں۔

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

**ڈائریکٹری** دیں تو کمانڈ ZIP بناتی ہے؛ پہلے سے بنا `.zip` بھی دے سکتے ہیں۔

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| Option | پہلے سے قدر | وضاحت |
|---|---|---|
| `-a, --app <app>` | ضروری | عددی ID یا `app_id`، مثلاً `550e8400-e29b-41d4-a716-446655440000` |
| `-v, --version <v>` | `./package.json` کا version | درست SemVer؛ چینل کے موجودہ version سے نیا ہونا چاہیے |
| `-c, --channel <c>` | `production` | `production` · `staging` · `development` |
| `-n, --notes <text>` | — | ریلیز نوٹس |
| `-r, --rollout <n>` | 100 | آغاز میں rollout کا فیصد |
| `--min-native <v>` | —؛ `--ota-tag` کے ساتھ Android `versionName` | کم از کم native ایپ version |
| `--payload-type <type>` | `web_bundle` | `web_bundle` (Capacitor، React Native)، `assets` (native Android/Flutter کی پڑھی فائلیں)، `dart_aot` (Flutter code patch؛ [`bundle flutter-patch`](./bundle-flutter-patch.md)) |
| `--runtime-keys <keys>` | ساتھ والی `.runtime-keys` | صرف `dart_aot`: چلنے والے engine hashes، commas سے جدا |
| `--signature <file>` | ساتھ والی `.sig` | [`bundle sign`](./bundle-sign.md) کے الگ دستخط؛ نہ ہوں تو سرور ایپ کی محفوظ key سے دستخط کرتا ہے |
| `-w, --wait` | بند | ریلیز live ہونے تک رکے |
| `--ota-tag <prefix>` | — | `<version>-<prefix><N>` کے نام سے شائع کرے؛ [OTA tags](#ota-version-tags) دیکھیں |
| `--native-version <v>` | Android `versionName` | `--ota-tag` کے لیے ڈیوائسز کا binary version |
| `--dry-run` | بند | version، channel اور minimum native version دکھائے؛ اپ لوڈ نہ کرے |

### OTA version tags {#ota-version-tags}

`--ota-tag nu`، `package.json` version کے ساتھ شمار بڑھاتا ہے: پہلے `1.16.1-nu1`، پھر اسی version کی اگلی درستگی `1.16.1-nu2`، اور version بدلنے پر `1.16.2-nu1`۔ `NativeUpdate.current()` دکھانے والی ایپ سے پتا چلتا ہے کہ چلتا بنڈل OTA سے آیا ہے اور متعلقہ اسٹور ریلیز ابھی باقی ہے۔

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

Tag اپنے اصل version سے **نیچے** مرتب ہوتا ہے (`1.16.1-nu3` < `1.16.1`)، لہٰذا `1.16.1` اسٹور ریلیز اس کی تمام OTA builds کی جگہ لیتی ہے۔ اسی لیے version، ڈیوائس کے `versionName` سے اوپر ہونا چاہیے؛ `1.16.0` والی ڈیوائس کو `1.16.0-nu1` نہیں ملتا۔ `--version` نہ دیں اور `package.json` version کافی نیا نہ ہو تو CLI اگلا patch لیتا ہے؛ مثلاً native `1.3.0` سے `1.3.1-nu1`۔ واضح `--version` غلط ہو تو مسترد ہوتا ہے۔ minimum native version پہلے سے اسی `versionName` کے برابر ہے، تاکہ مطلوبہ plugin کے بغیر پرانی binary کو بنڈل نہ ملے۔ Tag upload کے لیے server marker `2026.11.20.3` یا نیا چاہیے۔ خود دستخط کریں تو `ota-tag` سے ایک ہی tag کو `bundle create --version` اور `deploy --version` دونوں میں دیں۔

### CI میں ہمیشہ `--wait` رکھیں

Uploads قطار میں جاتے ہیں۔ `--wait` نہ ہو تو بنڈل **قبول** ہوتے ہی کمانڈ کامیاب بند ہو جاتی ہے، چاہے processing بعد میں ناکام ہو۔ `--wait` job کے سگنل سنتا اور ناکامی پر exit code **1** دیتا ہے۔

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

اپنی شناخت اور قابل انتظام ایپس دیکھیں۔ 404 پر پہلے یہی چلائیں:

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

صرف token کے دائرے میں آنے والی ایپس دکھاتا ہے۔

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

`delete` کو `--yes` چاہیے، کیونکہ build کا حذف مستقل ہے۔

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

اپ لوڈ job دیکھتا ہے۔ `--wait` اختتام تک رکتا اور ناکامی پر exit code 1 دیتا ہے؛ `--wait` کے بغیر چلائے گئے `deploy` کے بعد مفید ہے۔

## Exit codes

| Code | مطلب |
|---|---|
| 0 | کامیابی |
| 1 | API خرابی، job ناکام، یا input مسترد |

خرابی میں API کے `code` اور `message` آتے ہیں، جو حل بتاتے ہیں:

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

`404 APP_NOT_FOUND` اکثر ایپ کے غائب ہونے کے بجائے token کے دائرے سے باہر ہونے کا اشارہ ہے؛ `token info` چیک کریں۔
