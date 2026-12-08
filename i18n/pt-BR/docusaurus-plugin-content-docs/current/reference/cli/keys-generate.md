---
sidebar_position: 3
title: keys generate — Gerar par de chaves de assinatura
description: native-update keys generate cria um par RSA-2048 ou RSA-4096 para assinar pacotes com RSA-SHA256. A chave privada recebe chmod 600 e a pública entra na configuração do app.
keywords: [native-update keys generate, chaves de assinatura de pacote ota, rsa 4096 capacitor, chave privada native-update]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — Gerar chaves de assinatura de pacotes

**`native-update keys generate` grava um novo par de chaves RSA no disco para assinar pacotes OTA.** Seu pipeline de build usa a chave privada (com [`bundle sign`](./bundle-sign.md)) para assinar cada versão. A chave pública é incluída no app; o SDK a usa para verificar cada pacote baixado antes da aplicação.

Execute o comando ao configurar o projeto e sempre que precisar girar as chaves (veja “Rotação” abaixo).

## Sintaxe

```bash
npx native-update keys generate [options]
```

## Opções

| Opção | Padrão | Descrição |
|---|---|---|
| `-o, --output <dir>` | `./keys` | Pasta de saída, criada recursivamente se não existir. |
| `-t, --type <type>` | `rsa` | Algoritmo da chave. Somente `rsa` é aceito. |
| `-s, --size <size>` | `2048` | Tamanho do módulo RSA: `2048` ou `4096`. |
| `-h, --help` | — | Mostra a ajuda e encerra. |

## Arquivos gerados

São gravados dois arquivos PEM, ambos com a data Unix em milissegundos no nome para que execuções diferentes não sobrescrevam arquivos anteriores:

| Arquivo | Formato | Permissões | Uso |
|---|---|---|---|
| `private-<timestamp>.pem` | PKCS#8 PEM | `chmod 600` (leitura/gravação somente pelo proprietário) | **Secreto.** Assine pacotes com `bundle sign --key …`. **Nunca inclua no repositório.** |
| `public-<timestamp>.pem` | SPKI PEM | padrão | Público. Inclua em `native-update.config.js` e distribua com o app. |

A CLI aplica `chmod 0o600` automaticamente à chave privada. No Windows, essa chamada não tem efeito; proteja o arquivo com ACLs do NTFS ou guarde-o em um gerenciador de segredos.

## Escolha do algoritmo

| Opção | Quando usar | Compensação |
|---|---|---|
| `rsa --size 4096` | **Recomendado para produção.** A opção convencional mais forte. | Assinaturas de cerca de 512 bytes; assinar é mais lento que com RSA-2048. |
| `rsa --size 2048` | Padrão da biblioteca. Adequado à maioria dos apps. | Um pouco mais rápido; margem menor que RSA-4096 diante de futura criptoanálise. |

Na dúvida, use `rsa --size 4096`. A assinatura é apenas 256 bytes maior que uma RSA-2048, diferença insignificante diante de um pacote JavaScript de vários megabytes.

## Exemplos

### Par padrão RSA de 2048 bits

```bash
npx native-update keys generate
```

Grava `./keys/private-1715450000000.pem` e `./keys/public-1715450000000.pem` (a data varia). A CLI mostra os dois caminhos e uma lista de cuidados de segurança.

### Par RSA de 4096 bits para produção

```bash
npx native-update keys generate --type rsa --size 4096
```

Recomendado para qualquer implantação de produção. A geração leva alguns segundos.

### Par RSA em outra pasta

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Mantenha a chave privada fora do repositório. Ao criar uma versão, aponte `bundle sign --key` para esse arquivo.

## Depois de gerar: instale a chave pública

A CLI mostra uma sugestão de “Próximos passos”. Você precisa fazer duas coisas:

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… paste the contents of public-<timestamp>.pem here …
-----END PUBLIC KEY-----`,
};
```

Se você usou a pasta padrão `./keys` dentro do projeto, adicione a chave privada ao `.gitignore`:

```bash
echo "keys/private-*.pem" >> .gitignore
```

Você escolhe onde guardar a chave privada em produção. Opções comuns são um gerenciador de segredos (1Password, Doppler, AWS Secrets Manager), uma variável de ambiente disponível apenas no CI ou um arquivo criptografado, decifrado pelo CI pouco antes de executar `bundle sign`.

## Erros comuns

| Erro | Causa | Correção |
|---|---|---|
| `RSA key size must be 2048 or 4096` | Foi passado `--size 1024` ou outro valor incompatível com `--type rsa`. | Use `2048` ou `4096`. RSA-1024 está abaixo dos padrões de segurança atuais. |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | Foi passado `--type ec` ou outro algoritmo. | Use `--type rsa`. |
| `Failed to generate keys: EACCES …` | A pasta de saída não permite gravação. | Escolha uma pasta gravável com `--output` ou use `chmod +w` na pasta existente. |

O comando retorna 1 para qualquer um desses erros e 0 caso contrário.

## Rotação

**Não gire as chaves automaticamente em uma rotina sem necessidade.** Dispositivos ativos têm a chave pública atual incluída no binário. Trocar a chave de assinatura invalida todos os pacotes que eles poderiam baixar. Gire as chaves quando:

1. **A chave privada vazar.** Trate o vazamento como incidente de segurança: gere um novo par, publique um novo binário na loja com a nova chave pública e considere que instalações do binário antigo não poderão receber atualizações OTA até serem atualizadas pela loja.
2. **O algoritmo precisar de atualização.** A mesma restrição se aplica: binários antigos não conseguem verificar a nova assinatura. Planeje uma versão pela loja junto com a rotação.

Uma estratégia mais segura seria incluir várias chaves públicas e fazer o SDK aceitar qualquer uma delas. Abra uma solicitação se precisar disso e sua versão do `native-update` ainda não oferecer a opção.

## O que este comando NÃO faz

- Não envia a chave pública para nenhum serviço. Você a instala manualmente em `native-update.config.js`.
- Não valida as chaves depois de gerá-las. Você pode executar `bundle sign` e `bundle verify` com um pacote pequeno para conferir o fluxo completo.
- Não criptografa a chave privada com senha. O arquivo PKCS#8 fica desprotegido; proteja-o no sistema de arquivos.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
