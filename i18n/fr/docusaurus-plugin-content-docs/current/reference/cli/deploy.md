---
sidebar_position: 10
title: CLI — deploy et commandes distantes
description: "Déployez un bundle depuis la CI ou le terminal avec un jeton d’accès ; listez les applications et les builds, gérez les déploiements et suivez les tâches."
keywords: [native-update deploy, déploiement OTA CI, jeton accès CLI native-update, promotion build, déploiement progressif]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` et commandes distantes

Ces commandes utilisent l’[API publique de gestion](/public-api/overview) avec un jeton d’accès. Elles permettent de publier une version depuis votre CI ou votre terminal.

`bundle create` et `bundle sign`, en revanche, travaillent sur des fichiers locaux sans jeton.

## S’authentifier

Créez un jeton dans le tableau de bord, sous **Access Tokens**, puis définissez :

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

Préférez la variable d’environnement à `--token` : l’option peut apparaître dans l’historique du shell, la liste des processus et les journaux CI.

| Paramètre | Variable | Option | Valeur par défaut |
|---|---|---|---|
| Jeton | `NATIVE_UPDATE_TOKEN` | `-t, --token` | — (obligatoire) |
| Backend | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

Définissez `NATIVE_UPDATE_SERVER` uniquement si vous utilisez votre propre serveur.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

Vous pouvez fournir un **dossier**, que la CLI compresse, ou un `.zip` déjà préparé.

```bash
# Cas courant en CI
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Déploiement progressif avec notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Corrections de bugs"
```

| Option | Valeur par défaut | Description |
|---|---|---|
| `-a, --app <app>` | obligatoire | ID numérique ou UUID `app_id` du tableau de bord, par exemple `550e8400-e29b-41d4-a716-446655440000`. |
| `-v, --version <v>` | version de `./package.json` | SemVer strict, supérieur à la dernière version du canal. |
| `-c, --channel <c>` | `production` | `production`, `staging` ou `development`. |
| `-n, --notes <text>` | — | Notes de version. |
| `-r, --rollout <n>` | 100 | Pourcentage initial du déploiement. |
| `--min-native <v>` | — (avec `--ota-tag` : `versionName` de `android/app/build.gradle`) | Version minimale du binaire natif. |
| `--payload-type <type>` | `web_bundle` | `web_bundle` (Capacitor, React Native), `assets` (fichiers lus par une application Android native ou Flutter), `dart_aot` (correctif Flutter de [`bundle flutter-patch`](./bundle-flutter-patch.md)). |
| `--runtime-keys <keys>` | fichier `.runtime-keys` voisin | Pour `dart_aot` : empreintes de moteur compatibles, séparées par des virgules. |
| `--signature <file>` | fichier `.sig` voisin | Signature détachée de [`bundle sign`](./bundle-sign.md) ; sans elle, le serveur signe avec la clé enregistrée de l’application. |
| `-w, --wait` | désactivé | Attend la publication effective. |
| `--ota-tag <prefix>` | — | Publie `<version>-<prefix><N>` ; voir [Versions OTA](#ota-version-tags). |
| `--native-version <v>` | `versionName` de `android/app/build.gradle` | Version du binaire exécuté sur les appareils, pour `--ota-tag`. |
| `--dry-run` | désactivé | Affiche version, canal et version native minimale sans téléverser. |

### Versions OTA {#ota-version-tags}

`--ota-tag nu` ajoute un compteur à la version de `package.json` : `1.16.1-nu1`, puis `1.16.1-nu2` pour une autre correction de la même version ; après une montée de version, `1.16.2-nu1`. Si l’application affiche `NativeUpdate.current()`, elle peut indiquer qu’une version est arrivée en OTA et qu’une publication dans le store reste à faire.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # affiche 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # affiche seulement le tag
```

Une version étiquetée se classe **avant** la version correspondante (`1.16.1-nu3` < `1.16.1`) : la publication `1.16.1` dans le store remplace ainsi ses versions OTA. La version OTA doit aussi dépasser le `versionName` du binaire exécuté : un appareil en `1.16.0` ne reçoit pas `1.16.0-nu1`.

Sans `--version`, si la version de `package.json` ne dépasse pas celle du binaire, la CLI choisit le correctif suivant (`1.3.0` natif → `1.3.1-nu1`). Une valeur `--version` explicite non conforme est refusée. La version native minimale prend par défaut ce `versionName`, afin d’éviter qu’un bundle appelle un plugin absent d’un ancien binaire. Le serveur doit porter le marqueur `2026.11.20.3` ou plus récent. Si vous signez vous-même, utilisez `ota-tag` pour donner la même version à `bundle create --version` et à `deploy --version`.

### Utiliser `--wait` dans la CI

Les téléversements passent par une file. Sans `--wait`, la commande quitte dès l’**acceptation** du bundle ; une publication échouée pourrait sembler réussie. Avec `--wait`, elle écoute la tâche et quitte avec le code **1** si son traitement échoue.

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

Pour savoir quel jeton vous utilisez et quelles applications il peut gérer, lancez d’abord :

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

La commande ne liste que les applications auxquelles le jeton donne accès.

## `builds`

```bash
# Lister avec des filtres
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promouvoir entre canaux sans recopier le bundle
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Élargir le déploiement
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Suspendre ou reprendre une version
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Supprimer : autorisation builds.delete et --yes requis
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

`delete` exige `--yes`, car la suppression d’un build est définitive.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

Affiche une tâche de téléversement. `--wait` attend sa fin et quitte avec `1` en cas d’échec. C’est utile après un `deploy` exécuté sans `--wait`.

## Codes de sortie

| Code | Signification |
|---|---|
| 0 | Succès |
| 1 | L’API a renvoyé une erreur, la tâche a échoué ou l’entrée a été refusée. |

Les erreurs reprennent le `code` et le `message` de l’API :

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

Un `404 APP_NOT_FOUND` signifie souvent que le jeton n’a pas accès à cette application, plutôt qu’une application inexistante. Vérifiez avec `token info`.
