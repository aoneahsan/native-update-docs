---
sidebar_position: 2
title: Atualização do aplicativo — Métodos
description: Referência dos cinco métodos de atualização do aplicativo no native-update, com assinaturas, parâmetros, erros e exemplos.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Atualização do aplicativo — Métodos

Estes são todos os métodos públicos da interface App Update. As assinaturas foram copiadas de `src/definitions.ts` do repositório do plugin.

```typescript
import { NativeUpdate } from 'native-update';
```

Todos retornam `Promise<T>` e lançam um `UpdateError` tipado em caso de falha. Os códigos mais relevantes estão em [Erros comuns](#common-errors).

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

É a única chamada somente de leitura. Informa se há atualização, quais fluxos são permitidos e o progresso do download gerenciado pela loja durante uma atualização flexível.

**Retorna** [`AppUpdateInfo`](./types#appupdateinfo), com `updateAvailable`, `currentVersion` e campos opcionais por plataforma. No Android, `availableVersion` é o **código** da versão na Play Store; no iOS, é a string da versão no catálogo da Apple.

**Pode lançar** `NETWORK_ERROR` (sem conexão com o serviço de consulta) ou `PLATFORM_NOT_SUPPORTED` (por exemplo, Android sem Play Services).

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

Chame na inicialização a frio ou quando o aplicativo volta ao primeiro plano, caso precise decidir sobre a versão. Evite um temporizador de consultas repetidas.

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

No Android, solicita o fluxo imediato do Google Play quando permitido. No iOS, a ponte nativa abre a App Store. Salve o trabalho atual antes de iniciar um fluxo que pode interromper a tela.

Na web, não é um caminho de atualização do binário da loja. Confira `immediateUpdateAllowed` no Android e trate o erro da plataforma quando indisponível.

**Indicado para:** correções de segurança, mudanças incompatíveis no contrato do servidor e reparos de integridade de dados (prioridade 5).

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Salve o trabalho atual
O fluxo imediato pode interromper a tela. Salve as alterações antes de iniciá-lo e trate o cancelamento quando a pessoa voltar.
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Inicia o fluxo de **download em segundo plano** do Google Play. A pessoa aceita uma pequena caixa de diálogo da Play Store e pode continuar usando o aplicativo durante o download. Ao concluir, o SDK emite [`appUpdateReady`](./events#appupdateready); então chame [`completeFlexibleUpdate()`](#completeflexibleupdate).

Escute [`appUpdateProgress`](./events#appupdateprogress) para mostrar o andamento. No iOS, a ponte rejeita o método porque a App Store não usa esse fluxo. O comportamento web é separado; não use este método para atualizar uma implantação no navegador.

**Indicado para:** melhorias e correções não críticas (prioridades de 1 a 4).

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Conclui uma atualização flexível: instala o APK baixado e reinicia o aplicativo. Chame somente depois do evento [`appUpdateReady`](./events#appupdateready).

**Pode lançar** `PLATFORM_NOT_SUPPORTED` no iOS/web, `UPDATE_NOT_AVAILABLE` se não houver atualização preparada e `INSTALL_ERROR` se a instalação falhar na plataforma.

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Abre uma página da loja nas plataformas nativas. No Android, usa por padrão o nome do pacote instalado; no iOS, precisa de um ID numérico da App Store fornecido em `options.appId`, `storeUrl.ios` ou `AppStoreId` no Info.plist. Os campos de [configuração](./config) variam por plataforma.

| Parâmetro | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `options.appId` | `string` | Não | Substitui o ID configurado. iOS espera o ID numérico da App Store; Android espera o nome do pacote Java. |

No iOS, a chamada falha sem um ID da App Store. No Android, pode abrir a página Play do aplicativo instalado sem ID explícito.

```typescript
// Explicit iOS App Store ID, or Android package name:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

No iOS, abre `itms-apps://` com fallback para a URL HTTPS da App Store; no Android, `market://details?id=<packageName>` com fallback web da Play Store. A implementação web usa a URL de atualização configurada ou a origem atual; em navegador, forneça um link de loja específico do aplicativo.

---

## Erros comuns {#common-errors}

| Código | Quando ocorre | O que fazer |
|---|---|---|
| `NETWORK_ERROR` | Sem conexão para a consulta | Guarde o último `AppUpdateInfo` e tente na próxima volta ao primeiro plano. |
| `PLATFORM_NOT_SUPPORTED` | `startFlexibleUpdate` ou `completeFlexibleUpdate` no iOS | Verifique `Capacitor.getPlatform()` e use `openAppStore()` para iOS. |
| `UPDATE_NOT_AVAILABLE` | Conclusão ou fluxo imediato antes de haver download | Condicione a `getAppUpdateInfo()` e `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | Segundo fluxo iniciado antes do fim do primeiro | Confira `info.installStatus`; aguarde `INSTALLED` ou `FAILED`. |
| `UPDATE_CANCELLED` | Pessoa recusou a Play Store | Mostre um aviso discreto e respeite a decisão nesta sessão. |
| `INSTALL_ERROR` | Instalação pela Play Store falhou | Registre no monitoramento; tente depois ou use `openAppStore()`. |
| `INVALID_CONFIG` | `openAppStore()` sem ID | Configure `appStoreId` e `packageName` em [configuração](./config). |

Veja a [referência de códigos de erro](../security/error-codes).

---

<div className="nu-author-card">
Métodos conferidos com <code>src/definitions.ts</code> do repositório do plugin em <strong>2026-05-10</strong>. Documentados pela equipe do Native Update.
</div>
