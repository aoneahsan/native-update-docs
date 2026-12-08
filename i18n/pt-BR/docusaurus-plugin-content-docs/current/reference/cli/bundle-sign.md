---
sidebar_position: 5
title: bundle sign — Assine um pacote OTA com sua chave privada
description: O comando native-update bundle sign cria uma assinatura RSA-SHA256 em um arquivo JSON .sig local. A CLI envia o valor da assinatura com o pacote; o dispositivo a verifica nos metadados da atualização.
keywords: [native-update bundle sign, rsa sha256 ota signing, capacitor bundle signature, native-update sig sidecar]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — Assine um pacote com sua chave privada

**`native-update bundle sign <bundlePath> --key <private-key>` assina o ZIP do pacote com RSA-SHA256 e grava a assinatura em um arquivo JSON `.sig` local.** Na implantação, a CLI lê esse arquivo e envia o valor da assinatura junto com o ZIP. O backend registra a assinatura nos metadados da compilação; o dispositivo compara a assinatura recebida na resposta de verificação de atualização com sua chave pública confiável.

O comando opera apenas em arquivos locais e **não faz requisições de rede**.

## Sintaxe {#synopsis}

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## Argumentos {#arguments}

| Argumento | Obrigatório | Descrição |
|---|---|---|
| `<bundlePath>` | Sim | Caminho do ZIP criado por `bundle create`. |

## Opções {#flags}

| Opção | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `-k, --key <path>` | **Sim** | — | Caminho da chave **privada** em PEM (PKCS#8, formato gerado por `keys generate`). |
| `-o, --output <path>` | Não | `<bundlePath>` com `.zip` substituído por `.signed.zip` | Caminho do pacote assinado. O arquivo `.sig` fica ao lado dele. |
| `-h, --help` | — | — | Exibe a ajuda e encerra. |

## Exemplos {#examples}

### Assinar com uma chave privada no local padrão

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

Arquivos criados:

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip` (cópia do pacote original, com o mesmo conteúdo)
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig` (arquivo JSON da assinatura)

### Assinar com um caminho de saída personalizado

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

Cria `./releases/bundle-v1.2.0.zip` e `./releases/bundle-v1.2.0.sig`.

### Assinar em CI

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## Conteúdo do arquivo de assinatura {#what-the-signature-sidecar-contains}

O arquivo `.sig` é um JSON simples, gravado ao lado da cópia assinada do pacote:

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

A assinatura RSA-SHA256 cobre os bytes brutos do ZIP e é codificada em Base64. O arquivo também guarda o checksum do ZIP para que a CLI rejeite uma assinatura antiga ou incompatível antes do envio. O dispositivo não lê o `.sig`: ele recebe a assinatura na resposta de verificação de atualização e verifica o ZIP baixado com a chave pública confiável fornecida pelo aplicativo anfitrião.

## Erros comuns {#common-errors}

| Erro | Causa | Correção |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | Caminho incorreto ou pacote ainda não criado. | Execute `bundle create` e use o caminho exato exibido ao concluir. |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | O caminho informado em `--key` não existe. | Execute `keys generate` ou corrija o caminho. |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | O arquivo não está no formato PEM: pode ser a chave errada, um arquivo binário ou uma incompatibilidade entre PKCS#1 e PKCS#8. | Use uma chave privada PEM PKCS#8 gerada por `keys generate`. |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | Chave privada truncada ou corrompida. | Exporte novamente a chave ou restaure-a do armazenamento de segredos. |
| `Failed to sign bundle: <other>` | Falha do sistema operacional, como permissão negada ou disco cheio. | Examine a mensagem original e corrija a permissão ou libere espaço. |

O código de saída é `1` para esses erros e `0` quando o comando termina com sucesso.

## Saída exibida ao concluir {#what-the-command-prints-on-success}

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI picks up the sibling .sig and uploads its signature value.
```

## Inclua a assinatura nos metadados da compilação {#important-provide-the-signature-in-build-metadata}

Mantenha o `.sig` ao lado do ZIP assinado ao executar `native-update deploy`. A CLI o lê automaticamente ou aceita um caminho explícito em `--signature`. O serviço hospedado armazena o valor da assinatura na compilação e o devolve nos metadados da verificação de atualização. Um backend próprio deve fazer o mesmo; ele não precisa servir um arquivo `.sig` separado. O servidor que [`backend create`](./backend-create.md) gera assina cada envio por conta própria e devolve a assinatura na consulta.

Se a verificação de assinatura for obrigatória e os metadados não tiverem uma assinatura válida, o dispositivo rejeita o pacote.

## Fluxo recomendado {#recommended-workflow}

Depois de assinar, execute [`bundle verify`](./bundle-verify.md) com a chave **pública** correspondente em CI. Isso detecta pares de chaves incompatíveis antes de chegarem ao dispositivo:

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## Observações e limitações {#notes-and-limitations}

- **Algoritmo fixo.** `RSA-SHA256` é o único compatível com a versão 5.x. Chaves RSA de 2.048 e 4.096 bits são aceitas; chaves EC são rejeitadas pela CLI, pelo backend e pelos verificadores web, Android e iOS.
- **Conteúdo inalterado.** O ZIP assinado é uma cópia idêntica, byte por byte, do original (ou o próprio arquivo de entrada se não houver `--output` e os nomes coincidirem). A assinatura é o único artefato novo.
- **Reprodutibilidade.** Assinar o mesmo pacote duas vezes com a mesma chave produz a mesma assinatura (o RSA-SHA256 do Node é determinístico).

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
