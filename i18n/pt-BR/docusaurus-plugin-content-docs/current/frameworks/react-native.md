---
sidebar_position: 2
title: React Native
description: Atualizações OTA assinadas de pacotes JavaScript, com reversão, atualização no Google Play dentro do app e avaliação no app para React Native 0.80+ com native-update-react-native.
keywords: [ota react native, alternativa ao code push react native, atualização de pacote react native, atualização ota hermes, native-update-react-native]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# React Native

`native-update-react-native` atualiza pelo ar o pacote JavaScript de um app React Native, usando a mesma conta, licença e painel do plugin Capacitor.

| Pacote | `native-update-react-native` |
|---|---|
| Versão | 1.4.0 |
| React Native | 0.80 ou mais recente, New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, via CocoaPods |

## Instalação

```bash
yarn add native-update-react-native
```

O SDK inicia nativamente, antes de o React carregar, para que um pacote que quebre o app ainda possa ser revertido. Aponte o host React para o pacote OTA ativo:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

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

No iOS o pacote precisa do iOS 16. O modelo 0.88 começa em 15.1, então aumente os dois: `platform :ios, '16.0'` no `Podfile` e o Minimum Deployments do target do app no Xcode. Inicie o SDK no `AppDelegate`, devolva o pacote ativo em `bundleURL()` nos builds de release e rode `pod install`:

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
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

No iOS, gere o pacote com `--platform ios --bundle-output out/main.jsbundle` e compile com `node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. Um pacote Hermes só roda na plataforma para a qual foi compilado, então publique cada um com sua plataforma: `--platform android` e `--platform ios`. Cada dispositivo recebe apenas a oferta do pacote da sua plataforma ou de um publicado para todas. Os apps que já usam um app do Native Update por plataforma continuam funcionando como estão.

## Versão mínima {#update-floor}

Defina no Native Update uma versão mínima para o aplicativo. Um dispositivo com uma versão mais antiga tenta se atualizar sozinho, depois avisa quem o usa e, no modo bloqueio, para em uma tela cheia de bloqueio.

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Abaixo da versão mínima:

1. O dispositivo primeiro se atualiza sozinho: a atualização imediata do Play no Android e depois um pacote assinado para a próxima inicialização. Nessa primeira execução, o veredito é `'wait'` por até 10 minutos (a espera da primeira execução configurada na versão mínima), então o seu aplicativo ainda não mostra nada. Chame `NativeUpdate.updateFloorStatus()` de novo em `floor.waitUntil` ou no próximo retorno ao aplicativo; nenhuma requisição é feita.
2. Cada inicialização a frio seguinte mostra o seu aviso com as inicializações restantes. Voltar ao aplicativo nunca conta como uma inicialização, nem o reinício feito por `restart()` (no iOS, ele recarrega o React no mesmo processo).
3. Na terceira dessas inicializações (é possível configurar de 1 a 50), o dispositivo envia ao Native Update um relatório de dispositivo travado com o registro de atualização. No modo bloqueio, o seu aplicativo mostra o bloqueio a partir daí; no modo observação, o padrão, o aviso permanece.
4. Um dispositivo que alcança a versão mínima envia um sinal de recuperação.

O aviso e o bloqueio são telas do seu aplicativo, com as suas palavras: o SDK não desenha nada. Atualizar agora abre o link da loja informado na versão mínima, qualquer outro link HTTPS informado ou a página deste aplicativo no Play ou na App Store. Sem conexão, nenhuma inicialização é contada e nenhum relatório é enviado; o dispositivo mantém a última versão mínima que leu. Um relatório leva as versões, o sistema operacional, o modelo, o tipo de rede e o registro de atualização sob um id de instalação aleatório criado pelo SDK, e nada pessoal. `checkUpdateFloor(trigger, { storeUpdate: false })` ou `{ otaUpdate: false }` pula essa etapa da atualização automática.

Mais: [Definir uma versão mínima](/how-to/set-an-update-floor).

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
