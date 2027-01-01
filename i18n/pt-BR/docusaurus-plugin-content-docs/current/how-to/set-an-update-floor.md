---
sidebar_position: 4.5
title: "Definir uma versão mínima"
description: "Defina a versão mais antiga que cada plataforma do seu aplicativo ainda aceita. Abaixo dela, o aplicativo primeiro se atualiza sozinho, depois mostra um aviso e, no modo bloqueio, para até ser atualizado."
keywords: [versão mínima do aplicativo, forçar atualização capacitor, versão mínima, tela de atualização obrigatória, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# Como definir uma versão mínima

Alguns dispositivos nunca se atualizam. A atualização da loja espera por Wi-Fi, uma atualização ao vivo falha repetidamente ou ninguém abre a loja. A versão mínima existe para esses dispositivos: é a versão mais antiga que cada plataforma do seu aplicativo ainda aceita.

Ela é a última camada. As atualizações ao vivo e a atualização do Play no aplicativo vêm primeiro, e a versão mínima só age em um dispositivo que ficou para trás. Nada muda em um aplicativo até você definir uma.

## O que um dispositivo abaixo da versão mínima faz

| Quando | O que acontece |
|---|---|
| Primeira inicialização abaixo da versão mínima | O dispositivo se atualiza sozinho: a atualização imediata do Play no Android e uma consulta de atualização ao vivo. Ele tem 10 minutos para isso; depois, o seu aplicativo mostra o aviso. |
| Cada inicialização seguinte | Ele tenta de novo, e o aviso informa quantas inicializações restam. |
| A terceira dessas inicializações | Ele envia a você um relatório de dispositivo travado com o registro de atualização. No modo bloqueio, o seu aplicativo também mostra uma tela cheia com um único botão, Atualizar agora. |
| Depois de se atualizar | Ele envia um sinal de recuperação, e o relatório mostra Recuperado. |

Voltar ao aplicativo nunca conta como uma inicialização. A versão mínima é lida ao iniciar e ao voltar, somente quando o dispositivo está on-line, e nunca com um temporizador. Uma extensão de navegador conta dias em vez de inicializações, 7 por padrão. Um aplicativo web nunca fica abaixo da versão mínima, porque se atualiza sozinho.

## 1. Desenhe o aviso e o bloqueio

O plugin decide; o seu aplicativo desenha. `checkUpdateFloor()` retorna um veredito, e as suas telas mantêm as suas palavras e cores.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### Aplicativos de desktop e extensões de navegador {#desktop-and-extensions}

Aplicativos Tauri e extensões de navegador têm um pacote próprio, o [`native-update-client`](https://www.npmjs.com/package/native-update-client). Ele não precisa do Capacitor, lê a versão mínima na hora certa e informa o que mostrar.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

A configuração para Tauri e todas as opções estão no [README do pacote](https://www.npmjs.com/package/native-update-client).

## 2. Defina a versão mínima

No painel, abra o aplicativo e depois **Versão mínima** → **Definir versão mínima**. Digite a versão mínima. O código de versão é sugerido a partir do segundo número da versão, então `1.16.0` recebe `16`; altere-o se os seus códigos seguem outra contagem.

Comece com **Observar e relatar**. Um dispositivo travado então mostra um aviso e envia o seu registro, e nada é bloqueado. Mude para **Observar e bloquear** quando uma versão antiga precisar parar. Em um terminal ou na CI:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. Leia os relatórios de dispositivos travados

**Dispositivos travados** lista os dispositivos que continuam abaixo da versão mínima depois que as inicializações acabaram. Cada relatório traz as últimas 50 tentativas de atualização do dispositivo com os resultados, as versões, o sistema operacional e o modelo. Um dispositivo é um rótulo anônimo: nenhum nome, conta ou localização é enviado. Você recebe no máximo um e-mail por dia por aplicativo.

## Antes de ativar o modo bloqueio

- Publique primeiro a nova versão. Uma versão mínima acima do seu lançamento mais recente para dispositivos que não têm para o que se atualizar.
- O modo bloqueio precisa de uma página da loja, porque o único botão da tela a abre. No Android você pode deixá-la vazia: a página do aplicativo no Play é usada.
- Quem aplica o bloqueio é o seu aplicativo, então ele é uma ferramenta de suporte, não uma barreira de segurança. Mantenha no seu servidor as verificações que protegem os dados.

## Quais aplicativos têm esse recurso

| Aplicativo | Do que você precisa |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 ou mais recente |
| Tauri e extensões de navegador | `native-update-client` 1.0.0 ou mais recente |
| Flutter, React Native e iOS nativo | SDK 1.4.0 ou mais recente |
| Android nativo | SDK 1.3.0 ou mais recente |
| Web | Nada: um aplicativo web se atualiza sozinho |

Um aplicativo com Capacitor 8 passa a ter o recurso ao migrar para o `native-update` 5 com o Capacitor 9.

## Relacionados

- [Reverter um pacote com defeito](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Android nativo](/frameworks/native-android#update-floor) · [iOS nativo](/frameworks/native-ios#update-floor)

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
