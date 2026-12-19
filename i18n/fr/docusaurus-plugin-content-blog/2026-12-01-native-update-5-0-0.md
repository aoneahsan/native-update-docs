---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Notes de version 5.0.0 : dépendances paires Capacitor 9, AGP 9.4.1 et SDK de compilation 37 sur Android, et iOS 16 au minimum ; l’API publique ne change pas."
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0 a été publié sur npm le 1er décembre 2026. Ses versions correctives, jusqu’à la 5.0.4, figurent ci-dessous. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [5.0.4] - 2026-12-08

### Modifié

- `native-update jobs status --wait` et `deploy --wait` écoutent la tâche au lieu de l’interroger à intervalles fixes. La réponse du service hébergé sur la tâche contient un bloc `live` (Supabase Realtime, le canal propre au compte) ; la CLI le rejoint par le WebSocket intégré de Node, relit la tâche en le rejoignant puis à chaque signal, et s’arrête au plafond de dix minutes, comme avant. Si le serveur n’envoie pas ce bloc, ou si la machine ne peut pas joindre le socket, la CLI relit la tâche à des intervalles qui partent de 2 s et doublent jusqu’à 30 s.
- Les liens du README et du guide d’intégration IA vers la documentation se terminent par une barre oblique, l’adresse que sert le site de documentation, si bien qu’aucun ne passe par une redirection.
- `native-update monitor` lit une seule fois le `/api/stats` d’un backend auto-hébergé, puis s’arrête ; il ne le relit plus toutes les cinq secondes. Un serveur sans cette route reçoit un message qui renvoie au tableau de bord.
- Le serveur de référence de `example-apps/node-express` écoute sur `127.0.0.1`, sauf si `HOST` indique autre chose (il écoutait auparavant sur toutes les interfaces alors que son journal annonçait la boucle locale), compare les clés en temps constant et répond 401 `MISSING_API_KEY` à une clé absente, 401 `API_KEY_INVALID` à une autre clé et 400 `MISSING_DEVICE_ID` à un `X-Device-ID` absent. Les offres de mise à jour portent `payloadType: web_bundle`. Un téléversement refusé ou un corps de requête mal formé reçoit son propre statut et son propre message au lieu d’un `Invalid upload` générique, et un fichier de bundle absent du disque répond 404.

### Corrigé

- `native-update backend create express` crée un serveur qui démarre et répond à la vérification de mise à jour du plugin. Jusqu’à la version 5.0.3, le `server.js` généré importait des fichiers que la commande n’écrivait jamais : `node server.js` s’arrêtait donc avec `ERR_MODULE_NOT_FOUND`, et ses routes renvoyaient des données inventées. La commande écrit désormais le serveur de référence de `example-apps/node-express` avec son `package.json`, son `.env.example`, son `.gitignore` et son README ; `yarn test` échoue quand les deux copies diffèrent (ISSUE-33).

### Retiré

- `backend create firebase` et `backend create vercel` : aucun de ces deux modèles ne répondait à la vérification de mise à jour du plugin. Les deux s’arrêtent désormais avec le code de sortie 1 et renvoient vers `backend create express` ou le service hébergé. `--with-monitoring` et `--with-admin` affichent un avis et ne changent rien ; ils ajoutaient des routes qui renvoyaient des chiffres inventés.

- `dist/esm/web.js` et son fichier de types : une copie inutilisée de l’implémentation web, que rien n’importait. L’implémentation web enregistrée ne change pas.

## [5.0.3] - 2026-12-03

### Corrections

- Une application Android limitée aux mises à jour au premier plan peut définir `nativeUpdateNotificationsEnabled=false` pour construire le plugin sans code de notification ni permissions associées. Les appels de mise à jour en arrière-plan indiquent alors que les notifications doivent être activées. Le comportement par défaut conserve les notifications en arrière-plan.

## [5.0.2] - 2026-12-03

### Corrections

- La CLI utilise un outil ZIP en flux pour créer les bundles, déployer un dossier et produire les correctifs Flutter. La chaîne de dépendances vulnérable d’`archiver` a été supprimée. Les archives conservent les dossiers vides et les noms Unicode, et refusent les liens symboliques.

## [5.0.1] - 2026-12-03

### Corrigé

- Android lit `plugins.NativeUpdate` dans la configuration Capacitor embarquée. Un appel ultérieur à `initialize()` remplace les champs correspondants ; une configuration native incomplète attend l’appel JavaScript.
- Les mises à jour flexibles de Play émettent `appUpdateReady` après le téléchargement. L’installation démarre seulement lorsque l’application appelle `completeFlexibleUpdate()` après le choix de la personne. Cet appel vérifie qu’une mise à jour est téléchargée et signale les échecs.
- La référence distingue les codes d’erreur émis des six valeurs réservées pour compatibilité et aligne la licence, l’historique des versions et les exemples sur le code livré.

## [5.0.0] - 2026-12-01

### Modifié

- Capacitor 9 est désormais exigé comme dépendance pair et le build utilise ses plugins officiels actuels. L’API JavaScript publique, le format OTA signé, le protocole CLI et le contrat serveur restent identiques.
- Le plugin Android passe à AGP 9.4.1, Gradle 9.8.2, compile SDK 37 et min SDK 26. AGP fournit Kotlin ; AndroidX Core utilise maintenant `androidx.core:core` 1.19.1. Les règles R8 destinées aux applications consommatrices restent incluses.
- La cible minimale du plugin iOS est iOS 16 et sa dépendance CocoaPods Capacitor est limitée à la version majeure 9.
- Le même plugin paraît sous `native-update-capacitor` en version 5.0.0. Consultez `docs/MIGRATION.md` pour adapter l’application hôte.
