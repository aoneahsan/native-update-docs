---
sidebar_position: 1
title: Introdução
description: O native-update é um plugin Capacitor para atualizações OTA de recursos web, atualizações pelas lojas, avaliações e verificações em segundo plano.
keywords: [capacitor, native-update, OTA, atualizações ao vivo, atualizações do aplicativo, avaliação no aplicativo, alternativa ao CodePush]
last_update:
  date: 2026-12-20
  author: Equipe Native Update
---

# Introdução

**`native-update` é um plugin Capacitor para atualizar recursos web por OTA, verificar atualizações nas lojas, solicitar avaliações nativas e fazer verificações em segundo plano.** O OTA entrega recursos web compatíveis sem reconstruir o binário nativo. Mudanças no código nativo ainda exigem uma nova versão na loja. O SDK funciona com o serviço hospedado Native Update ou com um servidor próprio que implemente o contrato HTTP documentado.

O pacote está no npm como [`native-update`](https://www.npmjs.com/package/native-update) e é mantido pela equipe Native Update. A partir da versão 4.1.2, ele é distribuído sob a licença proprietária Native Update License; versões anteriores mantêm a licença com que foram publicadas.

Não usa Capacitor? A mesma conta, os mesmos planos e o mesmo painel atendem ao [SDK React Native](/frameworks/react-native), ao [SDK Flutter](/frameworks/flutter) e aos SDKs nativos para [Android](/frameworks/native-android) e [iOS](/frameworks/native-ios). Cada guia informa o que é atualizado em cada plataforma.

## O que ele faz

| Recurso | Alternativa a | Resumo |
|---|---|---|
| **Atualizações OTA** | CodePush / EAS Update / cap-go.com | Envia pacotes JS e recursos para aplicativos instalados, com canais, assinatura e reversão. |
| **Atualizações pela loja** | Verificações de versão feitas à mão em `itunes.apple.com` e `play.google.com` | Oferece uma API para Google Play In-App Updates e verificação de versão na App Store. |
| **Solicitações de avaliação** | Integrações próprias com `SKStoreReviewController` e Play Core | Solicita a folha nativa de avaliação no momento escolhido, com limites conservadores por padrão. |
| **Verificações em segundo plano** | Agendamento próprio com WorkManager e BGTaskScheduler | Verifica a disponibilidade de atualizações conforme as condições de bateria e rede, com notificações opcionais. |

Essas áreas usam uma API pública. Algumas opções e respostas variam entre Android, iOS e web; consulte o guia da plataforma e a [referência de configuração](/reference/sdk/core/config) antes de lançar.

## Para quem serve

- **Equipes com aplicativos Capacitor** que querem OTA semelhante ao CodePush no Capacitor 9, sem depender do App Center descontinuado pela Microsoft.
- **Aplicativos Capacitor em React, Vue, Angular ou JavaScript puro**: o SDK não depende de um framework, embora os exemplos sejam específicos.
- **Equipes que querem operar o próprio servidor**: o contrato HTTP é documentado, e a CLI gera um pequeno servidor Express que o implementa.
- **Equipes que preferem um serviço hospedado**: o mesmo SDK se conecta ao [serviço Native Update](https://nativeupdate.aoneahsan.com) com uma mudança de configuração.

## O que ele não faz

- **Não substitui o CodePush sem adaptação.** O contrato HTTP é diferente. Consulte o [guia de migração](/how-to/migrate-from-codepush).
- **Não é o sistema inteiro sozinho.** O SDK precisa do serviço hospedado Native Update ou de um servidor próprio que implemente o contrato documentado.
- **Não instala binários nativos por conta própria.** Aqui, uma atualização do aplicativo pede ao sistema operacional que atualize pela App Store ou Play Store; ela não baixa e instala um APK em nome da pessoa.
- **Não substitui a análise das lojas.** O OTA entrega recursos web compatíveis com o aplicativo já instalado. Mudanças no código nativo exigem uma nova versão submetida à loja. Consulte as regras atuais da loja para o conteúdo e as funções que você distribui.

## Arquitetura em um minuto

```mermaid
flowchart LR
    A[Seu aplicativo Capacitor] -- verifica --> B[Servidor de atualizações]
    B -- URL do pacote --> A
    A -- baixa e verifica a assinatura --> A
    A -- recarrega a WebView --> A
    C[CLI: cria, assina e publica] --> B
    D[Painel] --> B
```

1. A CLI cria um pacote a partir do aplicativo web compilado (`dist/`, `build/` etc.), remove arquivos de desenvolvimento, assina com sua chave privada e envia o resultado.
2. O aplicativo chama `NativeUpdate.checkForUpdate()` ao abrir ou voltar ao primeiro plano. Os workers nativos também podem verificar a disponibilidade no agendamento do sistema, mas não executam seu fluxo JavaScript enquanto o aplicativo está fechado.
3. Para instalar um pacote disponível, chame `checkForUpdate()`, `downloadUpdate()` e `applyUpdate()`. O plugin baixa por HTTPS e verifica no dispositivo o checksum e a assinatura com sua chave pública antes de aplicar.

## Próximos passos

- **Primeira instalação?** Leia [Instalação](/getting-started/installation) e [Início rápido](/getting-started/quick-start).
- **Já instalou?** Consulte [Live Update](/reference/sdk/live-update/overview), [App Update](/reference/sdk/app-update/overview), [App Review](/reference/sdk/app-review/overview) e [Background Update](/reference/sdk/background-update/overview).
- **Escolhendo o servidor?** Leia a [visão geral do backend](/backend/overview).

## Perguntas frequentes

### `native-update` é uma alternativa ao CodePush?

Sim. O CodePush usava o mesmo modelo de baixar, verificar e trocar um pacote JavaScript. `native-update` oferece esse fluxo para Capacitor 9 com um contrato HTTP documentado e controlado por você.

### Funciona com Capacitor 7 ou 6?

A versão principal atual (`v5.x`) exige Capacitor 9. A dependência `@capacitor/core` em `package.json` é `^9.0.0`. Para versões anteriores do Capacitor, use uma versão principal compatível do Native Update até poder atualizar o aplicativo nativo. Para Capacitor 8, use `native-update@^4.4.7` (tag npm `capacitor8`).

O native-update 4.x (Capacitor 8) recebe somente correções de segurança até 14 de fevereiro de 2027. Depois disso, não haverá novas versões; use o native-update 5 com o Capacitor 9.

### Quanto custa?

O pacote npm pode ser instalado e usado gratuitamente nos aplicativos que você cria, conforme a Native Update License. O [serviço hospedado](https://nativeupdate.aoneahsan.com) oferece um plano Free e planos pagos publicados na página de preços. Você também pode usar um servidor próprio que implemente o contrato documentado; a troca exige uma mudança de configuração.

### Apple e Google aprovarão um aplicativo que usa o plugin?

Cada loja decide sobre cada aplicativo e versão. O SDK foi projetado para atualizar recursos web compatíveis dentro do aplicativo instalado, mas seu uso não garante aprovação. Código e recursos nativos continuam exigindo uma nova versão na loja. Consulte as [diretrizes da App Store](https://developer.apple.com/app-store/review/guidelines/) e as [políticas do Google Play](https://play.google.com/about/developer-content-policy/) para seu caso.

### Posso assinar os pacotes?

Sim. Na versão 5, as atualizações assinadas são obrigatórias por padrão. A CLI oferece `keys generate`, `bundle sign` e `bundle verify`. A assinatura usa RSA-SHA256 (RSASSA-PKCS1-v1_5 com SHA-256), com chaves RSA de 2048 ou 4096 bits. O dispositivo verifica a assinatura antes de carregar o pacote.

### Como reverter uma atualização com defeito?

`NativeUpdate.reset()` faz o dispositivo voltar ao pacote incluído no binário publicado pela loja. Desativar um pacote no painel ou na API impede novos downloads, mas não redefine dispositivos que já o instalaram. Eles precisam de `reset()` local ou de uma versão corretiva; a reversão após falha na inicialização também pode restaurar o último pacote funcional.

### Onde está o código-fonte?

Native Update é um produto SaaS, não um projeto de código aberto. O [pacote publicado](https://www.npmjs.com/package/native-update) inclui código compilado e definições de tipos; o código-fonte do produto é privado. Este site é a referência pública.

---

<div className="nu-author-card">
<strong>Sobre o Native Update</strong>

O Native Update e esta documentação são mantidos pela equipe Native Update. Encontrou uma lacuna? Fale conosco pela <a href="https://nativeupdate.aoneahsan.com/contact">página de contato</a>.
</div>
