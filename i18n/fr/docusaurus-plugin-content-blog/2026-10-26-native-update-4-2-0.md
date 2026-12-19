---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Notes de version 4.2.0 : la vérification des mises à jour signale une suspension liée à la facturation, avec un message que l’application peut afficher."
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 a été publié sur npm le 26 octobre 2026. Ses versions correctives, jusqu’à la 4.2.4, figurent ci-dessous. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [4.2.4] - 2026-11-19

Correctifs natifs Android identifiés et vérifiés sur un téléphone physique. Ils exigent un nouveau binaire, publié sur le store ou installé directement ; un bundle OTA ne peut pas les transporter.

### Corrigé

- **OTA Android ne démarrait pas avec `configure({ config })` sans `maxBundleSize`.** Des champs facultatifs étaient lus avec des accesseurs `org.json` qui échouaient en leur absence. Leur lecture tolère maintenant `null` (ISSUE-14).
- **Un échec de contrôle était interprété comme « aucune mise à jour ».** Le contrôle natif journalise la cause et `checkForUpdate()` rejette `NETWORK_ERROR`, comme sur le Web.
- **`applyUpdate()` ne trouvait pas un bundle téléchargé.** `list()` renvoyait une chaîne au lieu d’un tableau ; le format est corrigé et le bundle n’est plus téléchargé deux fois (ISSUE-15).
- **Le `configure()` du bundle appliqué était refusé comme verrouillé.** Une configuration identique est désormais acceptée ; une modification exige toujours `reset()` (ISSUE-16).
- **Le bundle appliqué disparaissait à chaque démarrage à froid.** Le chemin est stocké là où Capacitor le restaure. Un bundle lié à un ancien binaire est retiré après une mise à jour du store (ISSUE-17).
- **Les anciens bundles restaient indéfiniment.** Après un démarrage sain, seuls restent le bundle actif, sa cible de retour en arrière et un éventuel téléchargement préparé plus récent. `delete({ keepVersions })` ne supprime jamais les bundles actif ou de secours (ISSUE-18).
- **Les résultats d’avis intégrés utilisent les noms typés** `displayed` et `canRequest` sur Android et iOS ; `shown` et `allowed` restent pendant une version mineure (ISSUE-11).

## [4.2.3] - 2026-11-16

### Modifié

- La CLI utilise `commander` 15, sans changement de commandes ou d’options.
- Les bundles sont reconstruits avec Rollup 4.68 sur Node 26.13.1 LTS et les dépendances stables récentes. API inchangée ; le paquet et sa CLI exigent toujours Node 24.16 ou plus récent.

## [4.2.2] - 2026-11-04

### Corrigé

- **« Capacitor plugin "App" already registered » dans chaque application.** Les bundles embarquaient `@capacitor/app` et `@capacitor/device`, enregistrant le plugin une seconde fois. Tous les paquets `@capacitor/*` sont maintenant externes ; les deux paquets cités sont des dépendances pair facultatives. API inchangée.

### Modifié

- `ora` 10 dans la CLI, dépendances stables récentes. Son plancher Node 22 reste sous celui de ce paquet.

## [4.2.1] - 2026-10-30

### Corrigé

- **Builds Android de production avec R8.** Le plugin fournit ses règles R8 aux applications (`consumerProguardFiles`). Un build avec `minifyEnabled true` n’a plus besoin de règles propres. Auparavant, sans services Google Play dans le classpath, le build s’arrêtait sur `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite`, référencée par Play Core Review. Retirez tout `-dontwarn` ajouté dans l’application. API inchangée.

## [4.2.0] - 2026-10-26

### Ajouté

- **Suspension liée à la facturation lors du contrôle.** `checkForUpdate()` et `getLatest()` renvoient `held: true`, la version suspendue et `heldMessage` lorsqu’une version plus récente existe, mais que le service hébergé suspend sa diffusion après dépassement prolongé des limites du compte développeur. `available` reste `false`, donc rien n’est téléchargé ; l’application peut afficher `heldMessage`. Web, Android et iOS. Les serveurs ne renvoyant pas ce champ restent compatibles.
