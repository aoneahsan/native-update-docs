---
sidebar_position: 10
title: CLI — deploy और दूरस्थ कमांड
description: एक्सेस टोकन से रिलीज़ भेजें, ऐप और बिल्ड देखें, चैनल बदलें, rollout नियंत्रित करें, job स्थिति और टोकन अधिकार जाँचें।
keywords: [native-update deploy, ota ci deploy, native-update cli access token, promote build cli, rollout cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` और दूरस्थ कमांड

ये कमांड एक्सेस टोकन से [पब्लिक मैनेजमेंट API](/public-api/overview) पर बात करती हैं। टर्मिनल या CI से रिलीज़ भेजी जा सकती है। स्थानीय `bundle create` और `bundle sign` को टोकन नहीं चाहिए।

## प्रमाणीकरण

डैशबोर्ड के **Access Tokens** में टोकन बनाएँ, फिर अपने shell में दें:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

`--token` के बजाय environment variable लें: कमांड फ़्लैग shell history, process list और CI लॉग में दिख सकता है।

| सेटिंग | Environment | फ़्लैग | डिफ़ॉल्ट |
|---|---|---|---|
| टोकन | `NATIVE_UPDATE_TOKEN` | `-t, --token` | ज़रूरी |
| बैकेंड | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

अपना बैकेंड चलाने पर ही `NATIVE_UPDATE_SERVER` बदलें।

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

फ़ोल्डर दें तो CLI ZIP बना देगा; पहले से बना `.zip` भी दिया जा सकता है।

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| विकल्प | डिफ़ॉल्ट | अर्थ |
|---|---|---|
| `-a, --app <app>` | ज़रूरी | डैशबोर्ड का संख्यात्मक ID या होस्टेड `app_id` UUID, जैसे `550e8400-e29b-41d4-a716-446655440000`। नेटिव bundle ID नहीं। |
| `-v, --version <v>` | `./package.json` संस्करण | सख़्त SemVer; चैनल के मौजूदा संस्करण से नया हो। |
| `-c, --channel <c>` | `production` | `production`, `staging`, `development`। |
| `-n, --notes <text>` | — | रिलीज़ नोट। |
| `-r, --rollout <n>` | 100 | शुरू का rollout प्रतिशत। |
| `--min-native <v>` | —; `--ota-tag` के साथ Android `versionName` | न्यूनतम नेटिव ऐप संस्करण। |
| `--payload-type <type>` | `web_bundle` | `web_bundle` (Capacitor, React Native), `assets` (नेटिव Android/Flutter ऐप की फ़ाइलें), `dart_aot` ([`bundle flutter-patch`](./bundle-flutter-patch.md) से Flutter कोड पैच)। |
| `--runtime-keys <keys>` | साथ की `.runtime-keys` | केवल `dart_aot`: पैच चलाने वाले engine hash की comma-separated सूची। |
| `--signature <file>` | साथ की `.sig` | [`bundle sign`](./bundle-sign.md) का हस्ताक्षर; न हो तो सर्वर ऐप की सहेजी कुंजी से साइन करता है। |
| `-w, --wait` | बंद | रिलीज़ लाइव होने तक रुके। |
| `--ota-tag <prefix>` | — | `<version>-<prefix><N>` में प्रकाशित करे; [OTA टैग](#ota-version-tags) देखें। |
| `--native-version <v>` | Android `versionName` | डिवाइस का बाइनरी संस्करण, OTA टैग के लिए। |
| `--dry-run` | बंद | संस्करण, चैनल और न्यूनतम नेटिव संस्करण दिखाए; अपलोड न करे। |

### OTA संस्करण टैग {#ota-version-tags}

`--ota-tag nu` पर `package.json` संस्करण के साथ क्रमांक जुड़ता है: `1.16.1-nu1`, उसी संस्करण की अगली मरम्मत पर `1.16.1-nu2`, और संस्करण बदलने पर `1.16.2-nu1`। `NativeUpdate.current()` दिखाने वाला ऐप बता सकता है कि अभी OTA बंडल चल रहा है और उसका स्टोर बिल्ड बाद में आना है।

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

टैग अपने मूल संस्करण से **नीचे** क्रम में आता है (`1.16.1-nu3` < `1.16.1`), ताकि स्टोर का `1.16.1` बाद में OTA रिलीज़ की जगह ले सके। टैग का संस्करण डिवाइस के `versionName` से ऊपर होना चाहिए: `1.16.0` पर चल रहे फ़ोन को `1.16.0-nu1` नहीं दिया जाता। `--version` न दें और `package.json` संस्करण ऊपर न हो तो CLI अगले patch पर जाता है, जैसे नेटिव `1.3.0` से `1.3.1-nu1`; स्पष्ट `--version` ऐसा हो तो अस्वीकार होगा। न्यूनतम नेटिव संस्करण उसी `versionName` पर रहता है, ताकि पुराने बाइनरी को नया प्लगइन माँगने वाला JS न मिले। टैग अपलोड के लिए सर्वर marker `2026.11.20.3` या नया चाहिए। स्वयं साइन करने पर `ota-tag` से ही `bundle create --version` और `deploy --version` को समान टैग दें।

### CI में हमेशा `--wait` दें

अपलोड queue में जाता है। `--wait` न हो तो बंडल *स्वीकार* होते ही कमांड सफल बंद हो सकती है, भले प्रोसेसिंग बाद में असफल हो। `--wait` job को सुनता है और विफलता पर exit code `1` देता है।

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

टोकन की पहचान, अधिकार और उससे उपलब्ध ऐप देखने के लिए पहले इसे चलाएँ, खासकर 404 मिलने पर:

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

सिर्फ़ उस टोकन के दायरे वाले ऐप दिखते हैं।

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

`delete` स्थायी है और `--yes` के बिना कमांड मना करती है।

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

अपलोड की job देखें। `--wait` पूरा होने तक रुकेगा और असफलता पर `1` लौटाएगा; पहले चलाए `deploy` में `--wait` छूट गया हो तो उपयोगी है।

## Exit code और त्रुटि

`0` सफलता, `1` API त्रुटि, विफल job या अस्वीकृत इनपुट है। API का `code` और `message` सुधार बताते हैं:

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

`404 APP_NOT_FOUND` अक्सर ऐप के गायब होने के बजाय टोकन के उस ऐप तक सीमित न होने का संकेत है। `token info` जाँचें।
