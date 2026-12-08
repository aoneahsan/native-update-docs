---
sidebar_position: 6
title: bundle flutter-patch — Transformar um APK Flutter em atualização de código Dart
description: O comando native-update bundle flutter-patch extrai de um APK Flutter de produção um ZIP de patch dart_aot e o hash do motor necessário para distribuir a atualização em instalações Android fora do Google Play.
keywords: [native-update flutter-patch, atualização de código flutter, dart_aot, atualização ota flutter, patch libapp.so]
last_update:
  date: 2026-11-20
  author: Equipe Native Update
---

# `bundle flutter-patch` — Transformar um APK Flutter em atualização de código

**`native-update bundle flutter-patch <apk>` lê um APK Flutter de produção e cria um ZIP com o código Dart compilado (`lib/<abi>/libapp.so` para cada arquitetura presente), além de um arquivo `.runtime-keys` que identifica o motor Flutter compatível.** Distribua o ZIP com `--payload-type dart_aot`. Somente aplicativos que usam [`native_update` 1.1.0 ou superior com atualizações de código ativadas](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds) o aceitam; instalações feitas pelo Google Play não aceitam.

O comando trabalha somente com arquivos locais e não faz chamadas de rede.

## Sintaxe

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| Opção | Padrão | Descrição |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | Caminho do ZIP; `<file>.runtime-keys` é gravado ao lado |
| `--assets <dir>` | — | Inclui os arquivos desta pasta, acessíveis no aplicativo por `NativeUpdate.file()` |

## Exemplo

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` lê `patch.zip.runtime-keys` automaticamente. Sem `--signature`, o servidor assina o patch com a chave guardada para o aplicativo; se você usa uma chave própria, execute [`bundle sign`](./bundle-sign.md) antes.

## Chave do motor

O arquivo `.runtime-keys` contém o SHA-256 do `libflutter.so` do APK. O dispositivo informa o hash do motor em uso, e o servidor oferece o patch somente quando os valores coincidem. As demais instalações recebem `RUNTIME_MISMATCH` e mantêm o código atual. Compile o patch com a mesma versão do Flutter usada no APK instalado. Depois de atualizar o Flutter, publique um novo APK antes de enviar patches criados com a nova versão.
