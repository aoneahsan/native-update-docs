---
sidebar_position: 1
title: App Update — Visão geral
description: A API App Update reúne atualizações no app do Google Play e verificação da versão na App Store do iOS para convidar usuários a atualizar o binário pelo próprio app Capacitor.
keywords: [atualização do app native-update, atualizações no app capacitor, play in-app updates, consulta de versão ios app store, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Visão geral

**A API App Update do `native-update` reúne as atualizações dentro do app do Google Play e a consulta de versão da App Store do iOS em uma interface.** No Android, ela pode iniciar uma atualização pelo Play dentro do app. No iOS, abre a App Store para instalar. Uma correção de código nativo exige um novo binário na loja; Live Update não pode entregá-la.

Esta página apresenta o funcionamento. Consulte as demais para a referência completa:

- [Métodos](./methods.md) — os cinco métodos com assinaturas TypeScript.
- [Tipos](./types.md) — `AppUpdateInfo`, `OpenAppStoreOptions`.
- [Eventos](./events.md) — sete eventos do ciclo.
- [Configuração](./config.md) — campos de `AppUpdateConfig`.

## Quando usar App Update

| Você quer… | App Update serve? | Observações |
|---|---|---|
| Convidar à instalação de uma correção crítica de código nativo | ✅ Sim | Use `performImmediateUpdate()` quando o Android informar `immediateUpdateAllowed`; envie usuários de iOS à App Store. |
| Deixar baixar uma atualização não crítica em segundo plano | ✅ Sim, apenas Android | Use `startFlexibleUpdate()`. |
| Enviar usuários à página da loja | ✅ Sim, em todas as plataformas | `openAppStore()` funciona em todas. |
| Atualizar apenas JavaScript ou recursos web | ❌ Não | Use [Live Update](../live-update/overview.md). |
| Distribuir o arquivo de atualização por conta própria | ❌ Não | App Update apenas inicia os fluxos gerenciados pela loja. |

## Comportamento por plataforma

As lojas têm APIs bem diferentes. O plugin oferece uma interface; abaixo estão os efeitos de cada método por plataforma.

| Método | Android (Play Core) | iOS (App Store) | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | Retorna a versão disponível, a prioridade e os fluxos permitidos pelo Play. | Consulta a versão na App Store para o ID do bundle. | Não informa atualizações de binário da loja. |
| `performImmediateUpdate()` | Solicita o fluxo de atualização imediata do Play. | Abre a App Store; iOS não tem instalação no app equivalente. | Nenhuma instalação nativa ocorre. |
| `startFlexibleUpdate()` | Inicia o fluxo flexível do Play (download em segundo plano e convite em primeiro plano). | **Não suportado.** Lança `PLATFORM_NOT_SUPPORTED`. | **Não suportado.** |
| `completeFlexibleUpdate()` | Pede ao Play que conclua uma atualização flexível já baixada. | **Não suportado.** | **Não suportado.** |
| `openAppStore()` | Abre o link da Play Store para o `packageName` configurado. | Abre o link da App Store para o `appStoreId` configurado. | Abre a página web da App Store ou Play Store em nova aba. |

Na prática, o fluxo de uma “correção nativa crítica” fica assim:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## Prioridades de atualização (Android)

As atualizações no app do Play têm prioridade de 0 a 5 por versão; números maiores indicam mais urgência. O Android retorna o valor do Play em `AppUpdateInfo.updatePriority`; o iOS pode informar 5 quando `minimumVersion` configurado ultrapassa a versão instalada. O app decide o que mostrar e se deve bloquear o acesso:

| Prioridade | Uso comum | Interface recomendada |
|---|---|---|
| 0 | Sem urgência | Não mostre o convite até a próxima versão. |
| 1–2 | Melhorias e pequenas correções | Barra discreta que pode ser fechada. |
| 3 | Correções importantes | Convite em modal, com possibilidade de adiar uma vez. |
| 4 | Correções críticas | Peça a atualização e escolha um fluxo permitido pelo Play. |
| 5 | Segurança ou integridade dos dados | Solicite o fluxo imediato do Play quando permitido e aplique no próprio app qualquer exigência de versão mínima. |

Defina a prioridade Android ao publicar no Play. O iOS não recebe prioridade do Play; sua consulta à App Store pode informar `clientVersionStalenessDays`, e o `minimumVersion` configurado no plugin pode resultar em prioridade 5. Nenhum dos dois campos bloqueia o app sozinho.

## Modelo de funcionamento

```mermaid
sequenceDiagram
    participant App as Seu aplicativo Capacitor
    participant SDK as SDK native-update
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: consulta ao Play Core / iTunes
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, atualização imediata permitida
        App->>SDK: performImmediateUpdate()
        SDK->>Store: abre a atualização em tela cheia
        Store-->>App: o Play cuida da instalação
    else Não crítica (Android, flexível)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: baixa em segundo plano
        SDK-->>App: eventos appUpdateProgress
        Store-->>SDK: evento appUpdateReady
        App->>SDK: completeFlexibleUpdate()
    else iOS ou alternativa
        App->>SDK: openAppStore()
        SDK->>Store: link direto para a loja
    end
```

## O que todo fluxo de App Update precisa

1. **Destino válido na loja.** O Android pode usar o nome do pacote instalado. O iOS precisa do ID da App Store informado na chamada, em `storeUrl.ios` ou na configuração `AppStoreId` do app; veja [configuração](./config.md).
2. **Política de versão mínima, se necessária.** A prioridade do Play e `minimumVersion` no iOS são sinais. O próprio app deve implementar qualquer bloqueio de acesso.
3. **Alternativa com `openAppStore()`.** Atualizações imediatas e flexíveis só existem no Android. No iOS, você sempre envia o usuário à página da App Store; desenhe a interface pensando nesse fluxo.

## Perguntas frequentes

### Por que iOS não suporta atualizações imediatas ou flexíveis?

No iOS, o plugin verifica a versão na App Store e abre sua página para instalação. Ele não consegue iniciar uma instalação binária imediata ou flexível como a do Play.

### Qual é a diferença entre atualização imediata e flexível no Android?

**Imediata** pede ao Play que apresente seu fluxo em primeiro plano. **Flexível** permite o download pelo Play enquanto o usuário continua usando o app; depois, chame `completeFlexibleUpdate()` para solicitar a instalação. O app decide como tratar cancelamento e falhas.

### Posso detectar se a Play Store está instalada?

Em dispositivos sem Play (Huawei sem GMS, instalações via F-Droid etc.), `getAppUpdateInfo()` retorna `updateAvailable: false`, `flexibleUpdateAllowed: false` e `immediateUpdateAllowed: false`. Confira esses campos antes de iniciar um fluxo.

### Funciona no tvOS, watchOS ou wearOS?

Não. O plugin foi feito para telefones e tablets (iOS, iPadOS e Android).

### Como testar atualizações no app sem publicar em produção?

Use uma build de teste distribuída pelo Play, com uma versão superior disponível, e execute o fluxo em um dispositivo real. Teste separadamente o link para a App Store no iOS. Uma resposta simulada de metadados não comprova que a atualização nativa funciona.

### Esses fluxos contam para o limite de convites de avaliação da Apple?

Não. Convites de App Update e App Review são independentes. Veja [App Review — Visão geral](../app-review/overview.md) para os limites de avaliação.

---

<div className="nu-author-card">
Páginas de referência da equipe Native Update. Fonte de verdade: <code>src/definitions.ts</code> no repositório do plugin. Encontrou uma divergência? <a href="https://nativeupdate.aoneahsan.com/contact">Avise-nos</a>.
</div>
