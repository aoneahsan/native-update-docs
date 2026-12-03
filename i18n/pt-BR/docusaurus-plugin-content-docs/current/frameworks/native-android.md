---
sidebar_position: 1
title: Android nativo (Kotlin e Java)
description: Atualizações OTA assinadas de arquivos, atualização pela Play Store e avaliação no aplicativo para Android nativo em Kotlin ou Java com com.aoneahsan:native-update-android.
keywords: [native android ota, kotlin asset updates, android in-app update library, play in-app review kotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# Android nativo (Kotlin e Java)

`com.aoneahsan:native-update-android` leva o Native Update a aplicativos Android escritos em Kotlin ou Java. Usa a mesma conta, licença e painel do plugin Capacitor.

**O que ele atualiza:** um *pacote de arquivos*, ou seja, um ZIP com imagens, configurações JSON e textos lidos pelo aplicativo, nunca código. O Google Play não permite que um aplicativo nativo baixe código, e o servidor nunca oferece um pacote de código a ele. Para alterar o código, publique uma versão na loja; o auxiliar de atualização do Google Play da biblioteca leva as pessoas até ela.

| Pacote | `com.aoneahsan:native-update-android` |
|---|---|
| Versão | 1.2.0 |
| Android | minSdk 26, compilado contra API 36, Java 21 |
| Dependências | kotlinx-coroutines, androidx.activity, Play app-update e review. Nenhuma biblioteca HTTP. |

## Instalação {#install}

A biblioteca está no GitHub Packages, que exige um token até para ler o pacote. Crie um token apenas com `read:packages` e guarde-o fora do repositório, em `~/.gradle/gradle.properties` ou em uma variável de ambiente.

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.2.0")
}
```

## Inicialização {#start-it}

Chame `init` em `Application.onCreate`, antes que qualquer tela leia um arquivo atualizado. Ali são feitas as verificações da inicialização a frio: integridade, reversão e novo binário.

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,          // the app's nu_app_ key
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY, // verifies every bundle
            ).build(),
        )
    }
}
```

Quando a primeira tela estiver funcionando, chame em toda inicialização:

```kotlin
NativeUpdate.notifyAppReady()
```

## Leitura de arquivos atualizados {#read-updated-files}

Reproduza no pacote os caminhos dos arquivos do APK: `config/flags.json` no ZIP substitui `assets/config/flags.json`. `file()` devolve a cópia atualizada ou `null` se o pacote ativo não a tiver.

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## Verificação e download {#check-and-download}

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

`download(info, Activation.NOW)` ativa a atualização imediatamente. O padrão, `NEXT_START`, não troca arquivos enquanto uma tela está aberta. Em Java, todas as chamadas são `@JvmStatic`; use `checkForUpdateAsync` e `downloadAsync`, cujos callbacks rodam na thread principal.

## Publicação de um pacote {#publish-a-bundle}

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` identifica o ZIP como arquivos. Ele nunca é oferecido a um aplicativo Capacitor ou React Native; esta biblioteca nunca recebe pacotes web.

## Garantias {#what-it-guarantees}

- **Integridade:** SHA-256 e assinatura RSA-SHA256 precisam corresponder à chave pública. Ambos são verificados novamente a cada inicialização a frio. A verificação de assinatura só pode ser desativada em uma compilação depurável.
- **Segurança:** a extração rejeita entradas que escapem da pasta de destino (Zip-Slip) ou excedam os limites (por padrão, download de 100 MB e extração de 300 MB).
- **Reversão:** um pacote novo que não alcance `notifyAppReady()` em duas inicializações a frio é revertido e não volta a ser oferecido ao dispositivo.
- **Novo binário:** atualizar o aplicativo pela loja ou por instalação direta desativa pacotes da compilação anterior.
- **Disco:** após uma inicialização bem-sucedida, ficam apenas o pacote ativo, seu alvo de reversão e um download preparado.
- **Downloads delta (1.2.0+):** se o servidor ainda guarda a versão atual, o dispositivo baixa um pequeno patch `NUDELTA/1`, reconstrói o pacote novo e faz as mesmas verificações do download completo. Qualquer falha aciona o download completo.

## Atualização e avaliação pela Play Store {#play-in-app-update-and-review}

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

Somente o fluxo de atualização imediata é oferecido: o fluxo flexível reinicia o aplicativo assim que o download termina. Instalações feitas fora do Google Play recebem `NOT_PLAY_INSTALL`; direcione essas pessoas à página de download.

## Códigos de erro {#error-codes}

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED`, em `NativeUpdateException.code`. As mensagens não incluem caminhos de arquivos nem chaves.
