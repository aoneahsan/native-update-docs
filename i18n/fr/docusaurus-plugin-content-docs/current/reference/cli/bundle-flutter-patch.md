---
sidebar_position: 6
title: bundle flutter-patch — Transformer un APK Flutter en mise à jour du code Dart
description: "La commande native-update bundle flutter-patch extrait le code Dart compilé d’un APK Flutter et crée une archive ZIP avec l’empreinte du moteur, pour les installations Android hors boutique."
keywords: [Native Update flutter-patch, mise à jour code Flutter, dart_aot, libapp.so]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — Transformer un APK Flutter en mise à jour du code

**`native-update bundle flutter-patch <apk>` lit un APK Flutter de production et crée un ZIP contenant son code Dart compilé (`lib/<abi>/libapp.so` pour chaque architecture présente), ainsi qu’un fichier `.runtime-keys` identifiant le moteur Flutter compatible.** Déployez le ZIP avec `--payload-type dart_aot`. Seules les applications utilisant [`native_update` 1.1.0 ou une version ultérieure avec les mises à jour de code activées](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds) peuvent le recevoir ; jamais une installation provenant de Google Play.

La commande lit uniquement des fichiers locaux et n’effectue aucun appel réseau.

## Syntaxe

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| Option | Valeur par défaut | Rôle |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | Emplacement du ZIP ; `<file>.runtime-keys` est créé à côté |
| `--assets <dir>` | — | Inclut aussi les fichiers de ce dossier, lus par l’application avec `NativeUpdate.file()` |

## Exemple

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` lit automatiquement `patch.zip.runtime-keys`. Sans `--signature`, le serveur signe le correctif avec la clé de l’application. Si vous utilisez votre propre clé, exécutez d’abord [`bundle sign`](./bundle-sign.md).

## L’empreinte du moteur

`.runtime-keys` contient le SHA-256 de `libflutter.so` dans l’APK. L’appareil transmet la même empreinte pour le moteur qu’il exécute. Le serveur ne propose le correctif que si elles correspondent. Les autres installations reçoivent `RUNTIME_MISMATCH` et conservent leur code. Compilez le correctif avec la même version de Flutter que l’APK de vos utilisateurs ; après une mise à niveau de Flutter, publiez un nouvel APK avant tout correctif construit avec ce nouveau moteur.
