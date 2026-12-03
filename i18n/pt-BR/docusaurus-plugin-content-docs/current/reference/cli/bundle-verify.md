---
sidebar_position: 6
title: bundle verify — Verificar um pacote assinado com sua chave pública
description: native-update bundle verify confere a assinatura RSA-SHA256 de um pacote OTA com sua chave pública. Use no CI antes do envio; o comando retorna 1 se a assinatura for inválida.
keywords: [native-update bundle verify, verificação de assinatura ota, integridade de pacote capacitor, verificação no ci native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — Verificar um pacote assinado com a chave pública

**`native-update bundle verify <bundlePath> --key <public-key>` verifica novamente a assinatura RSA-SHA256 de um pacote do mesmo modo que o SDK no dispositivo.** Use-o como proteção no CI antes do envio: uma assinatura inválida seria rejeitada pelo dispositivo, e detectá-la na máquina de build evita uma rodada de depuração.

O comando trabalha apenas com arquivos locais e **não acessa a rede**.

## Sintaxe

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## Argumentos

| Argumento | Obrigatório | Descrição |
|---|---|---|
| `<bundlePath>` | Sim | Caminho do ZIP. O arquivo `.sig` separado é lido automaticamente no caminho correspondente (mesmo nome base, extensão `.sig`). |

## Opções

| Opção | Obrigatório | Padrão | Descrição |
|---|---|---|---|
| `-k, --key <path>` | **Sim** | — | Caminho da chave **pública** em PEM (SPKI, formato gerado por `keys generate`). |
| `-h, --help` | — | — | Mostra a ajuda e encerra. |

## Localização da assinatura

O comando procura a assinatura substituindo `.zip` por `.sig` em `<bundlePath>`. Por exemplo:

| Caminho do pacote | Caminho esperado da assinatura |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

Se o arquivo separado não existir, o comando retorna 1 com `No signature file found at <path>`. Não há opção para escolher outro caminho: renomeie o `.sig` para corresponder ao pacote.

## Exemplos

### Verificar um pacote recém-assinado

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

Uma assinatura válida mostra:

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

Uma assinatura inválida mostra:

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

E retorna 1.

### Usar como verificação de publicação no CI

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

Isso detecta três falhas reais antes de chegarem ao dispositivo:

1. Chaves privada e pública divergentes (a chave de assinatura não corresponde à chave pública incluída no app).
2. Pacote corrompido entre a assinatura e o envio (raro, mas possível se uma etapa de transferência alterar o arquivo).
3. Arquivo `.sig` ausente ou correspondente a outro pacote.

## Como funciona a verificação

1. Lê `<bundlePath>` na memória como bytes brutos.
2. Lê `<bundlePath>.sig` como JSON e extrai `signature` (RSA-SHA256 codificada em base64).
3. Lê `--key` como chave pública em PEM.
4. Executa `crypto.createVerify('RSA-SHA256')` sobre os bytes e chama `.verify(publicKey, signature, 'base64')`.
5. Mostra o resultado e retorna 0 (válida) ou 1 (inválida).

O SDK no dispositivo realiza as mesmas cinco etapas com o pacote armazenado no dispositivo e a chave pública incluída no app. Se `bundle verify` retornar 0 com sua chave pública, o SDK aceitará o pacote, desde que a mesma chave pública esteja no app.

## Erros comuns

| Erro | Causa | Correção |
|---|---|---|
| `No signature file found at <path>` | Não há `.sig` ao lado do pacote. | Execute `bundle sign` ou renomeie o arquivo para corresponder ao nome base do pacote. |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | Caminho do pacote incorreto. | Use o caminho exato mostrado por `bundle create` ou `bundle sign`. |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | O arquivo em `--key` não é PEM ou é uma chave privada. | Passe o `public-*.pem` correspondente, gerado por `keys generate`. |
| `Failed to verify bundle: <other>` | Erro de sistema de arquivos ou OpenSSL. | Leia a mensagem; normalmente é caminho ou permissão. |
| `Bundle signature is INVALID` (retorno 1) | A assinatura não corresponde aos bytes do pacote com essa chave pública. | Assine de novo com a chave privada **correspondente** ou confira se o pacote foi alterado após a assinatura. |

## Observações e limitações

- **A chave pública deve corresponder à privada usada na assinatura.** Pares divergentes são a causa mais comum de `INVALID`; confira se os nomes têm a mesma data (`private-X.pem` / `public-X.pem`).
- **Sem verificação parcial ou em fluxo.** Todo o pacote é carregado na memória. Para um pacote de mais de 100 MB, isso é aceitável na máquina de build, mas deve ser considerado.
- **Sem assinaturas separadas por partes.** A assinatura cobre o ZIP completo. Se precisar verificar pacotes enormes em partes, abra uma solicitação.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
