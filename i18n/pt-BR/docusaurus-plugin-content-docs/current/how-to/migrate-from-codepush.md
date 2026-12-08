---
sidebar_position: 4
title: Migrar do CodePush
description: Guia prático para migrar do Microsoft CodePush (App Center) para native-update, com equivalências, execução paralela durante a transição e cuidados comuns.
keywords: [codepush migration, native-update vs codepush, app center retirement migration, capacitor codepush alternative, react-native-code-push migration]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Como migrar do CodePush

A Microsoft encerrou o App Center em 31 de março de 2025. Se você usava CodePush em produção, já precisou buscar outra solução. Este guia mostra a substituição por `native-update`. A maior parte da migração consiste em trocar chamadas da API e configurar outro backend, mas a assinatura dos pacotes tem uma diferença estrutural que deve ser entendida antes.

## Quando este guia se aplica {#when-this-guide-applies}

Você tem um aplicativo Capacitor ou Cordova com `cordova-plugin-code-push` ou um wrapper Capacitor e quer manter as atualizações OTA com o mínimo de interrupção. Para `react-native-code-push`, o formato do pacote é diferente e a migração exige outro caminho, embora as equivalências abaixo ajudem.

Se o uso principal do CodePush era análise de uso ou implantações de homologação, leia também os guias de backend e canais para planejar essas partes.

## Equivalência de conceitos {#concept-mapping}

| CodePush | `native-update` |
|---|---|
| Deployment (`Staging` / `Production`) | Canal (`staging` / `production`). |
| Deployment key | Chave de API por aplicativo, válida para todos os canais. |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`, seguido de `downloadUpdate()` e `set({ ...bundle, applyOn: 'next-start' })` ou `applyUpdate()`. O `sync()` nativo apenas consulta. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `codePush.allowRestart()` / `disallowRestart()` | Ainda não expostos; veja o [ciclo de vida do SDK](/reference/sdk/core/lifecycle). |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| Atualizações obrigatórias | Campo `mandatory` do pacote no painel ou na API de upload. |
| Distribuição percentual | Campo `Rollout %` de cada compilação. |
| Parar uma distribuição defeituosa | Defina `Rollout %` como `0` ou desative `Is Active`. Dispositivos que já instalaram precisam de reversão local ou versão corretiva; veja [Reverter pacote](./roll-back-bundle.md). |
| Pacotes diferenciais | Patches delta enviam apenas arquivos alterados; se o patch falhar, o pacote completo é baixado. |
| Assinatura (opcional no CodePush) | Assinatura do cliente ou gerenciada pelo servidor; configure uma chave pública confiável e `requireSignature` no dispositivo quando necessário. |

## Etapa 1 — Prepare o backend {#step-1-stand-up-the-backend}

Escolha um backend que siga o [contrato da API](/backend/overview):

- O serviço hospedado em [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) é o equivalente mais próximo ao CodePush como serviço. Tem plano gratuito e planos pagos; você não opera o servidor.
- Um servidor próprio que implemente o [Contrato da API](/backend/api-contract), se quiser controlar os dados.

Crie um canal de teste separado no backend escolhido. O servidor local da CLI serve para inspeção e não implementa o contrato v5 do dispositivo.

Crie um aplicativo no painel hospedado. Copie o UUID `app_id` emitido pelo backend e a chave de API mostrada na criação. O ID hospedado é diferente do identificador nativo em `capacitor.config.ts`.

## Etapa 2 — Instale `native-update` ao lado do CodePush {#step-2-install-native-update-alongside-code-push}

```bash
yarn add native-update
npx cap sync
```

Mantenha `cordova-plugin-code-push` (ou o wrapper usado) instalado durante o primeiro teste. Desative um caminho de atualização enquanto testa o outro e verifique o ciclo de vida de ambos no seu aplicativo antes de ampliar a distribuição.

## Etapa 3 — Gere chaves de assinatura {#step-3-generate-signing-keys}

O Native Update pode verificar assinaturas quando o aplicativo recebe uma chave pública confiável e ativa `requireSignature`. O serviço hospedado pode assinar com uma chave gerenciada, ou você pode assinar localmente antes de publicar. Para assinatura pelo cliente:

```bash
npx native-update keys generate --type rsa --size 4096
```

Guarde `keys/private-*.pem` no gerenciador de segredos de CI. Forneça o PEM público à configuração confiável passada para `NativeUpdate.initialize()` e ative `requireSignature`. Se usar `native-update.config.js` gerado pela CLI, importe-o no código de inicialização: o SDK não o lê automaticamente. Adicione `keys/private-*.pem` a `.gitignore`.

Mantenha a chave privada fora do aplicativo e do repositório. A CLI cria um arquivo `.sig`; `deploy` lê o valor da assinatura e o backend o inclui nos metadados de atualização. O dispositivo não lê esse arquivo.

## Etapa 4 — Substitua as chamadas {#step-4-translate-the-call-sites}

Estas duas chamadas aparecem em quase toda integração CodePush:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

O ciclo muda: no dispositivo nativo, a consulta não baixa nem instala na mesma chamada. Revise cada uso do CodePush e escolha quando baixar e aplicar. Os formatos de retorno também diferem; veja [SDK → Live Update → Tipos](/reference/sdk/live-update/types).

### Correspondência das opções de `sync` {#sync-option-mapping}

| Opção do CodePush | Equivalente em `native-update` |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | Após baixar, chame `applyUpdate(bundle.bundleId)`; isso recarrega o aplicativo. |
| `installMode: InstallMode.ON_NEXT_RESTART` | Após baixar, chame `set({ ...bundle, applyOn: 'next-start' })`. |
| `installMode: InstallMode.ON_NEXT_RESUME` | Não há equivalente automático em `sync()` nativo; crie um handler para a volta ao primeiro plano. |
| `mandatoryInstallMode` | `mandatory: true` no pacote, definido no upload. |
| `updateDialog` | Não fornecido; crie sua interface React/Vue/etc. para consultar e, após confirmação, baixar. |

## Etapa 5 — Compile, assine e envie o primeiro pacote {#step-5-build-sign-upload-your-first-bundle}

O fluxo CodePush usava `code-push release ...`. No Native Update:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

Para CI, veja [Integração com CI/CD (GitHub Actions)](./ci-cd-github-actions.md), cujo exemplo automatiza as três etapas e o envio.

## Etapa 6 — Execute em paralelo e remova o CodePush {#step-6-run-side-by-side-then-remove-codepush}

Uma transição cuidadosa segue estas etapas:

1. Distribua um binário com os dois plugins. CodePush continua ativo; `native-update` fica inativo, sem consultar ou baixar.
2. No grupo interno de desenvolvimento/homologação, ative o novo caminho e pause o CodePush.
3. Acompanhe por cerca de uma semana as taxas de falha, instalação e reversão e compare com o histórico do CodePush.
4. Se os resultados forem bons, distribua uma versão que usa `checkForUpdate()`, `downloadUpdate()` e `set({ ...bundle, applyOn: 'next-start' })` ou `applyUpdate()`. Remova as chamadas CodePush, mantendo o plugin instalado, mas inativo.
5. Após cerca de duas semanas, suficientes para alcançar instalações mais lentas, distribua outra versão que remove o plugin CodePush.

Teste a instalação dupla nos dispositivos suportados antes de mudar um grupo. As APIs são separadas, mas inicialização, conteúdo WebView e reversão dependem da integração. Meça o armazenamento durante a transição e remova pacotes não usados pelos mecanismos de limpeza de cada plugin.

## Cuidados comuns {#common-gotchas}

**As chaves de implantação do App Center/CodePush não correspondem diretamente.** CodePush emitia uma chave por implantação. O modelo padrão do `native-update` usa uma chave por aplicativo, válida para todos os canais. Se precisar de chaves por canal, registre uma solicitação: o esquema permite, mas a interface do painel ainda não implementa essa opção.

**Os métodos `sync()` fazem trabalhos diferentes.** CodePush podia baixar e aplicar em uma chamada. No Android e iOS, `native-update.sync()` apenas consulta. Use `checkForUpdate()`, `downloadUpdate()` e `set(...)`, ou `applyUpdate()` para recarregar imediatamente. Revise todos os usos antigos.

**Patches delta têm fallback para o pacote completo.** Se o servidor ainda mantém a versão do dispositivo e oferece um patch `NUDELTA/1` compatível, o Native Update baixa e verifica o patch e depois o pacote reconstruído. Caso contrário, baixa o ZIP completo. A economia depende das diferenças entre versões.

**Atualizações obrigatórias exigem um fluxo no aplicativo.** CodePush podia forçar com `sync({mandatoryInstallMode: IMMEDIATE})`. O Native Update retorna `mandatory` na consulta; seu aplicativo decide quando baixar e aplicar e como explicar a reinicialização. O `sync()` nativo não instala em uma chamada.

**Implantações web têm fluxo próprio.** O alvo web não instala binários nativos nem gerencia o service worker do site. Leia o [guia web](/platforms/web).

## Verificação {#verification}

Depois da etapa 4 da transição:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

O painel mostra downloads e instalações à medida que o grupo de teste recebe a versão. Se CodePush ainda enviar atualizações ao mesmo grupo, os pacotes competirão, mas só o caminho de código ativo no aplicativo aplicará um pacote.

## Leia também {#related}

- [Primeira atualização OTA](/tutorials/first-ota-update): caminho completo a reproduzir em cada aplicativo.
- [SDK → Live Update → Métodos](/reference/sdk/live-update/methods): lista para substituir as chamadas restantes do CodePush.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
