---
sidebar_position: 1
title: App Review — Visão geral
description: A API App Review integra a avaliação no app do Google Play e o SKStoreReviewController da Apple, com limite local de solicitações e exibição controlada pela plataforma.
keywords: [avaliação do app native-update, avaliação no app capacitor, SKStoreReviewController, play in-app review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Visão geral

**A API App Review do `native-update` solicita a avaliação no app do Google Play no Android ou o `SKStoreReviewController` no iOS.** O plugin primeiro verifica seus limites locais de solicitação; cada loja decide se o convite realmente aparece. Escolha um momento apropriado no fluxo do app sem condicionar a solicitação à nota ou opinião do usuário.

Esta página apresenta o funcionamento. Consulte as páginas relacionadas para a referência completa:

- [Métodos](./methods.md) — `requestReview()` e `canRequestReview()`
- [Configuração](./config.md) — os campos de `AppReviewConfig`

## Quando usar App Review

| Você quer… | App Review serve? | Observações |
|---|---|---|
| Pedir ao usuário para avaliar o app sem sair dele | ✅ Sim | É o caso de uso principal. A interface é nativa; não abre o navegador. |
| Enviar o usuário para escrever uma avaliação na página da loja | ⚠️ Às vezes | Defina `webReviewUrl` na [configuração](./config.md) como alternativa quando o convite no app não estiver disponível. |
| Pedir cinco estrelas ao abrir o app | ❌ Não | Peça uma avaliação honesta, não uma nota específica; os limites padrão de tempo desde a instalação e número de aberturas também se aplicam. |
| Pedir após cada atualização | ❌ Não | Solicitações repetidas podem ser ignoradas pelo plugin e pela plataforma. |
| Pedir após uma tarefa concluída | ✅ Sim | Use um marco neutro válido para todos; não filtre por uma nota positiva ou resposta anterior a uma pesquisa. |

## Comportamento por plataforma

| Aspecto | Android (avaliação no app do Play) | iOS (`SKStoreReviewController`) |
|---|---|---|
| Interface nativa | Sim, uma folha sobreposta no app | Sim, uma folha modal no app |
| Limite imposto pela plataforma | O Google controla se o convite aparece; a API não informa a cota. | O iOS controla se o convite aparece. O plugin também aplica um limite local de solicitações. |
| Saber se o convite apareceu | **Não é possível**: a API do Play não informa se o usuário o viu | O mesmo vale para a API da Apple |
| Teste em desenvolvimento | Versão de teste distribuída pelo Play em um dispositivo real | Versão de desenvolvimento em um dispositivo real; o sistema ainda controla a exibição |
| Alternativa web | Abrir `webReviewUrl` em uma nova aba | Abrir `webReviewUrl` em uma nova aba |

Não saber se o convite apareceu é a fonte mais comum de confusão. As duas plataformas ocultam essa informação. O campo `shown` do resultado nativo (`displayed` é um alias de compatibilidade) indica que a solicitação à plataforma foi concluída, não que a folha apareceu.

## Limites de solicitação

O plugin nativo conta suas próprias solicitações e permite até três em uma janela de 365 dias. A plataforma pode ignorar uma solicitação independentemente disso, e sua API não informa ao app se a folha apareceu. Trate a contagem do plugin como número de solicitações, não de exibições confirmadas.

Chame `requestReview()` após um marco neutro, como a conclusão de uma tarefa. Aplique o mesmo critério de elegibilidade a todos, independentemente de feedback positivo ou negativo.

## Limites padrão adicionais

Além dos limites da plataforma, o plugin aplica seus próprios intervalos para que você não precise implementá-los. Padrões, alteráveis na [configuração](./config.md):

| Limite | Padrão | Motivo |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | O plugin nativo espera algum tempo de uso antes de solicitar uma avaliação. |
| `minimumDaysSinceLastPrompt` | `90` | O plugin nativo espaça suas próprias solicitações. |
| `minimumLaunchCount` | `3` | Evita solicitar avaliação logo após a instalação. |

[`canRequestReview()`](./methods.md#canrequestreview) retorna um objeto com `allowed: false` e `canRequest: false` quando um limite nativo não é atendido. Confira o resultado antes de chamar `requestReview()`.

## Modelo de funcionamento

```mermaid
sequenceDiagram
    participant App as Seu aplicativo Capacitor
    participant SDK as SDK native-update
    participant Plat as Play / iOS
    Note over App: A pessoa conclui uma etapa neutra
    App->>SDK: canRequestReview()
    alt Todas as condições atendidas
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: abre a janela nativa
        Plat-->>SDK: apenas "OK" (sem dizer se apareceu)
        SDK-->>App: { shown: true, displayed: true }
    else Dentro do limite de frequência
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## O que todo fluxo de App Review precisa

1. **Um momento neutro.** Não chame a API em cada abertura, troca de rota ou disparo de temporizador. Solicite após a conclusão de uma tarefa, sem selecionar usuários pela opinião ou nota.
2. **`canRequestReview()` primeiro.** Confira `allowed` (ou o alias `canRequest`) e não faça a chamada nativa quando for `false`.
3. **Uma alternativa web (`webReviewUrl`).** Para plataformas e situações em que o convite no app não estiver disponível, como web, apps de quiosque e dispositivos sem Play Services.

## Perguntas frequentes

### Como testar durante o desenvolvimento?

**Android:** use uma versão de teste distribuída pelo Play em um dispositivo real. **iOS:** use uma versão de desenvolvimento em um dispositivo real; o sucesso da solicitação ainda não comprova que a folha apareceu. `debugMode: true` na [configuração](./config.md) ignora os limites do próprio plugin durante o desenvolvimento, mas não as regras da plataforma.

### Por que o convite não aparece no meu dispositivo?

Os motivos mais comuns são:
1. Você o solicitou menos de sete dias após a instalação (padrão `minimumDaysSinceInstall`).
2. O limite local de solicitações do plugin foi atingido ou a plataforma ocultou a folha.
3. Play Services não está instalado (emulador Android sem GMS, Huawei, F-Droid).
4. O usuário desativou explicitamente a avaliação dentro do app nas configurações do dispositivo.

O plugin pode retornar `shown: true` quando a chamada nativa é bem-sucedida, mas não consegue detectar se a folha apareceu.

### Posso mostrar uma interface de avaliação própria antes do convite nativo?

Você pode coletar feedback separadamente, mas não use uma resposta positiva, nota NPS ou outro sinal de opinião para decidir quem receberá a solicitação nativa. Use o mesmo critério neutro para todos.

### Isso afeta a contagem de avaliações na App Store ou Play Store?

O convite nativo é o mesmo usado para publicar uma avaliação na página da loja. Se a pessoa abrir o convite, der cinco estrelas e concluir a avaliação, ela aparecerá na página do app.

### Qual é a relação com a API App Update?

São independentes. App Review convida o usuário a **avaliar** o binário atual. App Update convida o usuário a **atualizar** para um binário mais recente. Ambos podem ser usados na mesma sessão quando fizer sentido; não compartilham estado.

### Posso traduzir o convite?

A interface nativa do convite é localizada pelo sistema operacional conforme o idioma principal do dispositivo. Você não precisa fornecer traduções.

---

<div className="nu-author-card">
Páginas de referência da equipe Native Update. Fonte de verdade: <code>src/definitions.ts</code> no repositório do plugin.
</div>
