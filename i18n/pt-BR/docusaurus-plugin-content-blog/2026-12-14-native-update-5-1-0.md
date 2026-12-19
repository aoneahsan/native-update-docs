---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Notas da versão Native Update 5.1.0: a versão mínima, a mais antiga que cada plataforma do seu aplicativo ainda aceita, com avisos, um relatório de dispositivo travado e modo bloqueio."
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0 foi publicado no npm em 14 de dezembro de 2026. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [5.1.0] - 2026-12-14

### Adicionado

- A versão mínima (camada 3 do fluxo de atualização): a versão mais antiga que cada plataforma de um aplicativo ainda aceita, definida no servidor por aplicativo e plataforma (Android, iOS, desktop, extensão). `checkUpdateFloor({ trigger })` a lê depois da primeira exibição em cada inicialização a frio e ao voltar ao aplicativo, somente on-line e nunca com um temporizador. Abaixo da versão mínima, o plugin executa a atualização imediata do Play no aplicativo (Android) e uma consulta e aplicação OTA pelo caminho verificado de sempre, espera até 10 minutos na primeira execução e depois informa um `notice` com as inicializações restantes. Quando a atualização se torna obrigatória, o modo `observe` mantém o aviso e o modo `block` informa `block`, que o aplicativo mostra em tela cheia com uma única ação, “Atualizar agora”. Um aplicativo web sempre recebe `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` e o evento `updateFloorChanged`. `updateFloorNow()` abre a página do aplicativo na loja (o app do Play ou da App Store quando o link é deles).
- Quando a atualização se torna obrigatória, o dispositivo envia um único relatório de dispositivo travado: as últimas 50 tentativas de se atualizar, com códigos de resultado e tempos, plugin, sistema operacional e modelo do dispositivo, tipo de rede, versões instalada e mínima, e um id de instalação aleatório. Depois de se atualizar, ele envia um único sinal de recuperação. Nenhum dos dois leva dados pessoais.
- `native-update/update-floor`: o mesmo cliente sem o Capacitor, para uma janela do Tauri ou uma extensão de navegador, com `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` e `tauriUpdateStep` (extensões contam dias, 7 por padrão, em vez de inicializações). A função pura `decideFloor()` é exportada para outros ambientes.
- `native-update floor get <app>` e `native-update floor set <app> --platform <platform>` leem e alteram a versão mínima de um aplicativo pela API de gerenciamento. As configurações omitidas mantêm o valor; uma nova versão mínima recebe o código de versão sugerido.
- A versão mínima precisa da versão do backend que serve `/v1/update-floor`. Com um servidor mais antigo, toda consulta responde `allow`, então nada muda em um aplicativo até que uma versão mínima seja definida.

### Obsoleto

- O native-update 4.x (Capacitor 8) recebe correções de segurança somente até 14 de fevereiro de 2027. Depois disso, não haverá novas versões; use o native-update 5 com o Capacitor 9.
