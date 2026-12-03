---
sidebar_position: 4
title: bundle create — Empacote uma compilação web para OTA
description: native-update bundle create empacota o diretório web compilado em um ZIP versionado e cria um JSON de metadados com checksum SHA-256, canal e notas adicionais.
keywords: [native-update bundle create, ota bundle zip, capacitor live update package, native-update sha256, ota bundle metadata]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — Empacote uma compilação web para OTA

**`native-update bundle create <webDir>` compacta o diretório web compilado (`./dist` ou `./www`) em um arquivo `.zip` versionado e cria ao lado dele um `.json` de metadados com checksum SHA-256.** É a primeira etapa de cada versão: compilar, empacotar, assinar e enviar.

O comando **não acessa a rede**; trabalha somente com arquivos locais. O envio ocorre pelo fluxo escolhido para seu backend, como painel, S3, Drive ou CI.

## Sintaxe {#synopsis}

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

## Argumentos {#arguments}

| Argumento | Obrigatório | Descrição |
|---|---|---|
| `<webDir>` | Sim | Caminho do diretório web compilado. Ele precisa existir, ser um diretório e conter `index.html`. A raiz do projeto é recusada (veja a verificação de segurança). |

## Opções {#flags}

| Opção | Padrão | Descrição |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | Diretório para o ZIP e o JSON. Criado caso não exista. |
| `-v, --version <version>` | Lê `version` do `package.json` mais próximo; se não encontrar, usa a data no formato `YYYY.MM.DD`. | Versão registrada nos metadados. Prefira SemVer. |
| `-c, --channel <channel>` | `production` | Canal da versão: geralmente `production`, `staging`, `beta` ou `canary`. |
| `-m, --metadata <json>` | `{}` | JSON com metadados extras, mesclados aos campos `version`, `channel`, `created`, `platform`, `checksum`, `size` e `filename`. |
| `-h, --help` | — | Exibe a ajuda e encerra. |

## Exemplos {#examples}

### Empacotar o diretório padrão

```bash
npx native-update bundle create ./www
```

Cria `./update-bundles/bundle-<version>-<epoch>.zip` e `./update-bundles/bundle-<version>-<epoch>.json`.

### Informar versão e canal de homologação

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### Acrescentar notas com `--metadata`

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

As chaves informadas entram nos metadados. A CLI sempre substitui os campos reservados (`version`, `channel`, `created`, `platform`, `checksum`, `size`, `filename`), mesmo que você os forneça. Use somente chaves próprias.

### Usar a versão do `package.json` em CI

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

Sem `--version`, a CLI lê a versão do `package.json` do projeto. Se não encontrar uma, usa uma data como `2026.05.11`.

## Conteúdo do pacote {#what-the-bundle-contains}

O ZIP contém todos os arquivos de `<webDir>` na raiz do arquivo compactado. Assim, `<webDir>/index.html` vira `index.html` no ZIP. A compactação usa zlib no nível 9.

O JSON ao lado do ZIP tem este formato, com as chaves de `--metadata` mescladas:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` é o SHA-256 do ZIP em hexadecimal. O SDK o usa durante o download para detectar alterações e evitar trabalho quando o mesmo pacote já está no dispositivo.

## Verificação de segurança: diretórios recusados {#safety-refused-bundle-list}

`bundle create` recusa um diretório que contenha qualquer um destes itens na raiz, pois enviá-los ao dispositivo poderia expor código-fonte ou segredos:

- `node_modules`
- `.git`
- `.env`, `.env.local`, `.env.production`

Se isso acontecer, provavelmente você apontou para a raiz do projeto. Use `./dist`, `./www` ou o diretório de saída da compilação. Essa verificação é intencional e não pode ser desativada.

## Erros comuns {#common-errors}

| Erro | Causa | Correção |
|---|---|---|
| `<webDir> is not a directory` | O caminho aponta para um arquivo ou não existe. | Use o diretório de saída da compilação. |
| `No index.html found in <webDir>` | Não há `index.html` na raiz do diretório. | Configure o empacotador para gerar `index.html` na raiz, não em uma subpasta. |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | O caminho aponta para a raiz do projeto. | Use `./dist` ou `./www`, não `.`. |
| `Invalid JSON in --metadata: <reason>` | O valor de `--metadata` não é JSON válido. | Use aspas duplas para chaves e strings; escape as aspas internas no shell. Valide o JSON antes de executar. |
| `Failed to create bundle: EACCES …` | Permissão restritiva no diretório web ou de saída. | Corrija a permissão ou informe um caminho gravável em `--output`. |

O código de saída é `1` para esses erros e `0` quando o comando termina com sucesso.

## Saída exibida ao concluir {#what-the-command-prints-on-success}

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## Observações {#notes}

- **SHA-256 por fluxo.** O checksum é calculado enquanto o ZIP passa por `crypto.createHash` do Node; mesmo pacotes com mais de 100 MB não precisam ser carregados inteiros na memória.
- **Formato do ID.** `bundle-<version>-<epoch_ms>`; o carimbo em milissegundos distingue pacotes criados rapidamente com a mesma versão.
- **Compilações reproduzíveis.** Dois usos de `bundle create` sobre a mesma árvore produzem checksums **diferentes**: tanto o carimbo `created` quanto a ordem de `archiver` variam. Trate cada pacote como imutável após a criação.
- **Sem deduplicação.** A CLI não verifica se essa versão já foi publicada. Seu backend deve rejeitar combinações repetidas de `version` e `channel`; o serviço hospedado faz isso.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
