---
sidebar_position: 4
title: Atualizações e renovações
description: O que conta como atualização de uma implantação white-label, por quanto tempo elas estão incluídas e como renovar.
keywords: [atualizações white-label, renovação de licença, renovação Native Update, manutenção white-label]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Atualizações e renovações

Uma atualização é qualquer versão do Native Update lançada depois da sua: novas versões do plugin, do servidor e do painel. Nós as aplicamos à sua implantação; seus clientes recebem a nova versão do plugin quando atualizam o pacote.

- **Incluídas.** A licença ou compra do código inclui seis meses de atualizações a partir da data do pagamento.
- **Renovações.** Uma renovação acrescenta 3, 6 ou 12 meses, contados da data mais recente entre hoje e o fim das atualizações vigentes. Renove na [página de atualizações](https://nativeupdate.aoneahsan.com/white-label/updates) com a chave da licença e o email usado na emissão.
- **Sem renovação.** Sua implantação continua funcionando na versão instalada. Nada é desativado.

Os preços de renovação aparecem na página de atualizações e são fornecidos pelo nosso serviço de licenciamento.

## Como uma versão chega aos seus clientes

| Parte | Quem aplica | O que seus clientes fazem |
| --- | --- | --- |
| Servidor e painel | Nós, na sua implantação | Nada |
| Plugin | Seus clientes, pelo npm | Atualizam o `native-update` e publicam o aplicativo na loja |
| CLI | Seus clientes, junto com o plugin | Nada além disso: ela vem no mesmo pacote |

O plugin contém código nativo, então uma versão nova dele não pode viajar como atualização ao vivo. Um aplicativo já instalado mantém o plugin com que foi compilado até a próxima versão na loja e, enquanto isso, continua recebendo atualizações ao vivo.
