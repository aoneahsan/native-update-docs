---
sidebar_position: 5
title: Verificar uma licença white-label
description: Cada implantação white-label disponibiliza um arquivo de licença em um endereço fixo; a verificação por chave ou domínio é feita pelo serviço de licenciamento.
keywords: [verificar licença native update, arquivo licença white-label, well-known licença json, consulta chave licença]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# Verificar uma licença white-label

Cole a chave da licença ou um domínio na [página de verificação](https://nativeupdate.aoneahsan.com/verify-license). Nosso serviço de licenciamento faz a consulta.

## O arquivo da licença

Cada domínio de uma implantação white-label disponibiliza dois arquivos:

- `/.well-known/nativeupdate-white-label-license.json`
- `/.well-known/nativeupdate-white-label-license.pdf`, o certificado público

O JSON identifica a licença para permitir a consulta por domínio:

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Your company",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

Adicionamos os dois arquivos durante a implantação; você não precisa criá-los.

## O que aparece na consulta

| Pela chave | Significado |
|---|---|
| Licença ativa | A chave corresponde a uma licença em vigor |
| Emitida, em configuração | Pagamento confirmado; a implantação está sendo preparada |
| Revogada | A licença não cobre mais nenhum domínio |
| Nenhuma licença encontrada | Confira a chave no email de emissão |

| Pelo domínio | Significado |
|---|---|
| Domínio licenciado | O domínio disponibiliza um arquivo de licença válido |
| Licença de outro domínio | O arquivo identifica uma licença que não cobre este domínio |
| Arquivo ausente | Não há arquivo no endereço indicado |
| Domínio sem resposta | Não houve resposta HTTPS dentro do prazo |

A consulta mostra só dados públicos: chave, nome do cliente, domínios, cobertura e datas. Nunca exibe email ou preço.

## Dentro da implantação

A implantação verifica a própria chave na inicialização e quando volta ao primeiro plano, sem timer. Se a licença estiver revogada ou não cobrir o domínio, o painel mostra “Esta licença não está ativa” com link para a página de verificação. Nada é apagado. Se nosso serviço não responder, a implantação continua funcionando e tenta novamente na próxima inicialização.
