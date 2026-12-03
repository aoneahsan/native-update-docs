---
sidebar_position: 2
title: React Native
description: Atualizações OTA assinadas de pacotes JavaScript, com reversão, atualização no Google Play dentro do app e avaliação no app para React Native 0.80+ com native-update-react-native.
keywords: [ota react native, alternativa ao code push react native, atualização de pacote react native, atualização ota hermes, native-update-react-native]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# React Native

`native-update-react-native` atualiza pelo ar o pacote JavaScript de um app React Native, usando a mesma conta, licença e painel do plugin Capacitor.

| Pacote | `native-update-react-native` |
|---|---|
| Versão | 1.2.0 |
| React Native | 0.80 ou mais recente, New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | ainda não: o pacote faz a vinculação apenas no Android |

## Instalação

```bash
yarn add native-update-react-native
```

O SDK inicia nativamente, antes de o React carregar, para que um pacote que quebre o app ainda possa ser revertido. Aponte o host React para o pacote OTA ativo:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

## Uso pelo JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

Para aplicar uma atualização imediatamente, `download(info, 'now')` seguido de `restart()` reinicia o app com o novo pacote. Faça isso apenas quando a pessoa esperar essa reinicialização.

## Publique um pacote

Gere o pacote como em uma build de lançamento, compile-o para bytecode Hermes e publique a pasta:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

Defina `--min-native` como a versão do app para a qual o pacote foi compilado. Um pacote JavaScript só pode chamar os módulos nativos presentes no binário; uma versão que adiciona ou altera código nativo precisa ser publicada pela loja.

## O que o pacote garante

- **Integridade:** um pacote só é executado depois da comparação do SHA-256 e da verificação da assinatura RSA-SHA256. Ambas as verificações se repetem a cada inicialização a frio, antes de o React carregar.
- **Reversão:** um pacote novo que não chega a `notifyAppReady()` em duas inicializações a frio é revertido para o anterior e não volta a ser oferecido àquele dispositivo.
- **Novo binário:** uma atualização pela loja aposenta os pacotes feitos para a versão anterior.
- **Segurança do conteúdo:** o servidor oferece a um app React Native apenas pacotes JavaScript, nunca um conjunto de recursos nativos.
- **Downloads incrementais (1.2.0+):** quando o dispositivo executa uma versão que o servidor ainda guarda, ele baixa um pequeno patch `NUDELTA/1`, reconstrói o novo pacote a partir do atual e o verifica exatamente como um download completo. Qualquer problema aciona o download completo.

## Atualização e avaliação no Play dentro do app

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
