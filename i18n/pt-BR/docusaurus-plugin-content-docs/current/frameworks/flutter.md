---
sidebar_position: 3
title: Flutter
description: Atualizações OTA assinadas de arquivos, com reversão e atualização do código Dart em instalações Android fora da Play Store, além de atualização e avaliação no aplicativo, com o pacote native_update do pub.dev.
keywords: [flutter ota, flutter asset updates, flutter code push, flutter dart code update, flutter in-app update, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

O pacote [`native_update`](https://pub.dev/packages/native_update) leva o Native Update a aplicativos Flutter com a mesma conta, licença e painel do plugin Capacitor.

**O que ele atualiza:** um *pacote de arquivos*, isto é, um ZIP com arquivos lidos pelo aplicativo (imagens, configurações JSON e textos), em qualquer instalação. Desde a versão 1.1.0, aplicativos distribuídos fora do Google Play também podem receber atualizações do código Dart ([veja abaixo](#dart-code-updates-sideloaded-android-builds)). Uma instalação vinda do Google Play nunca solicita essa atualização.

| Pacote | `native_update` |
|---|---|
| Versão | 1.2.0 |
| Android | minSdk 26; suporte completo |
| iOS | 16.0: atualizações de arquivos, reversão, downloads delta, versão mínima e avaliação no aplicativo. As atualizações de código Dart continuam só no Android. Flutter no iOS chega com a 1.4.0, que ainda não está no pub.dev. |

## Instalação {#install}

```yaml
dependencies:
  native_update: ^1.2.0
```

Configure `minSdk` do aplicativo Android como 26 ou superior. O plugin declara a permissão `INTERNET`.

## Inicialização {#start-it}

Chame `init` em `main()`, antes que qualquer tela leia um arquivo atualizado:

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),       // the app's nu_app_ key
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'), // verifies every bundle
  ));
  runApp(const MyApp());
}
```

Quando a primeira tela estiver funcionando, chame em toda inicialização:

```dart
await NativeUpdate.notifyAppReady();
```

## Leitura de arquivos atualizados {#read-updated-files}

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` retorna a cópia atualizada ou `null` se ela não estiver no pacote ativo. Nesse caso, use o arquivo incluído na compilação do aplicativo.

## Verificação e download {#check-and-download}

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info); // used from the next cold start
  case NativeUpdateRequired():
    // ask for a store update
  case UpToDate() || UpdateHeld():
    break;
}
```

`download(info, activation: Activation.now)` ativa a atualização imediatamente.

## Publicação de um pacote {#publish-a-bundle}

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Atualizações do código Dart (Android instalado fora da Play Store) {#dart-code-updates-sideloaded-android-builds}

O Google Play não permite que aplicativos baixem código. Portanto, esse recurso é para aplicativos distribuídos por você, como APK direto, implantação corporativa ou grupo de testes. Uma instalação da Play Store nunca pede nem carrega um patch de código, mesmo com o recurso ativado. iOS não recebe esses patches.

1. Faça `MainActivity` herdar de `NativeUpdateFlutterActivity` ou de `NativeUpdateFlutterFragmentActivity` se ela precisar ser uma `FlutterFragmentActivity` (caso de `local_auth`). A classe escolhe o código Dart antes de iniciar o mecanismo Flutter, de modo que um patch defeituoso não impeça a inicialização.
2. Adicione a configuração a `android/app/src/main/AndroidManifest.xml`, dentro de `<application>`:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. Em `main()`, chame `await NativeUpdate.initFromManifest();` no lugar de `init(...)`. Quando o aplicativo estiver pronto, chame `notifyAppReady()` como nos pacotes de arquivos.

Para publicar novo código Dart, gere um APK de produção usando a mesma versão do Flutter da instalação existente:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

Comportamento:

- **Um mecanismo por patch.** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) registra o SHA-256 de `libflutter.so` do APK em `patch.zip.runtime-keys`. O servidor só oferece o patch a instalações com esse mecanismo; para as demais, responde `RUNTIME_MISMATCH`. Depois de atualizar o Flutter, distribua primeiro um novo APK.
- **Programa completo, não diff.** O patch contém todo o código Dart compilado. Instalar qualquer APK o desativa, mesmo que `versionCode` e `versionName` não mudem. Assim, ele nunca sobrevive ao APK a partir do qual foi criado.
- **As mesmas verificações dos pacotes de arquivos.** SHA-256 e RSA-SHA256 antes de iniciar o mecanismo; reversão após duas inicializações sem `notifyAppReady()`; versões revertidas não são oferecidas novamente ao dispositivo.
- `NativeUpdate.codeUpdatesActive()` informa se o código Dart em execução veio de um patch.

## Versão mínima {#update-floor}

A versão mínima chega com a 1.4.0, que ainda não está no pub.dev. O código abaixo é para essa versão.

Defina no Native Update uma versão mínima para o aplicativo. Um dispositivo com uma versão mais antiga tenta se atualizar sozinho, depois avisa quem o usa e, no modo bloqueio, para em uma tela cheia de bloqueio. Funciona da mesma forma no Android e no iOS.

```dart
Future<void> checkFloor(UpdateFloorTrigger trigger) async {
  final floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict == UpdateFloorVerdict.block) {
    showUpdateBlock();
  } else if (floor.verdict == UpdateFloorVerdict.notice && !floor.noticeDismissed) {
    showUpdateNotice(floor.startsLeft);
  }
}

// In the root widget's initState: the first frame of a cold start, then every resume. Never on a timer.
WidgetsBinding.instance.addPostFrameCallback((_) => checkFloor(UpdateFloorTrigger.coldStart));
_lifecycle = AppLifecycleListener(onResume: () => checkFloor(UpdateFloorTrigger.resume));

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Abaixo da versão mínima:

1. O dispositivo primeiro se atualiza sozinho: a atualização imediata do Play no Android e depois um pacote assinado para a próxima inicialização. Nessa primeira execução, o veredito é `wait` por até 10 minutos (a espera da primeira execução configurada na versão mínima), então o seu aplicativo ainda não mostra nada. Chame `NativeUpdate.updateFloorStatus()` de novo em `floor.waitUntil` ou no próximo retorno ao aplicativo; nenhuma requisição é feita.
2. Cada inicialização a frio seguinte mostra o seu aviso com as inicializações restantes. Voltar ao aplicativo nunca conta como uma inicialização.
3. Na terceira dessas inicializações (é possível configurar de 1 a 50), o dispositivo envia ao Native Update um relatório de dispositivo travado com o registro de atualização. No modo bloqueio, o seu aplicativo mostra o bloqueio a partir daí; no modo observação, o padrão, o aviso permanece.
4. Um dispositivo que alcança a versão mínima envia um sinal de recuperação.

O aviso e o bloqueio são telas do seu aplicativo, com as suas palavras: o SDK não desenha nada. Atualizar agora abre o link da loja informado na versão mínima, qualquer outro link HTTPS informado ou a página deste aplicativo no Play ou na App Store. Sem conexão, nenhuma inicialização é contada e nenhum relatório é enviado; o dispositivo mantém a última versão mínima que leu. Um relatório leva as versões, o sistema operacional, o modelo, o tipo de rede e o registro de atualização sob um id de instalação aleatório criado pelo SDK, e nada pessoal. `checkUpdateFloor(trigger, storeUpdate: false)` ou `otaUpdate: false` pula essa etapa da atualização automática.

Mais: [Definir uma versão mínima](/how-to/set-an-update-floor).

## Garantias {#what-it-guarantees}

- **Integridade:** o pacote só é usado se SHA-256 e assinatura RSA-SHA256 forem válidos. Ambos são verificados novamente a cada inicialização a frio.
- **Segurança:** a extração recusa entradas que saiam da pasta de destino (Zip-Slip) ou excedam os limites de tamanho.
- **Reversão:** um pacote novo que não chegue a `notifyAppReady()` em duas inicializações a frio é revertido e não volta a ser oferecido a esse dispositivo.
- **Novo binário:** uma atualização pela loja ou instalação direta desativa pacotes criados para a versão anterior. Com atualizações de código ativas, qualquer instalação de APK os desativa.
- **Downloads delta (1.2.0+):** se o dispositivo usa uma versão ainda mantida pelo servidor, baixa um pequeno patch `NUDELTA/1`, reconstrói o pacote novo e aplica as mesmas verificações de um download completo. Qualquer problema aciona o download completo.

## Atualização e avaliação pela Play Store {#play-in-app-update-and-review}

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Uma instalação feita fora do Google Play recebe `PlayUpdateOutcome.notPlayInstall`. Direcione essas pessoas à sua página de download.
