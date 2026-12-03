---
sidebar_position: 7
title: Resolver problemas de atualização
description: Diagnostique falhas comuns do native-update — atualizações não detectadas, downloads com falha, instalações recusadas, reversão após falhas e divergências no painel — com os métodos reais do SDK.
keywords: [solução de problemas native-update, ota capacitor não funciona, atualização não detectada, falha no download, reversão após atualização, depurar native-update]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# Como resolver problemas de atualização

Siga a ordem abaixo: a maioria dos relatos de “atualização não funciona” vem de uma divergência de canal ou ID do app, não de um erro no plugin.

## Atualização não detectada

1. **O canal deve corresponder ao do envio.** O dispositivo verifica UM canal; a build precisa estar ativa nesse mesmo canal.

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **O ID do app e a chave de API devem pertencer ao mesmo app no painel.** Uma chave de outro app não retorna atualizações (ou gera 401). O ID hospedado é o UUID `app_id`, diferente do identificador do pacote nativo.
3. **A versão do novo pacote precisa ser maior** que a informada pelo dispositivo. Versões iguais ou anteriores não são oferecidas.
4. **Percentual de distribuição:** em uma distribuição gradual, um dispositivo fora do percentual atual corretamente recebe `UP_TO_DATE`. Aumente o percentual no painel para incluí-lo.
5. **Confira a requisição diretamente:** o SDK chama `GET {serverUrl}/v1/updates/check?channel=…` com `X-API-Key`, `X-Device-ID`, `X-Current-Version` e `X-Platform`:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   `{"available": false}` significa que o backend não tem versão mais recente naquele canal. Corrija o envio, não o app.

## Falha no download

1. **Acompanhe eventos de progresso e estado**, os únicos relacionados ao download:

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **Uma divergência no checksum interrompe a instalação intencionalmente.** Crie e envie o pacote novamente em vez de repetir o download do mesmo artefato.
3. **HTTPS é obrigatório em produção:** uma `downloadUrl` com HTTP simples é recusada. Entregue pacotes por HTTPS.
4. **Rede instável:** repita o download com espera progressiva, sem consultar o servidor de atualização repetidamente:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## Instalação falha ou é recusada

1. **Valide o pacote explicitamente** ao investigar problemas de assinatura ou checksum:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **Assinatura:** a chave pública em `liveUpdate.publicKey` deve corresponder à chave privada que assinou o pacote. Se for girar chaves, siga [Girar chaves de assinatura](/how-to/rotate-signing-keys).
3. **Limite `minNativeVersion`:** o backend recusa pacotes que exigem um binário nativo mais recente que o instalado. Publique primeiro a atualização pela loja.

## O app falha após a atualização (reversão)

1. **Chame `notifyAppReady()` em toda abertura bem-sucedida.** Sem isso, o plugin considera o novo pacote defeituoso e o reverte automaticamente:

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **Recuperação manual:** `await NativeUpdate.reset()` limpa os pacotes baixados e o estado de inicialização, fazendo dispositivos nativos voltarem ao pacote incluído no binário. Inicialize o plugin novamente antes de outra verificação. Para usar um pacote baixado específico, examine `NativeUpdate.list()` e aplique o escolhido sem chamar `reset()` antes.
3. Estratégia completa (automática, no servidor e por dispositivo): [Reverter um pacote com defeito](/how-to/roll-back-bundle).

## Verificações no painel

- **Build presa em “Processing”:** o envio ainda não terminou a preparação; envie novamente se nunca ficar “active”.
- **Build não chega ao dispositivo:** confira canal, ID do app, estado ativo e percentual de distribuição, nessa ordem.
- **Problemas para entrar:** o painel usa login com Google; limpe os cookies do domínio do painel ou tente uma janela privativa.

## Logs de depuração

Ative logs detalhados do SDK durante o desenvolvimento ao inicializar:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

Depois, consulte o estado pelos métodos de inspeção reais:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## Observações por plataforma

- **Convites de avaliação no iOS** seguem os limites de exibição da Apple. Teste `requestReview()` em um dispositivo; `result.shown` (ou o campo de compatibilidade `displayed`) informa que a solicitação terminou, não que a folha apareceu.
- **Atualizações no app pelo Android Play** (`getAppUpdateInfo()`, `performImmediateUpdate()` etc.) exigem instalação pela Play Store em dispositivo com Play Services.
- **Verificações em segundo plano no iOS** exigem a capacidade Background fetch no Xcode e a entrada `BGTaskSchedulerPermittedIdentifiers` do plugin no app. O plugin registra um `BGAppRefreshTask` para consultar disponibilidade; não baixa nem instala com o app fechado.

## Ainda não resolveu?

Reúna a versão do plugin, plataforma e versão do sistema operacional, o estado retornado por `sync()` e os eventos `updateStateChanged`. Depois, envie tudo pela [página de contato](https://nativeupdate.aoneahsan.com/contact).
