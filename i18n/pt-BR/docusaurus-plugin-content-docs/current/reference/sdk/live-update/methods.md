---
sidebar_position: 2
title: Live Update — métodos
description: Referência dos 20 métodos da API Live Update do native-update, com assinaturas TypeScript, parâmetros, retornos, erros e exemplos.
keywords: [native-update métodos, live update api, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — métodos

Os métodos públicos de Live Update estão agrupados por finalidade. As assinaturas vêm de `src/definitions.ts` no repositório do plugin e acompanham o pacote `native-update` publicado no npm.

Todos retornam `Promise<T>`. Antes de interpretar um código de erro, examine a rejeição: erros da ponte nativa e da Web podem ter estruturas diferentes. Veja [Segurança — códigos de erro](../security/error-codes.md). Os exemplos pressupõem:

```typescript
import { NativeUpdate } from 'native-update';
```

---

## Sincronização e verificação

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

Verifica se há um bundle novo no canal configurado. No Android e no iOS, `sync()` retorna o resultado sem baixar nem aplicar o bundle. Na Web, verifica se há uma atualização de service worker aguardando. Para um fluxo OTA consistente entre plataformas, use `checkForUpdate()`, `downloadUpdate()` e depois `applyUpdate()` no momento em que a pessoa espera que o aplicativo recarregue.

| Parâmetro | Tipo | Padrão | Descrição |
|---|---|---|---|
| `options.channel` | `string` | canal configurado | Substitui o canal só nesta sincronização; não persiste. |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | `updateStrategy` configurado | Aceito por compatibilidade; o `sync()` do Android e do iOS não aplica o bundle. |

**Retorna** [`SyncResult`](./types.md#syncresult). Android e iOS retornam `UP_TO_DATE`, `UPDATE_AVAILABLE` ou `ERROR`; `UPDATE_AVAILABLE` não significa que a versão foi instalada.

**Pode lançar** `NETWORK_ERROR`, `SERVER_ERROR` e `TIMEOUT_ERROR`. Falhas de verificação aparecem em `SyncResult` com `status: ERROR`, em vez de lançar erro.

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

---

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

Faz apenas uma consulta: pede ao servidor os metadados do bundle mais recente no canal configurado. **Não baixa** o bundle.

**Retorna** [`LatestVersion`](./types.md#latestversion): `available`, `version`, `url`, `mandatory`, `notes`, `size`, `checksum`, `signature`, `signatureAlgorithm` e, quando houver, metadados de `delta`.

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

---

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

Atalho para `getLatest()` que também retorna a versão **atual** do dispositivo. Assim você pode mostrar “1.0.3 → 1.0.5” sem fazer outra chamada.

**Retorna** [`CheckForUpdateResult`](./types.md#checkforupdateresult).

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## Download

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

Download de baixo nível com controle completo. Informe URL, versão, checksum e, se aplicável, assinatura. O plugin verifica esses dados ao terminar e armazena o bundle no estado `READY`. Use com uma origem externa, como CDN ou protocolo próprio, quando não quiser depender de `getLatest()`.

| Parâmetro | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `options.url` | `string` | sim | URL HTTPS do bundle. |
| `options.version` | `string` | sim | Versão semântica que identifica o bundle. |
| `options.checksum` | `string` | sim | Resumo hexadecimal pelo `checksumAlgorithm` configurado. |
| `options.signature` | `string` | quando `requireSignature: true` | Assinatura Base64 dos bytes assinados do bundle. |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | não | Indicação explícita do algoritmo; nenhum outro valor é aceito. |
| `options.delta` | `DeltaUpdateInfo` | não | Metadados verificados do patch; em caso de falha, usa `options.url`. |
| `options.maxRetries` | `number` | não | Substitui a quantidade padrão de tentativas neste download. |
| `options.timeout` | `number` | não | Substitui o tempo limite padrão em milissegundos. |

**Retorna** o [`BundleInfo`](./types.md#bundleinfo) do bundle baixado.

**Pode lançar** `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `STORAGE_ERROR`, `SIZE_LIMIT_EXCEEDED` e `INSECURE_URL`.

---

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

Download de alto nível. Sem argumentos, consulta e baixa a versão mais recente do canal configurado. Com argumentos, baixa a versão, URL ou checksum informado.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `options.version` | `string` | Versão específica; por padrão, a mais recente. |
| `options.url` | `string` | Substitui a URL, caso incomum. |
| `options.checksum` | `string` | Obrigatório se `url` for substituída. |
| `options.signature` | `string` | Obrigatória se `requireSignature: true`. |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | Callback de progresso desta chamada, equivalente a `addListener('downloadProgress', …)`, mas restrito à chamada. |

**Retorna** [`BundleInfo`](./types.md#bundleinfo).

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

---

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

Cancela um download ativo pelo `bundleId`, disponível em `BundleInfo.bundleId` durante o download. O estado passa a `FAILED` e os bytes parciais são removidos.

---

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

Cancela todos os downloads ativos. Útil ao retomar o aplicativo se você não quiser continuar downloads em redes tarifadas.

---

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

Retorna `true` se esse bundle está sendo baixado. É uma consulta local, sem acesso à rede.

---

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

Retorna o número de downloads ativos. Pode ser usado para não iniciar outro download antes do atual terminar.

---

## Aplicação e reversão

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

Define um bundle baixado e verificado como o bundle do aplicativo.

- `applyOn: 'now'`, o padrão, troca imediatamente a WebView; o que a pessoa estava fazendo recarrega.
- `applyOn: 'next-start'`, disponível desde 4.4.5, prepara o bundle sem alterar o aplicativo em execução. O bundle carrega na próxima inicialização a frio; `notifyAppReady()` confirma essa inicialização. Duas inicializações sem confirmação provocam reversão.

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

O fluxo foi comprovado no Android. No iOS, `next-start` não altera o aplicativo em execução, mas a restauração do bundle na inicialização a frio ainda está em verificação em dispositivo.

---

### `reload()`

```typescript
reload(): Promise<void>
```

Recarrega a WebView. Com `set()`, ou depois de `applyUpdate()`, troca para o novo bundle em execução.

---

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

Chamada que efetivamente aplica a atualização. Sem argumento, aplica o bundle `READY` baixado mais recentemente. Com `bundleId`, aplica aquele bundle específico. Internamente chama `set()` e depois `reload()`, conforme a estratégia ativa.

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

---

### `reset()`

```typescript
reset(): Promise<void>
```

Volta ao bundle incluído no binário da App Store ou Play Store. É uma saída de emergência para um bundle defeituoso; em produção, normalmente a reversão ocorre automaticamente quando `notifyAppReady()` não confirma o novo bundle.

---

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**O método mais importante a lembrar.** Chame após a primeira renderização útil do aplicativo, com rota resolvida e tela de abertura dispensada. Informa que o aplicativo iniciou corretamente com aquele bundle. Duas inicializações a frio sem confirmação podem reverter ao bundle verificado anterior.

A chamada é idempotente e pode ser feita a cada abertura.

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## Inspeção

### `current()`

```typescript
current(): Promise<BundleInfo>
```

Retorna o [`BundleInfo`](./types.md#bundleinfo) do bundle ativo. O bundle original, incluído no binário, tem `bundleId: 'default'` e `version` correspondente à versão Web incluída no aplicativo.

---

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

Retorna todos os bundles armazenados no dispositivo: ativos, prontos, em download e com falha. Útil para limpeza ou uma tela de diagnóstico das versões baixadas.

---

## Configuração

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

Troca de modo persistente o canal usado por `sync()` e `getLatest()`. Valores comuns são `production`, `staging` e `beta`. O próximo `sync()` consulta o novo canal.

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

---

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

Método obsoleto sem efeito, mantido por compatibilidade do código. A origem das atualizações fica bloqueada após a inicialização para impedir que uma WebView comprometida redirecione downloads. Chame `reset()` e depois `initialize()` com o novo `serverUrl` HTTPS.

---

## Manutenção

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

Repete a verificação de um bundle armazenado. Útil para detectar alterações em disco entre download e aplicação, especialmente em dispositivos com jailbreak ou root, onde a proteção do espaço do aplicativo é menor.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `options.bundlePath` | `string` | Caminho do bundle que será validado. |
| `options.checksum` | `string` | Checksum esperado. |
| `options.signature` | `string` | Assinatura opcional. |
| `options.maxSize` | `number` | Limite opcional de tamanho. |

**Retorna** [`ValidationResult`](./types.md#validationresult) com resultados individuais: `checksumValid`, `signatureValid`, `sizeValid` e `versionValid`.

---

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

Exclui um ou mais bundles armazenados para recuperar espaço em disco.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `options.bundleId` | `string` | Exclui um bundle específico. |
| `options.keepVersions` | `number` | Mantém os N bundles mais recentes e exclui os demais. |
| `options.olderThan` | `number` | Exclui bundles anteriores a esta data Unix em milissegundos. |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## Códigos de erro comuns

Estes códigos pertencem a `UpdateErrorCode` e são os mais prováveis ao chamar métodos de Live Update. A lista completa está na página [Enumerações](./enums.md#updateerrorcode).

| Código | Quando aparece | O que fazer |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` inacessível, sem internet ou portal cativo | Tente novamente com espera progressiva; se falhar, continue sem atualização. |
| `SERVER_ERROR` | Resposta 5xx do servidor | Tente novamente e alerte se a falha persistir. |
| `TIMEOUT_ERROR` | Tempo limite do download excedido | Verifique servidor e rede; aumente `DownloadOptions.timeout` se o bundle grande for legítimo. |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | Checksum divergente | Assine e envie novamente pela CLI; informe seu monitoramento. |
| `SIGNATURE_ERROR` | Chave pública não valida a assinatura | Confira se a chave pública da [configuração](./config.md) corresponde à chave privada usada por `bundle sign`. |
| `INSECURE_URL` | URL HTTP para bundle ou patch | Use HTTPS; o iOS também bloquearia HTTP. |
| `SIZE_LIMIT_EXCEEDED` | Bundle supera `maxBundleSize` ou limite da plataforma | Reduza o bundle; v5 usa automaticamente um delta verificado menor quando disponível. |
| `STORAGE_ERROR` | Falha de gravação em disco, por falta de espaço ou permissão | Use `delete()` para liberar espaço e mostre o problema de armazenamento à pessoa. |

---

<div className="nu-author-card">
Referência de métodos da equipe Native Update. Assinaturas conferidas com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-10</strong>.
</div>
