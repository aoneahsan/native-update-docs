---
sidebar_position: 8
title: 将 API 密钥限制于您的应用
description: 限定 native-update API 密钥可用的 Web 源站、Android 包及签名证书、iOS 包标识符，以便安全地随应用发布。
keywords: [native-update api 密钥限制, 限制 api 密钥源站, android 签名证书 sha256 api 密钥, ios 包标识符 api 密钥, capacitor ota api 密钥安全]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# 操作指南：将 API 密钥限制于您的应用

`nu_app_…` API 密钥设计为随应用**一起发布**，无论是 Capacitor 二进制文件还是 Web 构建。您不必仅为隐藏它而自建后端。请在控制台的**应用 → API 密钥 → 限制条件**中，把每把密钥限定为允许使用它的客户端。

**没有**限制条件的密钥可以从任何地方使用；这是默认值，现有密钥也保持此行为。一旦添加任意限制，就只有列出的客户端能使用该密钥，其他请求收到 `403 API_KEY_RESTRICTED`。

## Web：允许的源站

添加 Web 应用实际运行的源站：

- `https://app.example.com`：一个准确匹配的源站。
- `https://*.example.com`：`example.com` 的任意子域名，但不含根域；需要时另加 `https://example.com`。
- `http://localhost:5173`：用于本地开发。
- `http://192.168.1.10:5173`：手机在局域网中访问开发服务器时看到的地址。

后端会将请求的 `Origin` 标头与列表比较。其他网站中的 JavaScript 无法把这个由浏览器控制的标头设成您的源站，因此能限制一般的浏览器重复使用。但非浏览器客户端可以伪造标头，并重放 Web 构建中公开的密钥；源站限制不能证明调用者身份。`/v1/*` 更新 API 允许浏览器跨源调用，但后端仍会按密钥执行检查。

### 协议和端口也是源站的一部分

源站需准确匹配，因此 `https://localhost`、`http://localhost:3843` 与 `https://localhost:3843` 是**三个不同源站**。请添加实际使用的每一个。Capacitor **Android** WebView 的 `Origin` 是 `https://localhost`，但使用插件的 Capacitor 应用通常按下方 Android 列表匹配。Capacitor **iOS** 发送 `capacitor://localhost`，它不是 http(s) 源站，无法列入此处；请使用 iOS 列表。

### 公开地址必须使用 HTTPS

公开主机**只能使用 HTTPS**。不必手动输入协议：输入 `app.example.com` 会保存为 `https://app.example.com`。`http://app.example.com` 会被拒绝，避免将密钥绑定到不安全的公开页面。

普通 HTTP 只接受没有公开网络传输的本地地址：

- `localhost` 及任意 `*.localhost` 子域名；
- 回环、私有和链路本地 IP，包括 `127.0.0.1`、`10.x.x.x`、`172.16–31.x.x`、`192.168.x.x`、`169.254.x.x`、`[::1]`、`fc00::/7` 和 `fe80::/10`。

**公开** IP（如 `203.0.113.5` 或 `[2606:4700::1111]`）与其他公开主机一样，只允许 HTTPS。

### 浏览器扩展 {#browser-extensions}

扩展从自己的来源调用 API。把它加入同一个列表：

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — 一个 Chrome 或 Edge 扩展，用它的 32 位字母 ID 指定。每个商店给扩展的 ID 都不同，所以每个商店添加一条。
- `moz-extension://*` — 所有 Firefox 扩展。Firefox 给每次安装分配随机地址，因此无法把密钥只限制给您的扩展。

不要把 API 地址写进 `host_permissions`。有了这项权限，Chrome 在 `GET` 请求中不会发送 `Origin`，受限的密钥会返回 `403`。API 的 CORS 标头已经允许扩展调用。

## Android：允许的应用

添加应用的**包名**及其**签名证书指纹**。使用 `keytool` 获取：

```bash
# From your keystore:
keytool -list -v -keystore my-release.keystore -alias my-alias
# …or print a specific certificate file:
keytool -list -printcert -file cert.pem
```

复制 **SHA-256** 行，也可同时复制 SHA-1。冒号和空格会自动移除。

:::tip 添加两张证书
通过 Google Play 分发应用时，应同时添加**上传密钥**和 **Play App Signing** 证书（Play Console → 您的应用 → 测试与发布 → 应用完整性）。Google 会用 Play 签名密钥重新签署应用，实际安装使用的是后者。
:::

只添加包名而不添加指纹也会被接受，但限制较弱，控制台会提示：任何声明同一包名的应用都可能匹配。

## iOS：允许的应用

添加应用的**包标识符**，例如 `com.example.app`。团队 ID 留空；插件目前不会发送 `X-Ios-Team-Id`。

## 插件版本要求

Android 和 iOS 限制依赖应用发送的身份标头，这些标头从 **native-update 3.2.0** 起才存在。旧版本构建的应用没有身份信息，添加 Android/iOS 限制后会被**阻止**，直到用 3.2.0 或更新版本重新构建。Web 源站限制适用于任意版本。

插件在自身更新检测中自动附加标头。如果您自行发起更新检测请求，请先读取身份信息：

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

## 限制条件的保护边界

- **Web 源站检查能限制来自其他网站的浏览器调用**，但非浏览器客户端可以自行填写 `Origin`。随应用发布的密钥应视为受用量限制的客户端凭据，而非服务器机密。
- **Android/iOS 身份标头由客户端声明，不是密码学设备证明。**它类似于 Google Maps API 密钥的应用限制，可以防止随意重用和配额滥用，但有能力的攻击者仍可用 `curl` 重放标头。若需要强设备证明，请自行叠加 Play Integrity 或 App Attest。
- 限制密钥不会泄露允许列表；被拒绝的请求只看到通用 `API_KEY_RESTRICTED` 原因，以及自身提供的源站或包名。

## 验证

保存后，控制台的 API 密钥表会显示摘要（如 `2 origins · 1 Android · 1 iOS`），取代琥珀色的**无限制**标记。出现拒绝请求后，还会显示**已阻止请求**计数。发布使用 3.2.0 或更新版本插件的构建，确认真实应用仍可成功检测更新，同时来自未列出源站或应用的 `curl` 请求得到 `403`。
