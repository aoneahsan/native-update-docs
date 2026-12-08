---
sidebar_position: 10
title: CLI — deploy e comandos remotos
description: Publique um pacote pelo CI ou terminal com um token de acesso — deploy, apps list, builds list/promote/rollout/status/delete, jobs status e token info.
keywords: [native-update deploy, publicação ota ci, token de acesso cli native-update, promover build cli, distribuição cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` e os comandos remotos

Esses comandos usam a [API pública de gerenciamento](/public-api/overview) com um token de acesso para publicar uma versão pelo CI ou pelo terminal.

São diferentes de `bundle create` e `bundle sign`, que trabalham com arquivos locais e não exigem token.

## Autenticação

Crie um token no painel → **Access Tokens** e defina:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

Prefira a variável de ambiente a `--token`: a opção pode aparecer no histórico do shell e na lista de processos, que os logs do CI podem capturar.

| Configuração | Variável de ambiente | Opção | Padrão |
|---|---|---|---|
| Token | `NATIVE_UPDATE_TOKEN` | `-t, --token` | — (obrigatório) |
| Backend | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

Defina `NATIVE_UPDATE_SERVER` apenas se você operar seu próprio servidor.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

Passe uma **pasta** para a CLI compactá-la ou um `.zip` já criado.

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| Opção | Padrão | Observações |
|---|---|---|
| `-a, --app <app>` | obrigatório | ID numérico ou UUID `app_id` hospedado, mostrado no painel (por exemplo `550e8400-e29b-41d4-a716-446655440000`) |
| `-v, --version <v>` | versão de `./package.json` | Semver estrito; deve ser mais recente que a versão principal do canal |
| `-c, --channel <c>` | `production` | `production` · `staging` · `development` |
| `-n, --notes <text>` | — | Notas da versão |
| `-r, --rollout <n>` | 100 | Percentual inicial de distribuição |
| `--min-native <v>` | — (com `--ota-tag`: `versionName` em `android/app/build.gradle`) | Versão nativa mínima do app |
| `--payload-type <type>` | `web_bundle` | `web_bundle` (Capacitor, React Native) · `assets` (arquivos lidos por app nativo Android ou Flutter) · `dart_aot` (patch de código Flutter de [`bundle flutter-patch`](./bundle-flutter-patch.md)) |
| `--runtime-keys <keys>` | `.runtime-keys` ao lado | Somente `dart_aot`: hashes de engine compatíveis, separados por vírgula |
| `--signature <file>` | `.sig` ao lado | Assinatura separada gerada por [`bundle sign`](./bundle-sign.md); sem ela, o servidor assina com a chave armazenada do app |
| `-w, --wait` | desativado | Aguarda a versão ficar disponível |
| `--ota-tag <prefix>` | — | Publica como `<version>-<prefix><N>`; veja [Tags de versão OTA](#ota-version-tags) |
| `--native-version <v>` | `versionName` em `android/app/build.gradle` | Versão do binário executado pelos dispositivos, usada com `--ota-tag` |
| `--dry-run` | desativado | Mostra versão, canal e versão nativa mínima; não envia nada |

### Tags de versão OTA {#ota-version-tags}

`--ota-tag nu` publica a versão de `package.json` com um contador: `1.16.1-nu1`, depois `1.16.1-nu2` para a próxima correção da mesma versão e `1.16.2-nu1` quando a versão mudar. Um app que mostra `NativeUpdate.current()` pode informar aos usuários (e à equipe) que a build em execução veio pelo ar e ainda precisa de uma versão pela loja.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

Uma tag é ordenada **abaixo** de sua versão base (`1.16.1-nu3` < `1.16.1`), portanto a publicação da 1.16.1 pela loja substitui todas as suas builds OTA. Por isso, a versão também deve ser maior que o `versionName` executado pelos dispositivos: um telefone com `1.16.0` nunca recebe `1.16.0-nu1`. Sem `--version`, se a versão de `package.json` não for maior, a CLI usa o próximo patch do `versionName` (nativo `1.3.0` → `1.3.1-nu1`, a versão da próxima publicação pela loja); um `--version` explícito é recusado. A versão nativa mínima usa esse `versionName` por padrão, impedindo que um pacote chegue a um binário antigo sem um plugin chamado pelo código. O envio de tags exige marcador de servidor `2026.11.20.3` ou posterior. Use `ota-tag` ao assinar pacotes por conta própria para que `bundle create --version` e `deploy --version` recebam a mesma tag.

### Use sempre `--wait` no CI

Os envios entram em fila. Sem `--wait`, o comando termina quando o pacote é *aceito*; uma publicação com falha pareceria uma build bem-sucedida. Com `--wait`, a CLI escuta o trabalho e retorna **1** se o processamento falhar.

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

Quem sou eu e quais apps posso gerenciar? Execute primeiro se receber um 404.

```bash
npx native-update token info
```

```
E2E CLI token
  Server:      https://nativeupdatebe.aoneahsan.com
  Permissions: manage
  Expires:     never

Apps this token can manage:
  ID  APP ID            NAME
  12  550e8400-e29b-41d4-a716-446655440000   Example
```

## `apps list`

```bash
npx native-update apps list
```

Lista somente os apps incluídos no escopo do token.

## `builds`

```bash
# List (filterable)
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promote between channels (zero-copy)
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Ramp a rollout
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Stop a bad release, or bring it back
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Delete — needs a token with builds.delete, and --yes
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

`delete` recusa a ação sem `--yes`, porque excluir uma build é permanente.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

Mostra o trabalho de um envio. `--wait` aguarda o término e retorna 1 em caso de falha. Útil quando `deploy` foi executado sem `--wait`.

## Códigos de saída

| Código | Significado |
|---|---|
| 0 | Sucesso |
| 1 | A API retornou um erro, o trabalho falhou ou a entrada foi recusada |

Os erros mostram `code` e `message` da própria API, com orientação para correção:

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

Um `404 APP_NOT_FOUND` geralmente indica que o token não tem acesso àquele app, não que o app esteja ausente. Confira `token info`.
