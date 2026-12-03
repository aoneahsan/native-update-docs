---
sidebar_position: 1
title: Guia da plataforma Android
description: "Configure o native-update em um aplicativo Capacitor para Android: permissões, manifesto, WorkManager, Play Core, ProGuard, assinatura e requisitos da Play Store."
keywords: [native-update android, capacitor android ota, workmanager background update, play core in-app update, proguard rules native update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Guia da plataforma Android

No Android, o `native-update` é um plugin Capacitor escrito em Kotlin. O SDK chega ao Android pela ponte padrão do Capacitor, mas atualizações em segundo plano, atualizações pela loja e avaliações exigem configuração no aplicativo anfitrião. Esta página reúne os ajustes necessários. Reserve cerca de 30 minutos para a primeira integração num projeto novo; menos em um aplicativo existente.

A integração cobre quatro áreas, na ordem deste guia: SDK e permissões, manifesto do serviço em segundo plano, Play Core para atualizar e avaliar o aplicativo, e preparação da compilação de lançamento (ProGuard/R8 e assinatura).

## Versões do Capacitor e Android Gradle {#capacitor-and-android-gradle-versions}

O `android/build.gradle` do plugin define SDK mínimo 26 e compila com SDK 37 e AGP 9.4.1. O AGP fornece Kotlin. O plugin usa Play Core 2.1.0 para atualizações e Play Review 2.0.2 para avaliações. O aplicativo define seu target SDK e deve cumprir os requisitos atuais da Play Store.

A v5 aceita somente Capacitor 9. Misturar versões principais entre aplicativo e plugins costuma causar erros `Duplicate class`. Mantenha `@capacitor/core`, `@capacitor/android` e `@capacitor/cli` na mesma versão principal.

## Permissões necessárias {#required-permissions}

O `android/src/main/AndroidManifest.xml` do plugin declara seis permissões mescladas automaticamente ao manifesto do aplicativo. Saiba explicar cada uma na Play Console. As duas primeiras são sempre necessárias; as outras quatro dependem do uso de atualizações em segundo plano.

`INTERNET` e `ACCESS_NETWORK_STATE` são concedidas na instalação, sem aviso. A primeira permite consultar e baixar atualizações por HTTPS; a segunda permite ao worker verificar a conexão.

`WAKE_LOCK` dá suporte às tarefas WorkManager. `FOREGROUND_SERVICE` permite o modo de serviço em primeiro plano quando usado. `POST_NOTIFICATIONS` é necessária a partir do Android 13 (API 33) para mostrar notificações de disponibilidade; o worker consulta, mas não baixa pacotes. `RECEIVE_BOOT_COMPLETED` permite ao WorkManager recuperar tarefas agendadas após reiniciar o aparelho.

Se o aplicativo só chama `sync()` em primeiro plano, pode remover as quatro últimas permissões no manifesto do anfitrião com `tools:node="remove"`. A sincronização em primeiro plano continua funcionando.

```xml
<!-- android/app/src/main/AndroidManifest.xml — only if NOT using background updates -->
<uses-permission
    android:name="android.permission.WAKE_LOCK"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.POST_NOTIFICATIONS"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.RECEIVE_BOOT_COMPLETED"
    tools:node="remove" />
```

Adicione `xmlns:tools="http://schemas.android.com/tools"` à raiz `<manifest>` se ainda não existir.

## Entradas de manifesto para atualizações em segundo plano {#manifest-additions-for-background-updates}

Se usar atualizações em segundo plano, adicione duas entradas XML dentro de `<application>` no aplicativo. Elas dependem do contrato de serviço em primeiro plano do WorkManager e não são mescladas automaticamente. Os trechos estão em `android/manifest-additions.xml` do plugin. Sem eles, as chamadas podem falhar com `ServiceNotFoundException`, e os botões de notificação podem aparecer sem responder.

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->

<!-- WorkManager foreground service for background updates -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Broadcast receiver for notification action buttons -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

`tools:node="merge"` mescla os atributos se o serviço já estiver declarado, evitando conflito. `android:exported="false"` no receiver atende ao Android 12+ (API 31) para componentes que não precisam aceitar chamadas externas; ele só trata intents emitidas pelo próprio plugin.

## Restrições do WorkManager {#workmanager-constraints}

`enableBackgroundUpdates()` agenda um `PeriodicWorkRequest` via WorkManager. O plugin aplica estas opções de `BackgroundUpdateConfig`:

`requireWifi` (padrão `false`) usa `NetworkType.UNMETERED` quando verdadeiro; caso contrário, usa `NetworkType.CONNECTED`, que pode incluir dados móveis tarifados. O worker atual apenas consulta a disponibilidade, sem baixar pacotes. Use `requireWifi: true` para consultar somente em conexões não tarifadas.

`respectBatteryOptimization` (padrão `true`) chama `setRequiresBatteryNotLow(true)`. O sistema define o que considera bateria suficiente; o plugin não impõe porcentagem fixa.

O worker não aplica `minimumBatteryLevel` nem exige carregamento. Não dependa dessas condições para a entrega.

O próprio WorkManager também limita a execução. Doze Mode e App Standby Buckets podem adiá-la por horas ou dias se o dispositivo considerar o aplicativo ocioso. O intervalo mínimo de `PeriodicWorkRequest` é 15 minutos, mesmo que você informe um `checkInterval` menor. Consulte a [visão geral das atualizações em segundo plano](/reference/sdk/background-update/overview).

## Play Core: atualização e avaliação no aplicativo {#play-core-in-app-updates-and-in-app-reviews}

O plugin usa Google Play App Update 2.1.0 e, por padrão, Play Review 2.0.2 em `android/build.gradle`. A compilação do aplicativo pode substituir a versão. Ambas as dependências vêm pelo plugin. Fluxos gerenciados pela Play Store exigem instalação pela própria loja; um APK instalado diretamente precisa de outro caminho de atualização.

O Google decide quando mostrar a avaliação e não informa se ela apareceu. Sucesso em `requestReview()` indica apenas que a chamada terminou, não que a pessoa viu o painel. Veja os limites do plugin na [referência de avaliações](/reference/sdk/app-review/overview).

Para testar atualizações de forma realista, instale no dispositivo uma versão de teste distribuída pela Play Store e disponibilize uma versão superior. A API de avaliação pode ser chamada em desenvolvimento, mas a conclusão da chamada não comprova que a Play Store mostrou o painel. Teste o tratamento do resultado sem presumir que haverá convite.

## Segurança de rede {#network-security-configuration}

O plugin exige HTTPS para endpoints e URLs dos pacotes. `server start` da CLI serve para inspecionar arquivos localmente; não é um backend v5 para dispositivos. Uma exceção de tráfego HTTP no Android não cria a rota de verificação v5 nem torna HTTP aceitável ao plugin. Para testar no dispositivo, use o serviço hospedado ou um servidor HTTPS que implemente o [contrato da API](/backend/api-contract).

A [fixação de certificados](/reference/sdk/security/certificate-pinning) pode acrescentar uma verificação da chave pública ao HTTPS.

## Regras ProGuard / R8 {#proguard-r8-rules}

O plugin inclui `android/proguard-rules.pro`, aplicado automaticamente quando o aplicativo ativa a minificação R8. As regras preservam classes públicas do plugin (`com.aoneahsan.nativeupdate.**`), classes internas do OkHttp necessárias à reflexão para ALPN, Play Core (`com.google.android.play.**`) e AndroidX Security Crypto (`androidx.security.crypto.**`).

Se R8 remover uma classe necessária, você poderá encontrar:

`NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager`: classes do plugin foram removidas. Confira o uso de `getDefaultProguardFile('proguard-android-optimize.txt')`, que inclui regras das bibliotecas, e se alguma regra `-dontkeep` substitui `-keep`.

`UnsatisfiedLinkError` citando OkHttp ou Conscrypt: a configuração removeu um alvo de reflexão do OkHttp. Se faltar na configuração mesclada, adicione `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase`.

`NoSuchMethodError` em fluxos Play Core: um método foi removido. Confira se a regra `-keep class com.google.android.play.** { *; }` do plugin foi mesclada.

Para compilações de lançamento:

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## Configuração de assinatura {#signing-setup}

Para a API de atualização funcionar, o aplicativo precisa usar Google Play App Signing. Configure uma vez na Play Console ao enviar o primeiro AAB para teste interno; a Play Store gerencia a assinatura.

A assinatura de um pacote OTA é separada da assinatura do APK. Com `requireSignature`, o SDK verifica a assinatura RSA-SHA256 nos metadados usando a chave pública confiável da inicialização. A CLI pode gerar a assinatura com `bundle sign`, ou o backend pode usar uma chave gerenciada. O dispositivo nunca lê o arquivo `.sig` local. Veja a [visão geral da segurança](/reference/sdk/security/overview).

## Motivos comuns de rejeição na Play Console {#play-console-rejection-rules}

Dois padrões aparecem com frequência nas rejeições de aplicativos Capacitor:

**Permissões sensíveis não declaradas.** As permissões mescladas pelo plugin não são sensíveis (`INTERNET`, `WAKE_LOCK` etc.), mas outros plugins podem inserir `CAMERA`, `RECORD_AUDIO` ou `ACCESS_FINE_LOCATION` mesmo sem uso. Antes de cada envio, inspecione `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`. Permissões sensíveis exigem divulgação na Política de Privacidade, declaração em Segurança dos dados e um pedido de permissão adequado no aplicativo.

**Declarações de notificação.** O worker só verifica disponibilidade; não inicia o download nem mostra uma notificação persistente de serviço em primeiro plano. Se ativar avisos de atualização disponível, declare e peça a permissão exigida pela versão Android alvo. Confira o manifesto mesclado e o comportamento real antes do envio.

## Layout de ponta a ponta e áreas de gesto {#edge-to-edge-and-gesture-insets}

Android 15 (API 35) usa por padrão layout de ponta a ponta e navegação por gestos. As notificações do plugin são exibidas pelo sistema, fora da interface do aplicativo. O anfitrião precisa tratar `WindowInsets` corretamente; consulte o guia de migração do Capacitor 9. Essa responsabilidade não pertence ao `native-update`.

## Verificação básica no Android {#smoke-testing-on-android}

Depois da integração:

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

Execute em dispositivo ou emulador e confira:

`NativeUpdate.sync()` na inicialização retorna `SyncResult` com `status`, como `UP_TO_DATE` ou `UPDATE_AVAILABLE`. Ele consulta disponibilidade, sem baixar ou aplicar. Confira o resultado e, se houver falha, os registros do dispositivo.

`NativeUpdate.notifyAppReady()` após a interface aparecer confirma o pacote em execução. Sem confirmação, inicializações a frio malsucedidas repetidas podem provocar reversão.

Para atualizações em segundo plano, inicialize o plugin, chame `NativeUpdate.enableBackgroundUpdates(config)` e depois `NativeUpdate.triggerBackgroundCheck()` para enfileirar uma tarefa imediata. A promessa confirma o enfileiramento, não a execução; confira separadamente o registro do worker ou o aviso de disponibilidade. Para testar o agendamento do sistema, saia normalmente do aplicativo e observe o worker periódico num dispositivo. Forçar a parada não é um teste confiável.

## Próximos passos {#next-steps}

- Leia o [guia da plataforma iOS](./ios).
- Consulte a [configuração das atualizações em segundo plano](/reference/sdk/background-update/config) para todos os limites.
- Após a primeira compilação, confira permissões inesperadas de outros plugins no `AndroidManifest.xml` mesclado.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
