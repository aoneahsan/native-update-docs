---
sidebar_position: 1
title: Gerenciar canais de lançamento
description: Use canais como production, staging, beta e canary para entregar versões diferentes a grupos de dispositivos sem alterar o código do app.
keywords: [canais native-update, canais de versão ota, staging beta capacitor, native-update setChannel, versão ota canary]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Como gerenciar canais de lançamento

Você quer entregar pacotes diferentes a grupos de usuários — engenheiros no canal `beta`, equipe de QA no `staging`, clientes no `production` — sem recompilar o app. Os canais permitem isso. Este guia pressupõe que você já concluiu [Sua primeira atualização OTA](/tutorials/first-ota-update).

## Como funciona

Um canal é um rótulo de texto associado ao pacote. Cada dispositivo tem um canal configurado. `/api/v1/updates/check` retorna o pacote ativo mais recente do canal do dispositivo, sem misturar canais. Um dispositivo em `staging` não recebe por engano um pacote de `production`, nem o contrário.

Não há nomes de canal reservados. Por convenção:

| Canal | Grupo | Frequência |
|---|---|---|
| `production` | Todos os usuários | Apenas versões estáveis. |
| `staging` | Equipe de QA | Versões candidatas antes da promoção para produção. |
| `beta` | Usuários inscritos no beta | Semanalmente ou por recurso. |
| `canary` | Engenheiros e testadores internos | A cada build. |

O plugin trata os nomes como strings sem significado especial. Escolha nomes adequados à sua organização.

## Etapa 1 — Declare os canais no app

No painel (ou na administração do seu servidor), abra o app e edite o campo `channels`, um array JSON com os canais aceitos. O padrão é `["production"]`. Acrescente os demais:

```json
["production", "staging", "beta", "canary"]
```

A lista controla os envios: o formulário “Upload build” do painel preenche seu seletor de canal a partir dela. Os dispositivos, porém, podem solicitar qualquer string de canal. Se não houver um canal correspondente, a resposta terá `available: false`.

## Etapa 2 — Associe um canal ao pacote na build

`bundle create` da CLI aceita `--channel` (padrão `production`):

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

O canal entra no JSON de metadados do pacote. O envio usa esse valor para colocá-lo no canal certo; o painel o mostra no histórico desse canal.

## Etapa 3 — Mude o canal do dispositivo em execução

O método `setChannel()` do SDK move o dispositivo entre canais:

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // checks the new channel
```

O canal novo permanece configurado entre as aberturas. `checkForUpdate()` retorna o pacote elegível mais recente em `beta`. Se não houver pacote ativo mais novo nesse canal, `update.available` será `false` e o dispositivo continuará com o pacote atual. A verificação não instala uma atualização; baixe-a e aplique-a explicitamente quando a pessoa esperar que o app seja recarregado.

## Etapa 4 — Crie a interface de seleção

A maioria dos apps mostra a seleção de canal apenas a usuários internos. Um padrão comum:

```ts
// Settings → "Developer" section, only visible to specific user roles.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // reloads the app
}
```

Em apps para o público, você também pode definir o canal por uma configuração no servidor (serviço de sinalizadores de recursos ou teste A/B), sem mostrar a opção aos usuários. Ainda assim, seu código precisa chamar `setChannel()` com o valor recebido.

## Etapa 5 — Promova entre canais

Promover significa disponibilizar o mesmo artefato em um canal de lançamento mais amplo. Há duas opções:

**Enviar novamente.** Execute `bundle create --channel production` sobre a mesma árvore de origem, assine e envie. É o caminho mais simples, mas o hash do pacote muda (a data no arquivo de metadados é diferente), o que dificulta um pouco a auditoria.

**Alterar o canal no painel.** Alguns backends, incluindo o serviço hospedado, oferecem um endpoint `promote` que copia o registro da build para outro canal sem recompilar. O painel hospedado tem o botão “Promote to production” na visualização da build. Assim, os bytes do artefato permanecem idênticos, o que é preferível em ambientes com exigências rigorosas de auditoria.

## Problemas comuns

**Dispositivo preso no canal errado.** Um usuário entra no `beta` e depois sai. `setChannel('production')` muda o canal imediatamente, mas o pacote atual continua ativo até você aplicar outro. Se não houver pacote elegível em produção, chame `NativeUpdate.reset()` após a troca para voltar ao pacote incluído no app. Depois, verifique as atualizações em `production`.

**Canal incompatível com a chave de API.** Alguns backends restringem chaves de API a canais específicos (o serviço hospedado não faz isso por padrão). Nesse caso, um dispositivo com chave exclusiva de produção falha ao consultar o canal `staging`. Use uma chave de API por app que permita todos os canais; veja [Contrato da API → Requisitos da chave de API](/backend/api-contract#api-key-requirements).

**Erros de digitação no nome do canal.** `Beta` ≠ `beta`. A comparação diferencia maiúsculas e minúsculas na configuração, no painel, na CLI e no SDK. Padronize os nomes em minúsculas.

## Verificação

Depois de mudar um dispositivo de teste para `staging`:

```bash
adb logcat | grep native-update    # Android
# or Console.app filter on the iOS device

# You should see:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

Se a solicitação do dispositivo ainda mostrar `channel=production`, a chamada de `setChannel()` não persistiu. Confirme o uso de `await` e verifique se algum erro interrompeu o fluxo antes da gravação.

## Relacionados

- [Reverter um pacote com defeito](./roll-back-bundle.md) — use canais para conter uma versão sem afetar outros grupos.
- [Referência do SDK → Live Update → Métodos → setChannel](/reference/sdk/live-update/methods#setchannel) — assinatura completa do método.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
