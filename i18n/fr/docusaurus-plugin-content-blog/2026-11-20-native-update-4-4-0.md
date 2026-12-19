---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Notes de version 4.4.0 : des correctifs de code Dart pour les applications Flutter depuis la CLI, proposés uniquement au moteur pour lequel ils ont été compilés."
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0 a été publié sur npm le 20 novembre 2026. Ses versions correctives, jusqu’à la 4.4.7, figurent ci-dessous. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [4.4.7] - 2026-12-04

### Corrigé

- Les dépendances peer des plugins Capacitor 8 restent désormais sur la ligne 8.x. Une installation npm neuve de la CLI 4.4.x ne choisit plus de plugins Capacitor 9 et n’échoue plus avant le lancement de la commande (ISSUE-31).

## [4.4.6] - 2026-11-21

### Modifié

- Le README répertorie dans un tableau « Available on » les emplacements de publication de Native Update (npm, site, tableau de bord et documentation) et renvoie à la page de téléchargement. Les liens du guide d’intégration suivent. Aucun changement de code ; `SDK_VERSION` passe à 4.4.6.

## [4.4.5] - 2026-11-20

### Ajouté

- `set()` accepte `applyOn: 'next-start'` : le bundle est préparé pour le prochain démarrage à froid sans interrompre une tâche en cours. `notifyAppReady()` appelé dans le processus qui prépare le bundle ne confirme plus celui qui n’a pas démarré ; son premier démarrage le confirme, et deux démarrages non confirmés provoquent toujours un retour en arrière. Le défaut reste `'now'`. Vérifié sur Android avec Growthify le 20 novembre 2026 : préparation au premier démarrage sans rechargement, exécution et confirmation au deuxième.
- Sur iOS, `next-start` laisse la WebView active intacte. Le rétablissement du bundle au démarrage à froid sur iOS reste à confirmer sur Mac.

## [4.4.4] - 2026-11-20

### Corrigé

- **`deploy --ota-tag` et `ota-tag` lisent le bon `versionName`** (ISSUE-20). La CLI utilisait auparavant la première chaîne `versionName "…"` dans `android/app/build.gradle`, y compris dans un commentaire ou un message d’erreur, ce qui faussait `--min-native` et le tag. Elle lit maintenant une déclaration au début d’une ligne, hors commentaires, suit `versionName appVersionName` jusqu’à `appVersionName = "3.30.0"` et n’accepte qu’un `x.y.z` simple.

## [4.4.3] - 2026-11-20

### Modifié

- **Android journalise la reconstruction depuis un correctif delta** sous la forme `NativeUpdate: Built <bundle> from a <n>-byte patch`. Vérifié sur un téléphone avec le serveur en ligne : correctifs de 33 et 77 Ko pour un bundle de 326 Ko. Si cette ligne manque, le bundle complet a été téléchargé.
- L’exemple React Capacitor appelle maintenant `notifyAppReady()` après `configure()` ; sans cet appel, chaque bundle revenait en arrière après deux démarrages.

## [4.4.2] - 2026-11-20

### Modifié

- **`deploy --ota-tag` et `ota-tag` choisissent seuls la version du tag.** Si `package.json` ne porte pas une version supérieure au `versionName` natif (issu de `android/app/build.gradle` ou de `--native-version`), le tag part du correctif suivant. Une application Web en 1.1.11 avec un binaire en 1.3.0 publie ainsi `1.3.1-nu1`, version à reprendre dans le prochain binaire. La 4.4.1 refusait ce cas. Un `--version` explicite inférieur ou égal à la version native reste refusé.

### Serveur (marqueur `2026.11.20.3`)

- Les envois acceptent les tags OTA tels que `1.16.1-nu2` (50 caractères maximum) ; avant ce marqueur, les envois `--ota-tag` de la 4.4.1 recevaient 422. La tête du canal est choisie avec `version_compare`, ce qui garde une version du store au-dessus de ses tags. Le formulaire d’envoi du tableau de bord les accepte également.

## [4.4.1] - 2026-11-20

Les tags de version OTA permettent de publier un correctif Web sous la forme `<version>-nu<N>`, par exemple `1.16.1-nu2`. L’application peut ainsi indiquer que sa version actuelle vient d’une mise à jour directe et qu’une publication sur le store reste due.

### Ajouté

- **CLI `deploy --ota-tag nu`** publie `<version package.json>-nu<N>`. N compte les versions OTA déjà présentes sur ce canal pour cette version et repart de 1 lorsque la version change. `--min-native` reprend par défaut le `versionName` de `android/app/build.gradle` afin de ne pas livrer un bundle à un ancien binaire dépourvu des plugins nécessaires. Une version non supérieure au `versionName` est refusée avec une indication de correctif à appliquer : `1.16.0-nu1` se classe sous `1.16.0` et n’est donc pas proposé aux appareils en `1.16.0`.
- **CLI `deploy --dry-run`** affiche version, canal et version native minimale sans envoyer de fichier.
- **CLI `ota-tag`** n’affiche que le prochain tag, pour les scripts qui signent localement et doivent inscrire la même version dans `bundle create`.
- **`compareVersions`** est exporté : l’ordre unique du plugin pour les applications qui comparent elles-mêmes les versions.

### Corrigé

- **Un ordre de versions unique partout** (`src/core/version-order.ts`, Android `VersionOrder.kt`). JavaScript comparait les tags de préversion comme du texte : `1.16.1-nu10` passait sous `1.16.1-nu9`, et `checkForUpdate()` pouvait ignorer la dixième mise à jour. Certains assistants découpaient `1.16.1-nu1` aux points et lisaient `1-nu1` comme zéro. Android ignorait le tag ; après un démarrage à froid, un `-nu2` téléchargé pouvait être supprimé comme « pas plus récent » que `-nu1`. Le serveur PHP utilisait déjà `version_compare` correctement.

## [4.4.0] - 2026-11-20

Mises à jour de code Dart pour Flutter. Le plugin Capacitor est inchangé ; cette version apporte la CLI et le protocole nécessaires au SDK Flutter 1.1.0 (`native_update` sur pub.dev).

### Ajouté

- **CLI `bundle flutter-patch <release.apk>`** extrait d’un APK de production un correctif de code Dart (`lib/<abi>/libapp.so`) et écrit à côté les moteurs compatibles (`.runtime-keys`, empreinte SHA-256 de `libflutter.so` de l’APK).
- **CLI `deploy --payload-type dart_aot`** envoie ce correctif. `--runtime-keys` remplace la liste des moteurs ; par défaut, la CLI lit le fichier `.runtime-keys` voisin.

### Serveur (marqueur `2026.11.20.1`)

- Une version peut avoir le type `dart_aot`. Elle n’est proposée qu’à une application Flutter demandant des mises à jour de code et utilisant l’un des moteurs de la version. Un autre moteur reçoit `RUNTIME_MISMATCH` ; aucun autre SDK ne reçoit ce type.

### Vérifié sur un téléphone (serveur en ligne)

- Le correctif se charge au prochain démarrage à froid. Sans confirmation, il est retiré après deux démarrages et n’est plus proposé (`ROLLED_BACK`). Une clé de moteur incorrecte ou une signature falsifiée est refusée. L’installation d’un nouvel APK, même avec les mêmes champs de version, écarte le correctif.
