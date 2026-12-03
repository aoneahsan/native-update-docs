---
sidebar_position: 1
title: Instalação
description: Instale o plugin Capacitor native-update em um projeto Capacitor 9 novo ou existente. Este guia cobre instalação do pacote, sincronização de iOS e Android e verificação.
keywords: [native-update install, capacitor plugin install, native-update setup, OTA install]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Instalação

Este guia instala o `native-update` em um projeto Capacitor 9 existente. Se você ainda não tem um projeto Capacitor, crie um seguindo a [documentação oficial](https://capacitorjs.com/docs/getting-started). A versão 5 exige Node.js 24.16+, Capacitor 9, iOS 16+ e Android API 26+.

## Pré-requisitos {#prerequisites}

| Requisito | Mínimo | Observações |
|---|---|---|
| Node.js | 24.16.0 | Mínimo declarado pelo pacote e verificado em CI. |
| Yarn | 4.x (recomendado) | Este repositório usa Yarn 4.18.1; quem instala o pacote pode usar o gerenciador do próprio aplicativo. |
| Capacitor | `@capacitor/core ^9.0.0` | Dependência peer do plugin. Versões principais anteriores não são compatíveis com a v5. |
| Xcode | 15+ | Necessário apenas para compilar iOS. Macs com Apple Silicon são aceitos. |
| Android Studio | Hedgehog (2023.1) ou posterior | Necessário apenas para compilar Android. |
| JDK | 21 | Usado na compilação Android e em CI. |
| Android | API 26+ | O plugin compila contra API 37; o aplicativo controla seu target SDK. |

## Etapa 1 — Adicione o pacote {#step-1-add-the-package}

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

Isso instala:

- O SDK TypeScript (`dist/esm/`)
- A CLI (`cli/index.js`, exposta pelo executável `native-update`)
- O código Android (`android/src/main/`, detectado automaticamente pelo plugin Gradle do Capacitor)
- O código iOS (`ios/Plugin/`, referenciado por `NativeUpdate.podspec`)

## Etapa 2 — Sincronize os projetos nativos {#step-2-sync-native-projects}

```bash
npx cap sync
```

Esse comando:

- Registra o módulo Android do plugin para que o manifesto dele seja mesclado à compilação do aplicativo
- Adiciona o plugin a `android/app/capacitor.build.gradle`
- Adiciona a entrada do pod a `ios/App/Podfile`
- Executa `pod install` no iOS, se Xcode estiver instalado

Para sincronizar só uma plataforma, use `npx cap sync ios` ou `npx cap sync android`.

## Etapa 3 — Configuração do iOS {#step-3-ios-specific-setup}

Abra o workspace do iOS após `cap sync`:

```bash
cd ios/App && open App.xcworkspace
```

O pod já está no projeto. Em geral, a atualização em tempo real não exige alterações em `Info.plist`, mas as **atualizações em segundo plano** exigem estas capacidades e chaves (detalhadas no [guia de iOS](/platforms/ios)):

- Capacidade do aplicativo no Xcode: **Background Modes** → **Background fetch**. O plugin registra `BGAppRefreshTask` por meio de `BGTaskScheduler`; não usa o antigo callback de busca do app delegate nem `BGProcessingTask`.
- `Info.plist`: array `BGTaskSchedulerPermittedIdentifiers` com o identificador de tarefa do plugin.

## Etapa 4 — Configuração do Android {#step-4-android-specific-setup}

`npx cap sync` registra o módulo. Inspecione o manifesto mesclado após compilar o Android. Se ativar notificações de atualização em segundo plano com botões de ação, examine a entrada do receiver em `android/manifest-additions.xml` do aplicativo. O plugin declara:

- `INTERNET` (sempre concedida)
- `ACCESS_NETWORK_STATE` (para atualizações em segundo plano cientes da rede)
- `POST_NOTIFICATIONS` (Android 13+, apenas se você ativar notificações dessas atualizações)
- `FOREGROUND_SERVICE` no manifesto do plugin. Os workers atuais verificam a disponibilidade e não baixam pacotes nem iniciam um serviço em primeiro plano; compare o manifesto mesclado com o comportamento real do aplicativo.

Após compilar, confira `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml`. O [guia de Android](/platforms/android) detalha as permissões.

## Etapa 5 — Verifique a instalação {#step-5-verify-the-install}

Adicione esta chamada de verificação ao ponto de entrada:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

Execute o aplicativo:

```bash
npx cap run ios     # or: npx cap run android
```

Uma instalação correta registra `[native-update] initialized? false`: ainda não houve `initialize()`, realizado no [Guia rápido](/getting-started/quick-start). Se aparecer “Plugin not implemented on android/ios”, o código nativo não foi incluído. Execute novamente `npx cap sync` e limpe a compilação (`./gradlew clean` no Android ou `Product → Clean Build Folder` no iOS).

## Etapa 6 — Instalação global opcional da CLI {#step-6-optional-install-the-cli-globally}

A CLI já vem no pacote e pode ser chamada com `npx native-update <command>` desde a primeira etapa. Se preferir um executável global:

```bash
npm install -g native-update

native-update --help
```

No [Guia rápido](/getting-started/quick-start), você usará a CLI para gerar chaves de assinatura e criar o primeiro pacote.

---

## Problemas comuns de instalação {#troubleshooting-common-install-errors}

### “Plugin not implemented on android”

Execute `npx cap sync android`; no Android Studio, selecione **Build → Clean Project** e **Build → Rebuild Project**. Se persistir, confirme em `android/app/build.gradle` que `implementation project(':native-update')` está presente. O plugin Gradle do Capacitor normalmente adiciona essa entrada.

### “Plugin not implemented on ios”

Execute `cd ios/App && pod install --repo-update`. Se `pod install` falhar com erro de arquitetura em Apple Silicon, execute-o novamente com o prefixo `arch -x86_64`.

### “Cannot find module 'native-update' or its corresponding type declarations”

Reinicie o servidor TypeScript. No VS Code: Cmd+Shift+P → **TypeScript: Restart TS Server**. O pacote inclui `dist/esm/index.d.ts` e o campo `types` em `package.json`, mas o cache do editor pode demorar a atualizar.

### Aviso de `peerDependencies`

`native-update` v5 exige `@capacitor/core ^9.0.0`. Se o projeto usa uma versão principal anterior, atualize primeiro a camada nativa: `npx @capacitor/cli@latest migrate`.

### Tamanho do pacote

Confira o tamanho da versão instalada na compilação de produção do aplicativo. O pacote não tem uma variante “lite”.

---

## Próximos passos {#next-steps}

- **[Guia rápido](/getting-started/quick-start)** — configure a primeira atualização OTA em cinco minutos (três deles baixando ferramentas de compilação nativa).
- **[Referência da CLI](/reference/cli/overview)** — comandos `keys generate`, `bundle create` e `bundle sign`.
- **[Visão geral do backend](/backend/overview)** — serviço hospedado ou servidor próprio.

---

<div className="nu-author-card">
Mantido pela equipe do Native Update. Encontrou um defeito ou uma etapa pouco clara? <a href="https://nativeupdate.aoneahsan.com/contact">Avise-nos</a>.
</div>
