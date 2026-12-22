---
sidebar_position: 1
title: Live Update — Visão geral
description: A API Live Update entrega pacotes JavaScript pelo ar a apps Capacitor instalados. Leia esta visão geral antes das referências de métodos, tipos, enums, eventos e configuração.
keywords: [native-update live update, api ota capacitor, visão geral live update, native-update sync, pacote native-update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — Visão geral

**A API Live Update do `native-update` entrega pacotes JavaScript pelo ar a apps Capacitor instalados, substituindo os recursos web incluídos durante a execução, sem recompilar nem reenviar o app à loja.** Ela é uma das quatro áreas do plugin (junto com App Update, App Review e Background Updates) e a maior delas: 20 métodos, 11 tipos, 5 enums, 2 eventos e um objeto de configuração.

Use esta página para entender o funcionamento. Consulte as páginas relacionadas para a referência completa:

- [Métodos](./methods.md) — todos os métodos públicos, com assinatura TypeScript, parâmetros, retorno, erros e exemplos
- [Tipos](./types.md) — `BundleInfo`, `SyncOptions`, `SyncResult`, `DownloadOptions` e outros
- [Enums](./enums.md) — `UpdateStrategy`, `UpdateMode`, `BundleStatus`, `SyncStatus`, `ChecksumAlgorithm`
- [Eventos](./events.md) — `downloadProgress`, `updateStateChanged`
- [Configuração](./config.md) — os campos de `LiveUpdateConfig`

## Quando usar Live Update

| Você quer… | Live Update serve? | Observações |
|---|---|---|
| Publicar uma correção de JS, CSS ou recursos sem enviar o app à App Store ou Play Store | ✅ Sim | É o caso principal. |
| Aplicar uma correção urgente após concluir o download | ✅ Sim | Chame `applyUpdate()` quando a pessoa esperar o recarregamento do app. |
| Testar recursos A/B por canal | ✅ Sim | Use canais (`production`, `staging`, `beta` etc.) e `setChannel()`. |
| Distribuir gradualmente a uma porcentagem de usuários | ✅ Sim | Integre a resposta de distribuição do backend ao fluxo de sincronização. |
| Pedir ao usuário que atualize o binário pela loja | ❌ Não | Isso é função da API App Update. |
| Substituir código nativo (Kotlin ou Swift) | ❌ Não | Mudanças no código nativo ainda exigem publicação na loja. |
| Atualizar o app silenciosamente sem conexão | ❌ Não | O download da atualização exige HTTP. |

## Modelo de funcionamento

```mermaid
stateDiagram-v2
    [*] --> Active: bundle que veio com o aplicativo
    Active --> Downloading: downloadUpdate() após a verificação
    Downloading --> Ready: checksum e assinatura conferidos
    Downloading --> Failed: erro de verificação ou de rede
    Ready --> Active: applyUpdate() ou a próxima inicialização
    Active --> Active: notifyAppReady() confirma o novo bundle
    Active --> [*]: reset() volta ao bundle original
```

Cada pacote no dispositivo está em um de cinco estados (definições na página de [Enums](./enums.md#bundlestatus)). Os métodos consultam o estado atual, avançam o processo ou revertem uma atualização.

## O ciclo em linguagem simples

1. **O app abre** com o pacote incluído no binário (ou com o pacote OTA ativado mais recentemente).
2. **Seu código chama `checkForUpdate()`**, normalmente na abertura ou retomada. O plugin consulta o servidor em busca da versão mais recente do canal do dispositivo. No Android e no iOS, `sync()` também verifica, mas não instala.
3. Se houver atualização, **seu código chama `downloadUpdate()`**. O plugin baixa um patch incremental quando possível (caso contrário, o ZIP completo), verifica SHA-256 e a assinatura RSA-SHA256 e armazena o pacote com estado `READY`.
4. **Seu código chama `applyUpdate()`** quando a pessoa esperar o recarregamento. Para aplicar depois, use `set({ ...bundle, applyOn: 'next-start' })` após o download.
5. Quando o novo pacote renderizar corretamente, **seu código chama `notifyAppReady()`**. Se duas inicializações a frio terminarem sem essa chamada, o plugin reverte ao pacote anterior.
6. **A reversão** (`reset()`) devolve o dispositivo ao pacote incluído no binário publicado na App Store ou Play Store.

## Grupos de métodos

Os 20 métodos se organizam em seis grupos:

| Grupo | Métodos | Função |
|---|---|---|
| **Sincronizar e verificar** | `sync`, `getLatest`, `checkForUpdate` | Consultam o servidor e decidem se uma ação é necessária. |
| **Baixar** | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | Buscam os bytes do pacote; consultam ou cancelam transferências em andamento. |
| **Aplicar e reverter** | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | Ativam um pacote baixado, confirmam sua execução saudável ou revertem. |
| **Inspecionar** | `current`, `list` | Mostram o que está no dispositivo. |
| **Configurar** | `setChannel`, `setUpdateUrl` | Mudam o canal; `setUpdateUrl` é uma operação obsoleta sem efeito porque a configuração do servidor é fixa. |
| **Manutenção** | `delete`, `validateUpdate` | Removem pacotes antigos e verificam novamente um pacote armazenado. |

## O que todo fluxo de Live Update precisa

Três pontos são indispensáveis em produção:

1. **Um pacote assinado.** Defina `requireSignature: true` na [configuração](./config.md) e configure `publicKey`. Pacotes sem assinatura só são adequados ao desenvolvimento.
2. **`notifyAppReady()` após a primeira renderização significativa.** Sem essa confirmação, o novo pacote pode ser considerado uma inicialização malsucedida e revertido após falhas repetidas.
3. **HTTPS em `serverUrl`.** HTTP simples é rejeitado na inicialização. O App Transport Security do iOS também bloquearia a solicitação; o plugin informa o mesmo erro em todas as plataformas para manter a consistência.

## Custo de uso

O SDK não tem custo: o pacote npm pode ser usado nos apps que você cria, conforme a [licença do Native Update](/about). Para o servidor, você pode:

- **Usar o [serviço hospedado do Native Update](https://nativeupdate.aoneahsan.com)** — o plano Free cobre apps pequenos; os planos pagos estão na página de preços.
- **Executar seu próprio servidor**, seguindo o [Contrato da API](/backend/api-contract).

O SDK não tem ganchos de telemetria que enviem dados a terceiros.

## Perguntas frequentes

### Qual é o tamanho máximo de um pacote?

O padrão de `maxBundleSize` é 100 MB e o de `maxUncompressedBundleSize` é 500 MB; ambos podem ser alterados na [configuração do Live Update](./config.md). Considere também as condições de rede dos usuários ao decidir o que incluir em uma versão OTA.

### Posso enviar código nativo pelo Live Update?

Não. O plugin troca apenas a camada web (JavaScript, HTML, CSS, fontes, imagens, JSON e outros recursos incluídos na build web). Alterações em Kotlin ou Swift compilados exigem um novo binário na loja.

### Como a reversão decide que um pacote está “quebrado”?

Cada inicialização a frio com um pacote novo que termina sem `notifyAppReady()` conta como falha; depois de duas seguidas, a próxima abertura considera o pacote defeituoso e reverte. Para impedir novas entregas, interrompa a distribuição no servidor. Dispositivos que já instalaram o pacote precisam de uma reversão local ou de uma versão corretiva.

### Há suporte a atualizações incrementais?

Sim. O v5 pode baixar um patch verificado `NUDELTA/1` de cópia e dados literais quando o backend tiver um para o pacote atual do dispositivo. O cliente valida o checksum do patch, o checksum da origem, os limites das operações, o tamanho de destino e o checksum final, depois verifica a assinatura normal do pacote. Se o patch falhar, baixa automaticamente o ZIP completo assinado. Defina `enableDeltaUpdates: false` para forçar downloads completos.

### Quais canais vêm por padrão?

O SDK não impõe uma lista de nomes de canais. Convenções comuns são `production`, `staging`, `beta` e `dev`. Backends costumam aceitar strings livres; confira a lista de canais do app no painel para saber quais seu backend permite.

### Posso atualizar em emuladores e simuladores?

Defina `allowEmulator: true` na [configuração](./config.md) ao testar em um emulador ou simulador. O padrão é `false`.

---

<div className="nu-author-card">
Páginas de referência da equipe Native Update. Fonte de verdade: <code>src/definitions.ts</code> no repositório do plugin. Encontrou uma divergência? <a href="https://nativeupdate.aoneahsan.com/contact">Avise-nos</a>.
</div>
