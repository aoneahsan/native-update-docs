---
sidebar_position: 5
title: App Update — Configuração
description: Como as opções de App Update chegam às implementações Android, iOS e web na versão 5.
keywords: [AppUpdateConfig, configuração native-update, appStoreId, packageName, atualização no aplicativo]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# App Update — Configuração

`AppUpdateConfig` é a seção `appUpdate` de `UpdateConfig`. Passe esse formato a `NativeUpdate.configure()` **antes** de chamar outro método do SDK. As pontes nativas de Android e iOS recebem a seção aninhada. A implementação web a transforma em um objeto de inicialização plano e conserva apenas `appStoreId` e `packageName`.

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` aceita outro tipo, `PluginInitConfig`, com `appStoreId` e `packageName` no nível superior. Ele não aceita uma seção `appUpdate` tipada. Nas plataformas nativas, o subplugin App Update recebe configuração somente da seção aninhada passada a `configure()`; não suponha que os identificadores planos mudem o comportamento da loja. Para reconfigurar após a inicialização, chame `reset()`.

## O efeito de cada campo

| Campo | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | Não afeta a consulta de atualização no Play. | A abertura da loja lê `AppStoreId` do Info.plist ou o valor explícito em `openAppStore({ appId })`; o campo aninhado não é lido nessa operação. A consulta de versão usa o identificador do aplicativo instalado. | `configure()` o encaminha para a inicialização plana; o gerenciador web atual não o usa na consulta de versões. |
| `packageName` | A abertura da loja usa o pacote instalado por padrão e aceita `openAppStore({ appId })`; o Play consulta o aplicativo instalado. | Sem efeito. | `configure()` o encaminha para a inicialização plana; o gerenciador web atual não o usa na consulta de versões. |
| `minimumVersion` | Não é usado na consulta ao Play. | Se a versão instalada for inferior, `getAppUpdateInfo()` informa prioridade 5. Isso não torna disponível uma versão ainda ausente da App Store. | `configure()` não o encaminha. |
| `updatePriority` | O Play fornece a prioridade; este valor não é usado. | Não é usado; a prioridade 5 pode vir de `minimumVersion`. | `configure()` não o encaminha. |
| `storeUrl.ios` | Não é usado. | A abertura da loja pode extrair um ID da App Store desta URL. | `configure()` não o encaminha. |
| `storeUrl.android` | Não é usado pela abertura nativa da loja. | Não é usado. | `configure()` não o encaminha. |
| `checkOnAppStart` | Não implementa consulta automática. | Não implementa consulta automática. | `configure()` não o encaminha. |
| `allowDowngrade` | Não é usado na consulta de atualização do Play. | Não é usado na consulta à App Store. | `configure()` não o encaminha. |

A ponte Android guarda a configuração aninhada, mas o Google Play decide se há atualização, quais fluxos são permitidos e sua prioridade. A ponte iOS consulta o catálogo da Apple com o identificador do aplicativo instalado.

## Aplique a política de versões no aplicativo

Chame `getAppUpdateInfo()` explicitamente ao abrir ou retomar o aplicativo. Se seu produto exige um binário mais recente, aplique essa regra no aplicativo e ofereça `performImmediateUpdate()` quando o Play permitir ou `openAppStore({ appId })` para abrir a loja correta. Os campos acima não criam por si só uma exigência de atualização.

Consulte [Métodos do App Update](./methods.md) e [estratégias de atualização](../../../concepts/update-strategies-compared.md).

## Manutenção

A [equipe Native Update](/about) mantém `native-update` e esta página.
