---
sidebar_position: 8
title: APIキーをアプリに限定して安全に組み込む
description: native-updateのAPIキーをWebのオリジン、Androidのパッケージと署名証明書、iOSのバンドルIDに限定する方法。独自のプロキシサーバーなしでアプリへ組み込めます。
keywords: [native-update APIキー制限, APIキーのオリジン制限, Android署名証明書SHA256 APIキー, iOSバンドルID APIキー, アプリにAPIキーを組み込む, Capacitor OTA APIキーセキュリティ]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# 手順：APIキーをアプリに限定する

`nu_app_…`形式のAPIキーは、Capacitorのアプリ本体やWebビルドに**組み込むことを想定**しています。キーを隠すためだけに独自のバックエンドを用意する必要はありません。代わりに、ダッシュボードの**Apps → API Keys → Restrictions**で、各キーを利用できるクライアントを指定します。

**制限なし**のキーはどこからでも使えます。これが既定値で、既存のキーもそのままです。制限を一つでも追加すると、一覧にあるクライアントだけが使え、ほかには`403 API_KEY_RESTRICTED`が返ります。

## Web：許可するオリジン

Webアプリが動く正確なオリジンを追加します。

- `https://app.example.com` — 一つのオリジン。
- `https://*.example.com` — `example.com`のすべてのサブドメイン。頂点ドメインは含まないため、必要なら`https://example.com`も追加します。
- `http://localhost:5173` — ローカル開発用。
- `http://192.168.1.10:5173` — LAN上のスマートフォンから見た開発サーバー。

判定にはブラウザーの`Origin`ヘッダーを使います。ページ上のJavaScriptからは偽装できないため、Webオリジン制限は他サイトによるキーの再利用を防げます。`/v1/*`の更新APIがブラウザーから直接呼べるよう、CORSは意図的に広く許可されています。実際の防御はCORSではなく、キーごとのこの判定です。

### スキームとポートもオリジンに含まれる

完全一致で判定するため、`https://localhost`、`http://localhost:3843`、`https://localhost:3843`は**三つの異なるオリジン**です。実際に使うものをそれぞれ追加してください。Capacitorの**Android** WebViewは`https://localhost`を`Origin`として送りますが、通常は下のAndroid向け一覧で照合されます。Capacitorの**iOS**は`capacitor://localhost`を送り、http(s)のオリジンではないため、ここには追加できません。iOS向け一覧を使います。

### ローカルを除きHTTPSが必要

公開ホストには**HTTPSだけ**を使えます。スキームを省いて`app.example.com`と入力すると、`https://app.example.com`として保存されます。`http://app.example.com`は拒否されるため、安全でない公開ページにキーを結び付けることはできません。

平文HTTPが許されるのは、公開ネットワークに出ない次の場所だけです。

- `localhost`と`*.localhost`のサブドメイン。
- ループバック、プライベート、リンクローカルのIPアドレス：`127.0.0.1`、`10.x.x.x`、`172.16–31.x.x`、`192.168.x.x`、`169.254.x.x`、`[::1]`、`fc00::/7`、`fe80::/10`。

**公開**IP（`203.0.113.5`や`[2606:4700::1111]`）は公開ホストと同じ扱いで、HTTPSだけが使えます。

### ブラウザ拡張機能 {#browser-extensions}

拡張機能は自身のオリジンからAPIを呼び出します。同じリストに追加してください。

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — ChromeまたはEdgeの拡張機能を1つ、32文字のIDで指定します。IDはストアごとに異なるため、ストアごとに1件追加してください。
- `moz-extension://*` — すべてのFirefox拡張機能。Firefoxはインストールごとにランダムなアドレスを割り当てるため、キーを自分の拡張機能だけに限定することはできません。

APIのアドレスは`host_permissions`に入れないでください。この権限があると、Chromeは`GET`リクエストで`Origin`を送信せず、制限付きのキーは`403`を返します。APIのCORSヘッダーは拡張機能からの呼び出しをすでに許可しています。

## Android：許可するアプリ

アプリの**パッケージ名**と**署名証明書のフィンガープリント**を追加します。`keytool`で調べられます。

```bash
# From your keystore:
keytool -list -v -keystore my-release.keystore -alias my-alias
# …or print a specific certificate file:
keytool -list -printcert -file cert.pem
```

**SHA-256**の行をコピーします。必要ならSHA-1も追加できます。コロンや空白は自動で取り除かれます。

:::tip 二つの証明書を追加する
Google Playから配信するアプリでは、**アップロード鍵**と**Play App Signingの証明書**の両方を追加します。後者はPlay Consoleのアプリ → Test and release → App integrityにあります。GoogleがPlay署名鍵でアプリを再署名するため、利用者の端末に入る実際のアプリはこちらの証明書を示します。
:::

パッケージ名だけの登録（フィンガープリントなし）も受け付けられますが、弱い制限としてダッシュボードに表示されます。同じパッケージ名を名乗るアプリが一致するためです。

## iOS：許可するアプリ

アプリの**バンドルID**（例：`com.example.app`）を追加します。チームIDは空欄にします。現在プラグインは`X-Ios-Team-Id`を送信しません。

## 必要なプラグインのバージョン

AndroidとiOSの制限には、アプリから送る識別ヘッダーが必要です。これらは**native-update 3.2.0以降**にあります。古い版のアプリは識別情報を送らないため、Android・iOS向けの制限を追加すると、3.2.0以降で再ビルドするまで**ブロック**されます。Webオリジン制限はどのバージョンでも使えます。

プラグイン自身の更新確認では、必要なヘッダーを自動で付けます。**独自の**更新確認リクエストを送る場合は、先に識別情報を取得してください。

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
// id = { platform, packageName?, certSha256?, certSha1?, bundleId? }
const headers: Record<string, string> = { 'X-API-Key': apiKey };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

## 制限で守れること、守れないこと

- **Webのオリジン判定は強力です。** ブラウザーが強制し、ページのJavaScriptから偽装できません。
- **AndroidとiOSの識別ヘッダーはクライアントの自己申告であり、暗号学的な証明ではありません。** Google MapsのAPIキーのアプリ制限と同じ信頼モデルです。気軽なキーの再利用やクォータの悪用は防げますが、意図的な攻撃者は`curl`でヘッダーを再現できます。厳密なデバイス認証が必要なら、Play IntegrityやApp Attestを別途組み合わせてください。
- キーを制限しても許可一覧は漏れません。拒否された要求には一般的な`API_KEY_RESTRICTED`と、その要求で観測されたオリジンやパッケージだけが返ります。

## 確認方法

設定後、ダッシュボードのAPI Keys一覧には、琥珀色の**Unrestricted**表示の代わりに`2 origins · 1 Android · 1 iOS`のような要約が出ます。要求が拒否されると**Blocked requests**の件数も表示されます。3.2.0以降のビルドを配信し、実際のアプリからの更新確認が成功する一方、一覧にないオリジンやアプリからの`curl`には`403`が返ることを確認してください。
