---
sidebar_position: 8
title: Restrinja uma chave de API ao seu app
description: Restrinja uma chave native-update a origens web, apps Android com pacote e certificado de assinatura, e IDs de bundle iOS. Inclui o fluxo no painel, impressões digitais via keytool, versões compatíveis e limites da proteção.
keywords: [restrições de chave de api native-update, restringir chave por origem, sha256 certificado android chave api, id bundle ios chave api, incluir chave no app, segurança de chave api ota capacitor]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Como restringir uma chave de API ao seu app

A chave de API `nu_app_…` foi feita para ser incluída **no app**, seja em um binário Capacitor ou em uma build web. Você **não** precisa montar um backend próprio só para escondê-la. Em vez disso, restrinja cada chave aos clientes autorizados no painel, em **Apps → API Keys → Restrictions**.

Uma chave **sem** restrições funciona em qualquer lugar (esse é o padrão e continua valendo para chaves existentes). Depois de adicionar uma restrição, somente os clientes listados podem usá-la; os demais recebem `403 API_KEY_RESTRICTED`.

## Web: origens permitidas

Adicione as origens exatas em que seu app web funciona:

- `https://app.example.com`: uma origem exata.
- `https://*.example.com`: qualquer subdomínio de `example.com`, mas não o domínio raiz; adicione `https://example.com` separadamente se necessário.
- `http://localhost:5173`: desenvolvimento local.
- `http://192.168.1.10:5173`: servidor de desenvolvimento visto por um telefone na rede local.

O backend compara o cabeçalho `Origin` da requisição com essa lista. JavaScript em outro site não pode definir esse cabeçalho controlado pelo navegador como se viesse da sua origem. Isso limita a reutilização comum em navegadores. Um cliente fora do navegador pode falsificar o cabeçalho e reutilizar uma chave exposta em uma build web; a restrição não comprova a identidade do solicitante. A API de atualização `/v1/*` aceita chamadas diretas do navegador com CORS permissivo, e o backend aplica a restrição por chave.

### Protocolo e porta fazem parte da origem

A origem deve corresponder exatamente. `https://localhost`, `http://localhost:3843` e `https://localhost:3843` são **três origens diferentes**. Adicione as que realmente usa. (`https://localhost` é o `Origin` enviado por uma WebView Capacitor **Android**, embora um app Capacitor que usa o plugin normalmente seja comparado à lista Android abaixo. O **iOS** envia `capacitor://localhost`, que não é uma origem http(s) e não pode entrar aqui; use a lista iOS.)

### HTTPS é obrigatório, exceto localmente

Servidores públicos exigem **HTTPS**. Não é preciso digitar o protocolo: `app.example.com` é armazenado como `https://app.example.com`. `http://app.example.com` é recusado, impedindo que uma chave seja vinculada a uma página pública sem segurança.

HTTP simples é aceito somente onde não há rede pública a proteger:

- `localhost` e subdomínios `*.localhost`;
- IPs de loopback, privados e link-local: `127.0.0.1`, `10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`, `169.254.x.x`, `[::1]`, `fc00::/7`, `fe80::/10`.

Um IP **público** (`203.0.113.5`, `[2606:4700::1111]`) é tratado como domínio público e exige HTTPS.

### Extensões de navegador {#browser-extensions}

Uma extensão chama a API a partir da própria origem. Adicione-a à mesma lista:

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — uma extensão do Chrome ou do Edge, pelo id de 32 letras. Cada loja dá um id próprio à sua extensão, então adicione uma entrada por loja.
- `moz-extension://*` — todas as extensões do Firefox. O Firefox dá um endereço aleatório a cada instalação, então a chave não pode ser limitada só à sua.

Deixe o endereço da API fora de `host_permissions`. Com essa permissão, o Chrome não envia `Origin` em requisições `GET`, e uma chave restrita responde `403`. Os cabeçalhos CORS da API já permitem chamadas de extensões.

## Android: apps permitidos

Adicione o **nome do pacote** do app e as **impressões digitais do certificado de assinatura**. Obtenha-as com `keytool`:

```bash
# From your keystore:
keytool -list -v -keystore my-release.keystore -alias my-alias
# …or print a specific certificate file:
keytool -list -printcert -file cert.pem
```

Copie as linhas de **SHA-256** (e, opcionalmente, SHA-1). Dois-pontos e espaços são removidos automaticamente.

:::tip Adicione os DOIS certificados
Se o app é distribuído pelo Google Play, adicione **dois** certificados: a **chave de upload** e o certificado **Play App Signing** (Play Console → seu app → Test and release → App integrity). O Google assina novamente o app com a chave do Play; esse é o certificado apresentado pelas instalações reais.
:::

Uma entrada só com o pacote, sem impressões digitais, é aceita, mas é mais fraca. O painel avisa disso, pois qualquer app que declare esse nome de pacote corresponderia à restrição.

## iOS: apps permitidos

Adicione o **identificador do bundle** do app (por exemplo, `com.example.app`). Deixe o ID da equipe vazio: o plugin ainda não envia `X-Ios-Team-Id`.

## Versão mínima do plugin

As restrições de Android e iOS dependem de cabeçalhos de identidade enviados pelo app, disponíveis apenas em **native-update ≥ 3.2.0**. Um app compilado com uma versão anterior não envia a identidade e será **bloqueado** por uma restrição Android/iOS até ser recompilado com 3.2.0 ou mais recente. Restrições de origem web funcionam em qualquer versão.

O plugin acrescenta os cabeçalhos automaticamente às próprias verificações. Se você fizer uma requisição de verificação **própria**, consulte a identidade antes:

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

## O que as restrições protegem e o que não protegem

- **A verificação de origem web limita chamadas de navegadores em outros sites**, mas um cliente fora do navegador pode enviar qualquer cabeçalho `Origin`. Trate uma chave incluída no app como credencial de cliente com limites de uso, não como segredo do servidor.
- **Cabeçalhos de identidade Android/iOS são informados pelo cliente, não uma comprovação criptográfica**, como nas restrições de chave de API do Google Maps. Eles impedem reutilização casual e abuso de cota, mas um invasor determinado pode reproduzi-los com `curl`. Se precisar de comprovação forte do dispositivo, adicione Play Integrity ou App Attest por conta própria.
- Restringir uma chave nunca revela a lista permitida: uma requisição bloqueada vê apenas o motivo genérico `API_KEY_RESTRICTED` e sua própria origem ou pacote observado.

## Verificação

Após salvar, a tabela API Keys do painel mostra um resumo (`2 origins · 1 Android · 1 iOS`) em vez do selo âmbar **Unrestricted**. Um contador **Blocked requests** aparece após a primeira rejeição. Publique uma build (≥ 3.2.0) e confira que as verificações funcionam no app real, enquanto um `curl` de origem ou app não listado recebe `403`.
