---
title: Historique des versions
description: "Historique des versions du plugin native-update."
sidebar_position: 10
mdx:
  format: md
---

Ce fichier retrace les changements notables du projet. Il suit le format [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) et le projet applique le [versionnement sémantique](https://semver.org/spec/v2.0.0.html).

Les entrées marquées « brouillon de développement » n’ont jamais été publiées sur npm. Les dates des versions publiées suivent le registre npm ; celles de 1.0.6, 1.0.7 et 1.4.0 ont été corrigées.

## [Non publié]

- Les applications de bureau et les extensions de navigateur ont leur propre paquet, [`native-update-client`](https://www.npmjs.com/package/native-update-client) (première version : 1.0.0, 2026-12-31). `native-update/update-floor` reste tel quel.

## [5.3.0] - 2026-12-31

### Ajouté

- **`opensLeft` dans l’état de la version minimale :** combien de fois l’application s’ouvrira encore avant d’être bloquée, prêt à afficher. Il vaut `null` en mode observe, qui ne bloque jamais, et pour les extensions. `startsLeft` ne change pas ; son dernier démarrage est celui qui bloque, si bien que les applications qui l’affichaient promettaient une ouverture de trop.
- **`extensionUpdateNow` et `tauriUpdateNow` acceptent votre propre page de boutique ou de téléchargement** en troisième argument. Elle s’ouvre quand le serveur n’a pas de lien vers la boutique.
- **`native-update floor check-policy [folder]`** vérifie que la balise Content-Security-Policy de l’application compilée laisse la vérification de la version minimale joindre le serveur.

### Corrigé

- Dans une extension, Update Now ne faisait rien si le serveur n’avait pas de lien vers la boutique, et le mode block pouvait laisser les gens sans issue. Passez la page de votre extension en troisième argument.

## [5.2.5] - 2026-12-25

### Modifié

- **Native Update a son propre domaine.** Le tableau de bord est sur `nativeupdate.com`, la documentation sur `docs.nativeupdate.com` et l’API sur `https://api.nativeupdate.com/api`. La CLI utilise la nouvelle adresse de l’API par défaut.
- Les applications déjà installées n’ont besoin de rien : l’ancienne adresse de l’API, `nativeupdatebe.aoneahsan.com`, répond toujours à chaque appel. Mettez la nouvelle dans `serverUrl` lors de votre prochaine version.
- Si la CLI pointe vers l’ancienne adresse, elle écrit sur stderr une ligne qui donne la nouvelle. Sa sortie sur stdout est la même.

## [5.2.4] - 2026-12-22

### Modifié

- Changement interne uniquement : les plus gros fichiers source sont découpés en fichiers plus petits. L’API publique, les événements, les codes d’erreur et le comportement natif sont inchangés.
- Android : AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 et Gson 2.15.0. Votre application n’a pas besoin d’une nouvelle version du SDK ou de Gradle.

## [5.2.3] - 2026-12-22

### Ajouté

- **Des projets d’exemple prêts à lancer.** Une application Capacitor et le serveur Express qui lui fournit ses mises à jour sont publics sur [native-update-examples](https://github.com/aoneahsan/native-update-examples). Le lien du dépôt sur npm y mène désormais.
- La section Licence du README précise ce que couvre l’offre gratuite : toutes les fonctionnalités, 30 applications et 5 000 utilisateurs actifs par mois.

### Modifié

- Compilé avec Rollup 5. Les points d’entrée et l’API du paquet sont les mêmes qu’en 5.2.2.

## [5.2.2] - 2026-12-22

### Corrigé

- **Web : `checkForUpdate()` ne lève plus d’erreur lors d’une première visite.** Un navigateur où rien n’est encore installé reçoit une réponse au lieu d’une erreur.
- **Une URL de téléchargement refusée par le plugin est signalée comme refusée,** avec son propre code d’erreur, et non comme une panne réseau.
- **L’installation par Swift Package Manager fonctionne de nouveau.** Dans 5.2.0 et 5.2.1, `Package.swift` pointait vers le dossier de notre application d’exemple ; il pointe de nouveau vers le plugin.

### Ajouté

- **`native-update deploy --platform android|ios|all`.** Une même application Native Update peut désormais contenir un bundle distinct pour chaque plateforme, ce qu’exigent les bundles Hermes de React Native. La valeur par défaut reste `all`.

### Sécurité

- Le service derrière le plugin a reçu une série de correctifs le 2026-12-20 : les adresses de webhook IPv6 tunnelisées sont refusées, la suppression du compte et le téléchargement des keystores exigent une connexion récente, et un autre compte ne peut plus savoir quels identifiants d’application existent. Rien à changer dans votre application.

## [5.2.1] - 2026-12-19

### Corrigé

- **iOS : les vérifications en arrière-plan fonctionnent après un redémarrage de l’application par iOS.** Les réglages, l’URL du serveur et la clé sont conservés sur l’appareil : une vérification n’a plus besoin que le code web s’exécute d’abord. Ajoutez `NativeUpdateBackgroundTask.register()` à votre AppDelegate.
- **iOS et Android : une version annulée par un retour arrière n’est plus proposée à cet appareil.** Un build corrigé est proposé comme d’habitude.
- **iOS : le mode d’arrière-plan est `fetch`.** Les guides précédents citaient un mode qui n’existe pas chez Apple. Vérifiez votre `Info.plist`.

## [5.2.0] - 2026-12-18

### Ajouté

- **Les mises à jour en direct sur iOS ont été refaites et éprouvées** sur le simulateur iPhone 17 (iOS 26). Elles suivent les mêmes règles que sur Android. Un bundle signé s’applique et survit à un démarrage à froid, et le bundle actif est servi avant le chargement de la première page : les fichiers intégrés n’apparaissent donc jamais furtivement. Deux démarrages à froid non confirmés provoquent un retour arrière, un échec d’intégrité le provoque immédiatement, un nouveau build de l’App Store retire les anciens bundles, et `notifyAppReady()` supprime tout sauf le bundle actif et sa cible de retour arrière. Les bundles passent dans Application Support, hors sauvegarde ; ceux de la version 5.1.0 et des précédentes sont migrés au premier démarrage.
- **Swift Package Manager.** Le package contient un `Package.swift`, que `npx cap add ios` utilise avec Capacitor 9. CocoaPods (`NativeUpdate.podspec`) fonctionne toujours.
- **Manifeste de confidentialité.** Le plugin iOS déclare son utilisation d’UserDefaults et des horodatages de fichiers (`PrivacyInfo.xcprivacy`), comme l’exige App Store Connect.
- **SDK iOS natif.** `NativeUpdateSDK` 1.4.0, un package Swift publié depuis son propre dépôt public ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)), apporte aux applications Swift natives les mises à jour signées des ressources, les correctifs delta et la version minimale (`sdk/ios/README.md`). React Native (`native-update-react-native` 1.4.0) fonctionne désormais sur iOS avec le même noyau Swift.

### Modifié

- Sur iOS, `configure()` avec les mêmes réglages après une application aboutit au lieu d’être refusé, comme sur Android, si bien que le code de démarrage du nouveau bundle s’exécute. Une configuration différente reste refusée jusqu’à `reset()`.
- Sur iOS, `requestReview()` utilise `AppStore.requestReview(in:)` et répond `shown`/`displayed` et `allowed`/`canRequest`, les mêmes clés que sur Android.
- Sur iOS, `getAppUpdateInfo()` répond `updateAvailable: false` quand l’application ne figure pas dans la boutique du pays de l’appareil, au lieu d’échouer. `openAppStore()` n’accepte qu’un identifiant App Store numérique et ouvre directement `apps.apple.com`.
- Les vérifications en arrière-plan sur iOS ne sont enregistrées que si l’`Info.plist` de l’application autorise l’identifiant de la tâche : une entrée manquante ne fait plus planter l’application au lancement.

### Corrigé

- Les erreurs iOS parviennent désormais à JavaScript avec les bons `code` et `message`. Auparavant, les deux étaient intervertis dans les appels de mise à jour de l’App Store.
- Sur iOS, `getLatest()` est rejeté avec `NETWORK_ERROR` quand le serveur est injoignable, comme sur Android (ISSUE-14).

## [5.1.0] - 2026-12-14

### Ajouté

- La version minimale (couche 3 du flux de mise à jour) : la version la plus ancienne que chaque plateforme d’une application accepte encore, définie sur le serveur par application et par plateforme (Android, iOS, ordinateur, extension). `checkUpdateFloor({ trigger })` la lit après le premier affichage à chaque démarrage à froid et au retour dans l’application, uniquement en ligne et jamais sur une minuterie. Sous la version minimale, le plugin lance la mise à jour immédiate de Play dans l’application (Android) ainsi qu’une vérification et une application OTA par le chemin vérifié habituel, attend jusqu’à 10 minutes à la première exécution, puis signale un `notice` avec le nombre de démarrages restants. Une fois la mise à jour obligatoire, le mode `observe` conserve l’avis et le mode `block` signale `block`, que l’application affiche en plein écran avec une seule action, « Mettre à jour ». Une application web reçoit toujours `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` et l’événement `updateFloorChanged`. `updateFloorNow()` ouvre la page de l’application dans le store (l’application Play ou App Store quand le lien est le leur).
- Quand la mise à jour devient obligatoire, l’appareil envoie un seul rapport d’appareil en retard : ses 50 dernières tentatives de mise à jour avec codes de résultat et durées, le plugin, le système et le modèle d’appareil, le type de réseau, les versions installée et minimale, et un identifiant d’installation aléatoire. Une fois à jour, il envoie un seul signal de rétablissement. Aucun des deux ne contient de données personnelles.
- `native-update/update-floor` : le même client sans Capacitor, pour une fenêtre Tauri ou une extension de navigateur, avec `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` et `tauriUpdateStep` (les extensions comptent des jours, 7 par défaut, au lieu des démarrages). La fonction pure `decideFloor()` est exportée pour d’autres environnements d’exécution.
- `native-update floor get <app>` et `native-update floor set <app> --platform <platform>` lisent et modifient la version minimale d’une application par l’API de gestion. Les réglages omis gardent leur valeur ; une nouvelle version minimale reçoit son code de version suggéré.
- La version minimale nécessite la version du backend qui sert `/v1/update-floor`. Avec un serveur plus ancien, chaque vérification répond `allow` : rien ne change pour une application tant qu’aucune version minimale n’est définie.

### Obsolète

- native-update 4.x (Capacitor 8) ne reçoit que des correctifs de sécurité, jusqu’au 14 février 2027. Il n’y aura plus de version ensuite ; utilisez native-update 5 avec Capacitor 9.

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

## [4.3.0] - 2026-11-19

Le protocole de mise à jour identifie désormais le SDK appelant. Il prépare les SDK Android natif, Flutter et React Native qui partagent cette licence et ce backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Ajouté

- **Chaque contrôle transmet `X-Client-Sdk: capacitor` et `X-Sdk-Version`**, sur Web, Android et iOS. Le serveur ne propose alors que les versions utilisables par ce plugin.
- **`payloadType` dans la réponse de contrôle** ; une application Capacitor ne reçoit que `web_bundle`.
- **CLI `deploy --payload-type <web_bundle|assets>`** avec `web_bundle` par défaut, et champ `payload_type` équivalent dans l’API de gestion (OpenAPI 1.2.0).

### Serveur

- Les versions portent un `payload_type`. Un bundle `assets` n’est jamais proposé à Capacitor ou React Native ; un `web_bundle` n’est jamais proposé aux SDK Android, Flutter ou iOS natifs (`PAYLOAD_NOT_SUPPORTED`). Un client antérieur à cet en-tête est traité comme Capacitor et continue de recevoir ses bundles Web.
- La fiche de l’appareil conserve le SDK déclaré et sa version.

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

## [4.1.2] - 2026-10-26

### Modifié

- **Licence.** Depuis cette version, le paquet relève de la licence Native Update (`LICENSE`) : installation et utilisation gratuites dans les applications créées, avec un compte Native Update ou un serveur personnel respectant le contrat documenté, mais redistribution autonome interdite. Les versions antérieures restent sous la licence MIT qui les accompagnait. Native Update est un service hébergé, pas un projet open source.
- Le README et le guide d’intégration ne présentent plus un backend Laravel auto-hébergeable ; les deux options prises en charge sont le service hébergé ou votre serveur respectant le contrat. Aucun changement de code ou d’API.

## [4.1.1] - 2026-10-21

### Modifié

- Actualisation des dépendances Capacitor 8, CLI, build, lint et tests sans modifier l’API publique. TypeScript reste sur la ligne 6.0 retenue par les projets.
- Actualisation de Chalk et Express dans la CLI intégrée ; vérification des points d’entrée ESM et CommonJS et de l’aide CLI depuis l’archive de publication candidate.

## [4.1.0] - 2026-09-05

### Corrigé

- **Les bundles signés localement peuvent enfin être envoyés (ISSUE-08).** `builds.signature` existait et `/v1/updates/check` le transmettait, mais aucune validation d’envoi n’acceptait de signature. `native-update bundle sign` créait donc un `.sig` détaché inutilisable par le serveur ; les versions arrivaient avec `signature: null` et les appareils exigeant `requireSignature: true` les refusaient. `POST /apps/{app}/builds` accepte maintenant `signature` sur le tableau de bord et l’API publique, la stocke et la transmet lors du contrôle.

### Ajouté

- `native-update deploy --signature <file>` et détection automatique du `.sig` voisin écrit par `bundle sign` : le parcours de signature locale fonctionne de bout en bout.
- `bundle sign` inscrit `bundleSha256` dans le `.sig` ; `deploy` refuse une signature dont l’empreinte ne couvre pas le bundle envoyé. Le serveur ne possède pas la clé publique du client et ne peut pas détecter cet écart lui-même.

### Notes

- Une signature fournie par l’appelant **prime sur la signature du serveur** et n’est jamais remplacée silencieusement. Sinon, les appareils utilisant la clé publique du client refuseraient une version que le serveur croit saine.
- Le serveur ne vérifie volontairement **pas** cette signature ; l’appareil la vérifie contre la clé publique intégrée au binaire et refuse le bundle en cas d’échec.

## [4.0.2] - 2026-08-06

### Corrigé

- Le contrôle ne propose plus de bundle actif dont la version est égale ou inférieure à celle de l’appareil. L’assistant TypeScript public applique aussi cette règle.
- Tant que les assets Web d’origine sont actifs, `current()` renvoie le `versionName` du binaire Android ; un nouveau binaire du store n’est plus confondu avec `1.0.0`.

### Déploiement backend nécessaire

- Déployer la protection contre la rétrogradation et vérifier que `/api/version` renvoie `2026.08.06.2`.

## [4.0.1] - 2026-08-05

### Corrigé

- L’état d’installation Yarn imbriqué est exclu de l’archive npm ; métadonnées `bin` et dépôt explicites. Code d’exécution identique à 4.0.0.

## [4.0.0] - 2026-08-05

### Ajouté

- **Livraison de correctifs delta réels.** Le backend produit des correctifs déterministes `NUDELTA/1` de copie et de données littérales à partir des trois dernières versions actives compatibles. Il ne conserve que ceux dont la taille est inférieure à 85 % de l’archive cible et les annonce dans la réponse de contrôle. Web, Android et iOS vérifient les empreintes du correctif et de la source, les bornes des opérations, la taille et l’empreinte finales. Tout échec ramène au bundle complet signé.
- Des contrôles GitHub Actions avaient été ajoutés pour plugin, site, backend Laravel, Android, iOS, CLI, exemples, dépendances, archive de publication et absence de source maps.
- Tests TypeScript ciblés pour les correctifs et tests Laravel de reconstruction et de téléchargements signés : 426 tests backend réussis (1 253 assertions), plus 83 tests du plugin Android à cette publication.

### Modifié

- Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, SDK Android de compilation/cible 36, Gradle 8.14.5 et dépendances prises en charge actuelles exigés dans les unités du monorepo.
- Protocole et vérificateurs unifiés sur `RSA-SHA256` (RSASSA-PKCS1-v1_5 avec SHA-256), comme le signataire backend. Les affirmations erronées de repli RSA-PSS/ECDSA sont retirées.
- Configuration immuable après initialisation. `setUpdateUrl()` reste une méthode obsolète sans effet ; un changement exige `reset()` puis `initialize()` ou `configure()`.
- Sur Android, la configuration sensible utilise une clé AES-256-GCM non exportable dans Android Keystore plutôt qu’EncryptedSharedPreferences, désormais obsolète. Sur iOS, les entrées Keychain sont limitées à l’appareil.
- Les routes d’affichage des secrets récupérables exigent POST, sont limitées en fréquence, auditées et portent des en-têtes `no-store`. Le remplacement du keystore vérifie le ZIP et envoie le nouvel objet privé avant d’effacer l’ancien.

### Corrigé

- Écarts dans les arguments et réponses du pont natif, méthodes iOS manquantes, doubles résolutions d’initialisation, assistants de tâches de fond défectueux, fausses réponses de workers, suivi des annulations, suppression du ZIP signé au démarrage et incohérences des contrôles HTTPS, hôte et chemin.
- Les changements de formule d’abonnement PayPal utilisent désormais l’opération `revise` prise en charge par le fournisseur.
- Les exemples publiés et extraits marketing utilisent le vrai nom du paquet, la configuration v4, les champs du manifeste signé, l’assistant de téléchargement delta et les API Capacitor 8.

### Déploiement backend nécessaire

- Appliquer `2026_08_05_000001_create_delta_patches_table.php`, reconstruire les caches Laravel, redémarrer PHP-FPM si OPcache le demande, puis vérifier `/api/version = 2026.08.05.1`.

## [3.4.2] - 2026-07-25

### Corrigé

- 🔴 **Les builds Android de production échouaient chez tous les consommateurs.** `android/build.gradle` appelait `getDefaultProguardFile('proguard-android.txt')`, refusé par l’AGP actuel à cause de `-dontoptimize`. Cet appel est évalué dès la configuration : même `minifyEnabled false` ne sauvait pas `processReleaseManifest` ou `bundleRelease`. Le fichier est remplacé par `proguard-android-optimize.txt`, comme dans les autres plugins Capacitor. Les consommateurs peuvent retirer leur correctif Yarn local.

### Modifié

- **README réécrit selon le modèle du paquet** et renommé `Readme.md` → `README.md`. L’ancien avait 24 sections sans ancres, pas de sommaire, un bloc d’audit interne et des liens relatifs cassés sur npm. Ajout de sections Limites, Historique et Mots-clés ; liens absolus vérifiés.
- Ajout de `funding` et description raccourcie pour correspondre à la promesse du README.
- **Suppression de `.npmignore`**, inactif face à la liste `files` et contradictoire avec elle sur `CHANGELOG.md`. Les archives produites avant et après contenaient les mêmes 136 fichiers.

## [3.4.1] - 2026-07-25

### Corrigé

- 🔴 **`require('native-update')` renvoyait un objet vide.** Les utilisateurs CommonJS obtenaient `{}` sans erreur, alors que ESM exposait 28 exports. `"type": "module"` faisait traiter `dist/plugin.cjs.js` comme ESM malgré son contenu CommonJS. L’archive est maintenant `dist/plugin.cjs` ; `main` et `exports["."].require` suivent. Avec les mêmes octets, `.cjs` donnait 28 exports et `.cjs.js` zéro ; `dist/plugin.esm.js` reste ESM.
- **`repository` pointait vers le site de documentation** au lieu du dépôt Git. Il vaut désormais `git+https://github.com/aoneahsan/native-update.git` avec `"type": "git"`.
- **`cli/CLAUDE.md` et `cli/AGENTS.md` figuraient dans l’archive npm.** La liste `files` incluait tout `cli/` ; les exclusions `!**/CLAUDE.md` et `!**/AGENTS.md` les retirent. L’archive passe de 138 à 136 fichiers, sans perdre d’artefact utile.

Le comportement ESM n’a pas changé.

## [3.4.0] - 2026-07-23

### Ajouté

- **Cycle de vie complet des applications par l’API publique de gestion.** `/api/public/v1` crée, modifie et supprime les applications ; gère les clés API (liste, création, rotation, affichage, restrictions, révocation, retrait, suppression), la clé de signature (clé publique et empreinte, création, rotation) et une sauvegarde privée de keystore ZIP de 10 Mo maximum. La clé privée de signature ne quitte pas le serveur et le ZIP n’est renvoyé qu’en flux API. CI ou un agent peut gérer l’application sans tableau de bord. Spécification [OpenAPI](https://docs.nativeupdate.com/openapi/public-api.json) v1.1.0 ; miroir Markdown brut sous `/raw/*.md` et manifeste `/raw/manifest.json`.
- **Portée `all_apps`** : un jeton couvre toutes les applications présentes et futures. Une création par jeton limité est automatiquement ajoutée à sa portée. `GET /token` expose `all_apps`.
- **Deux permissions de suppression facultatives** : `apps.delete` et `keys.delete`, en plus de `builds.delete`, désactivées par défaut. Sans permission correspondante, la réponse est `403 TOKEN_PERMISSION_DENIED`. Les jetons d’accès restent gérés dans le tableau de bord uniquement.
- **Commandes de version** : `mandatory` à l’envoi ou à l’édition ; protection `BUILD_NOT_READY` contre une activation avant la fin du traitement ; suspension ou reprise par `enabled`, avec pourcentage de diffusion et `0` pour arrêter.
- **Nouvelles commandes CLI** : `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate`, `apps keystore upload|info|download|delete`. Authentification par `NATIVE_UPDATE_TOKEN`.

### Backend

- Déploiement nécessaire : contrôleurs et routes de l’API publique pour applications, clés et keystore ; migrations de sauvegarde et de `all_apps` ; relance du seeder de permissions `apps.delete` et `keys.delete`. 423 tests PHPUnit réussis à cette publication.

## [3.3.1] - 2026-07-16

### Modifié

- Le README explique l’API publique de gestion et les commandes CLI `deploy` et de publication ajoutées en 3.3.0.

### Corrigé

- Dans le tableau de bord, le formulaire de jeton plaçait un `<Badge>` de type bloc dans un `<p>`, que le navigateur fermait automatiquement. Le DOM mal formé a été constaté dans la page alors que typecheck, lint et build passaient.

## [3.3.0] - 2026-07-16

### Ajouté

- **API publique de gestion.** Applications et versions se gèrent par HTTP sur `https://api.nativeupdate.com/api/public/v1` : lister, envoyer, publier, promouvoir entre canaux, ajuster un déploiement et supprimer. [Spécification OpenAPI](https://docs.nativeupdate.com/openapi/public-api.json).
- **Jetons d’accès `nu_pat_…`**, créés dans **Access Tokens** du tableau de bord. Ils ne donnent accès qu’aux applications choisies ; une application hors portée renvoie 404 afin de ne pas révéler son existence. La permission implicite `manage` couvre lecture, envoi, publication, promotion et diffusion ; `builds.delete` est facultative et désactivée par défaut. Le jeton peut être recopié ou renouvelé depuis le tableau de bord ; l’ancien secret cesse immédiatement de fonctionner. Il est distinct des clés `nu_app_…` du plugin et ne doit pas être utilisé dans un navigateur. L’API publique de gestion n’envoie pas d’en-têtes CORS.
- **Envois asynchrones** : `POST /apps/{app}/builds` renvoie 202 avec `job_id` et `status_url`. La version n’est visible par les appareils qu’à l’état `active`, après `GET /jobs/{jobId}` terminé. En cas d’échec, la tâche porte `error`, la version ne devient pas publique et le propriétaire reçoit un courriel.
- **Commandes CLI** : `native-update deploy <webDirOrZip> --app <app> [--wait]` crée éventuellement un ZIP, l’envoie et attend la publication avec `--wait` ; un échec produit un code de sortie non nul. Ajout de `token info`, `apps list`, `builds list|promote|rollout|status|delete` et `jobs status`. `NATIVE_UPDATE_TOKEN` est recommandé ; `--token` peut apparaître dans les journaux. `NATIVE_UPDATE_SERVER` vise les serveurs personnels.

### Modifié

- Les contrôles de versions identiques et monotones, le stockage direct ou asynchrone et la promotion sans copie passent dans `BuildUploadService`, partagé entre tableau de bord et API publique, sans changement de comportement du tableau de bord.

### Backend

- Déploiement nécessaire : migrations `access_tokens`/`access_token_app` et `api_jobs`, puis relance de `RolesPermissionsSeeder` pour `access-tokens.manage`.

## [3.2.0] - 2026-07-14

### Ajouté

- **Restrictions client des clés API `nu_app_…`.** Dans **Apps → API Keys → Restrictions**, une clé peut être limitée aux origines Web (URL exacte ou joker `https://*.example.com`), aux applications Android (nom de paquet et empreinte SHA-256/SHA-1 du certificat) et aux applications iOS (identifiant de bundle). L’API de contrôle des appareils permet les appels du navigateur avec CORS ; le serveur applique la restriction par clé. Un client hors navigateur peut toutefois falsifier `Origin`.
- Sans restriction, une clé continue de fonctionner de partout. Un client ne répondant pas aux restrictions reçoit `403 API_KEY_RESTRICTED`, sans divulgation de la liste autorisée.
- **`LiveUpdate.getAppIdentity()`** renvoie l’identité client : `applicationId` et empreintes du certificat sur Android, identifiant du bundle sur iOS, ou `{ platform: 'web' }` sur le Web. Les contrôles natifs ajoutent automatiquement les en-têtes `X-Android-*` ou `X-Ios-*` ; pour une requête personnelle, ajoutez-les vous-même.

### Notes

- Les restrictions Android/iOS nécessitent un binaire avec **native-update ≥ 3.2.0**. Les versions précédentes n’envoient pas d’en-têtes d’identité et seront refusées ; les restrictions Web fonctionnent avec toutes les versions.
- Les en-têtes d’identité natifs sont **déclarés par le client** : ils limitent les réutilisations ordinaires et les abus de quota, mais un adversaire peut les reproduire. Le navigateur contrôle son propre en-tête `Origin`, sans authentifier les clients hors navigateur.

## [3.1.5] - 2026-07-14

### Modifié

- Le lien npm `repository` pointait alors vers le site public de documentation plutôt que vers le dépôt privé inaccessible aux visiteurs. Publication limitée aux métadonnées, sans changement de code, d’API ou d’exécution.

## [3.1.4] - 2026-07-14

### Corrigé

- **La CLI `bundle create --version <v>` fonctionne.** L’option `--version` était interceptée par l’option globale de commander et la commande affichait la version de la CLI sans créer le bundle. `enablePositionalOptions()` sur le programme et ses commandes parentes achemine maintenant les options vers la sous-commande. `-v` et `native-update --version` restent inchangés.
- **`bundle create` ne plante plus à l’importation d’`archiver`.** La v8 est ESM à exports nommés. L’intégration utilise `import { ZipArchive }` et `new ZipArchive({ zlib: { level: 9 } })`, en conservant `.pipe()`/`.directory()`/`.finalize()`.

## [3.1.3] - 2026-07-14

### Corrigé

- **[CRITIQUE] Les contrôles Android et iOS utilisent le vrai contrat réseau.** Ils appelaient auparavant `{serverUrl}/check`, route absente, sans authentification, et annonçaient donc souvent « à jour » indéfiniment. Ils appellent maintenant `GET {serverUrl}/v1/updates/check?channel=…` avec `X-API-Key`, `X-Device-ID` (UUID stable par installation), `X-Current-Version` (bundle actif), `X-Platform` et `X-App-Version` (binaire), puis lisent `version`, `downloadUrl`, `checksum`, `signature`, `size`, `mandatory` et `releaseNotes`. Android n’envoie plus `1.0.0` en dur.
- **`initialize(PluginInitConfig)` à plat configure aussi les couches natives.** Celles-ci n’acceptaient que `{ config: {...} }`, si bien que `serverUrl` et `apiKey` ne leur parvenaient pas. Les formes à plat, enveloppée et `UpdateConfig` imbriquée sont normalisées.
- **`configure({ liveUpdate })` peut transmettre la clé API** avec `LiveUpdateConfig.apiKey`.
- **`getLatest()` Web** interroge désormais `/v1/updates/check` au lieu de renvoyer toujours `{available:false}`.
- **`@capacitor/filesystem` et `@capacitor/preferences` sont des dépendances pair**, car le chemin Web les importe réellement.
- **`INVALID_API_KEY_FORMAT`** indique maintenant de créer une clé `nu_app_…` dans le tableau de bord.

### Ajouté

- **Gestion des clés API dans le tableau de bord** : création (trois clés actives au maximum), rotation avec invalidation immédiate, suppression et affichage du secret. Les clés nouvelles sont chiffrées au repos en plus de leur empreinte de recherche ; les anciennes doivent être renouvelées pour être affichables. Limites fondées sur un historique en base : une création par heure, une rotation par heure et par clé, plafonds de 10 actions en 30 jours et 20 en 180 jours, avec 429 et délai de relance. La page de configuration fournit de vrais extraits avec identifiant, clé et URL backend.

### Modifié

- La règle `serverUrl` est documentée partout : `https://api.nativeupdate.com/api`, auquel le plugin ajoute `/v1/updates/check`. Les anciens exemples et hôtes ont été corrigés.
- L’exemple node-express suit le contrat réel : `X-API-Key`, noms de champs, SHA-256 à l’envoi et comparaison semver.
- La documentation principale a été transférée sur [docs.nativeupdate.com](https://docs.nativeupdate.com), alors publiée avec Docusaurus sur GitHub Pages ; les anciennes URL `nativeupdate.com/docs/*` redirigent vers les pages équivalentes.
- L’archive npm est passée de 321 à 134 fichiers : seules certaines pages publiques y figurent.
- Les guides en double ont été retirés au profit du site. Les documents conservés utilisent la configuration `configure` imbriquée, `SyncResult.status`, `canRequestReview().canRequest`, les vrais événements et la bonne route de contrôle.
- L’exemple React Capacitor a retiré des options inactives et le bloc Firebase `analytics` supprimé du SDK en v3.

## [3.1.2] - 2026-07-14

### Corrigé

- **README npm actualisé.** Retrait d’affirmations fausses sur `workspace:*`, les trois exemples et Firebase ; description des deux exemples et de Yarn `portal:`. La section de squelette a été remplacée par le contenu réel du paquet. Correction de `startImmediateUpdate` en `performImmediateUpdate`, du parcours `SyncResult.status`/`getLatest()`, de Capacitor 8.x et de l’hôte backend.
- **`AI-INTEGRATION-GUIDE.md` suit l’API réelle** : `UpdateConfig` imbriqué, `SyncResult.status`, `download({url, version, checksum})`, `canRequestReview().canRequest`, vrais événements et route `/v1/updates/check`. Retrait de `bundle upload` inexistant et de l’ancien artefact Gradle `play:core`.
- **Le lecteur de docs ne présente plus le shell SPA comme du Markdown.** Les réécritures d’hébergement pouvaient renvoyer `200 text/html` pour un fichier absent ; le lecteur refuse ce HTML et trouve le vrai `.md`.

### Modifié

- **Le `package.json` racine devient la source unique de version.** La CLI le lisait déjà ; le site l’intègre désormais dans `__APP_VERSION__`, JSON-LD `softwareVersion`, `humans.txt` et `llms-full.txt`. `cli/package.json` ne porte plus de version propre.
- **Les copies `website/package-docs` sont synchronisées** depuis la racine à chaque build avec `yarn sync:package-docs`, sans publier de nouveaux documents internes.

## [3.1.1] - 2026-07-13

### Corrigé

- **Contrat réseau commun aux contrôles.** `src/core/update-check.ts` implémente `/v1/updates/check` pour `plugin.ts`, le gestionnaire de versions et le repli du planificateur de fond. Les deux derniers appelaient auparavant `/check` et `/updates/latest`, absents du backend.

### Modifié

- Les routes `/app-version` du module de mise à jour native sont documentées comme extensions d’un backend personnalisé, pas comme routes hébergées. API publique inchangée.

## [3.1.0] - 2026-07-02

### Ajouté

- **Carte `exports` dans package.json** : exports conditionnels `types`, `import`, `require`, avec passages `./dist/*` et `./cli/*` pour les imports profonds. Les champs historiques restent.
- **`website/.env.production`** intègre l’URL backend de production, indépendamment du `.env` local.
- **Index composite `builds(app_id, channel, status, created_at)`** couvrant le tri de la recherche de mises à jour.

### Modifié

- **Contrôle backend optimisé** : les écritures d’activité d’appareil et d’analytique sont envoyées après la réponse avec `dispatch(...)->afterResponse()`. La dernière version est mise en cache 45 secondes avec invalidation par événements ; la répartition des appareils reste calculée individuellement.
- `analytics:cleanup` supprime aussi les anciennes lignes d’`analytics_events` par lots de 5 000.
- `validateUpdate()` Web réutilise les octets déjà téléchargés.
- Le moteur d’animation `LazyMotion` est chargé à la demande, retirant environ 44 Ko du premier affichage.
- La configuration Firebase Hosting avait été regroupée à la racine, avec cache immuable pour les assets à empreinte et revalidation HTML.
- CORS `supports_credentials` est désactivé, inutile avec les jetons.

### Retiré

- Neuf anciennes variables Firebase, dix lignes de débogage commentées dans `src/web.ts` et deux fichiers de test de squelettes.

### Corrigé

- Documentation alignée sur Laravel 13, PHPUnit et `api.nativeupdate.com`.

## [3.0.1] - 2026-05-11

### Ajouté

- **Site public Docusaurus** initialement composé de 58 pages : références SDK et CLI, backend, plateformes, tutoriels, guides, concepts, démarrage et introduction. Dépôt voisin `native-update-docs/`, alors déployé sur Firebase Hosting à `docs.nativeupdate.com`. Fichiers de découverte `robots.txt`, `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt` et sitemaps, avec trois blocs JSON-LD par page.
- **Liste de vérification de sécurité avant lancement** `docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md` en dix sections : dépendances, auth, CORS/CSRF, intégrité, fichiers, données, exploitation, plateformes et neuf attaques.
- **`docs/PERFORMANCE.md` et `tools/bench/`** : microbenchmarks Vitest pour SHA-256 et RSA-SHA256, objectifs et procédure de diagnostic.
- **Ancien workflow de bundle d’exemple** `.github/workflows/example-bundle.yml`, qui créait et signait un bundle à chaque GitHub Release et chaque semaine.
- **Cartes de fonctionnalités dans l’exemple React Capacitor** : App Update, App Review et Background Update en plus de Live Update.

### Corrigé

- La page des exemples ne présente plus `example-apps/firebase-backend`, supprimé en v3.

### Documentation

- Rapport d’audit marketing `docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md` : trois suivis et sept surfaces saines ; ancien tracker marqué comme remplacé.
- Le README de l’exemple React Capacitor explique le choix de React 18 pour sa lisibilité, alors que le plugin reste indépendant de la version React.

### Clos

- Audit de préparation à la production en dix lots, mené du 8 au 11 mai 2026. Tracker `docs/tracking/production-readiness-audit-tracker.json` ; réexécution possible après sept jours, le 18 mai.

## 3.0.0 — brouillon de développement (non publié) — 2026-05-04

### Retiré (rupture de compatibilité)

- **Backend Firestore.** `backendType: 'firestore'` et `firestore: { … }` disparaissent. Le plugin parle HTTP à un backend unique : le service hébergé ou un serveur qui respecte le contrat. Les applications utilisant Firestore doivent passer à `serverUrl` et `apiKey` ; voir [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md).
- **Module `src/firestore/`.** `FirestoreClient`, `ManifestReader`, règles et index Firestore, types de schéma et export `FirestoreConfig` sont retirés.
- **Exemple `example-apps/firebase-backend/`.** L’exemple Cloud Functions autonome disparaît ; `example-apps/node-express/` illustre le contrat HTTP `/v1/updates/check`.

### Modifié

- Les types de diffusion, d’appareil et de contrôle passent à `src/types/rollout.ts` et sont réexportés à la racine. `FirestoreTimestamp` devient `RolloutTimestamp` (`number | string | Date`) avec `toEpochMs()`.
- Le service d’authentification du site supprime la copie du profil utilisateur dans Firestore. Le middleware Laravel `ValidateFirebaseToken` crée ou met déjà à jour l’utilisateur à chaque requête authentifiée.

## [2.0.0] - 2026-04-18

### Natif (Android et iOS)

- **Nouvelle vérification au démarrage.** À chaque démarrage à froid, le plugin recalcule l’empreinte du bundle OTA actif et la compare à celle conservée à l’installation. Si l’application fournit une clé publique et que le bundle possède une signature, celle-ci est aussi revérifiée. Un écart déclenche le retour immédiat au bundle sain précédent et `updateStateChanged` avec `status: 'ROLLBACK'`. Cela réduit les altérations sur appareil rooté ou débridé.
- **Retour automatique après boucle de plantages.** L’activation marque le bundle comme en attente de vérification. Chaque démarrage à froid sans `notifyAppReady()` augmente un compteur ; après deux démarrages échoués, le plugin rétablit le bundle précédent.
- La signature est conservée avec la somme de contrôle dans les métadonnées locales, permettant une nouvelle vérification sans manifeste ni téléchargement.
- **Protection iOS contre les chemins malveillants et les ZIP explosifs.** Chaque entrée est contrôlée avant extraction : liens symboliques, chemins absolus ou sortant du dossier cible sont rejetés ; la taille extraite totale est limitée à 500 Mo. Android n’extrayait alors pas les bundles dans le plugin ; le même contrôle serait nécessaire lors de son ajout.
- **Stockage sécurisé toujours actif.** À cette version, Android utilisait `EncryptedSharedPreferences` avec Keystore et iOS Keychain. `secureStorage: false` est ignoré. Sur le Web, la configuration conservée dans `localStorage` est débarrassée d’`apiKey`, des clés publiques à plat ou dans `liveUpdate`, et de `security.publicKey`. L’application doit les transmettre à chaque `initialize()`.
- **Relances de fond Android bornées.** Les trois chemins de programmation (périodique, ponctuel, action de notification) appliquent un délai exponentiel de 30 secondes. Le worker limite à cinq relances par exécution, soit environ quinze minutes avant le prochain contrôle programmé.
- **Diagnostics des tâches de fond iOS.** Les erreurs `BGTaskScheduler.submit` (`.notPermitted`, `.tooManyPendingTaskRequests`, `.unavailable`) sont classées et journalisées. Une tâche en attente est annulée avant reprogrammation. L’application hôte doit déclarer `com.aoneahsan.nativeupdate.background` dans `BGTaskSchedulerPermittedIdentifiers` de son propre `Info.plist` ; celui du framework ne s’y propage pas.

### Sécurité (rupture de compatibilité)

- **Échec fermé de la signature.** Si `publicKey`, `requireSignature` ou `enableSignatureValidation` est configuré, une signature absente provoque une erreur. Auparavant, retirer le champ du manifeste pouvait contourner le contrôle.
- **Échec fermé de la somme de contrôle.** `verifyChecksum(data, '')` échoue ; tout manifeste OTA doit fournir une somme SHA-256.
- **Ordre monotone des versions conservé.** Le plugin enregistre par canal la plus haute version appliquée dans Preferences et refuse une version plus ancienne, même après effacement de l’état du bundle actif.
- **`setUpdateUrl()` devient obsolète et sans effet.** L’URL serveur est fixée à `initialize()` afin qu’une WebView compromise ne puisse pas la rediriger.
- **Retrait d’`allowDowngrade` de `UpdateOptions`.** Une restauration est une opération distincte, pas une option normale de production.
- **Retrait d’`enableEncryption`, `encryptionKey` et `encryptionSalt`.** Le chiffrement des bundles n’existait que sur le Web, pas sur Android/iOS, et promettait donc une protection inexistante. Les signatures, sommes de contrôle et HTTPS assurent les garanties d’intégrité documentées.

### Backend

- La comparaison d’empreintes de clés API utilise `hash_equals`, à temps constant.
- Le téléchargement vérifie aussi la relation entre le bundle et l’application authentifiée, en complément de l’URL signée.
- Les identifiants d’appareils sont hachés en HMAC-SHA256 avec `APP_KEY` avant stockage dans `analytics_events` et `device_activities`.
- L’envoi refuse une version inférieure ou égale à la tête du canal, hors parcours explicite de restauration.
- Ajout de `GET /api/health` sans authentification pour le contrôle de disponibilité.
- Les routes `/api/v1/*` portent une limite `throttle:600,15`, en plus des limites par clé.
- Les valeurs de production de `.env.example` sont renforcées : `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, `LOG_CHANNEL=daily`, `DB_CONNECTION=mysql`.
- Les URL signées incluent somme de contrôle et `app_id` ; `BundleController::download` les compare à la version avant diffusion. Une URL rejouée après archivage renvoie 403.
- La durée des URL signées passe de cinq à trente minutes, configurable par `NATIVE_UPDATE_DOWNLOAD_TTL_MIN`, afin d’éviter une expiration sur connexion mobile lente.
- Les téléchargements passent par Laravel sans redirection vers le stockage sous-jacent ; authentification, limite et audit restent concentrés sur cette route. Cela décrit le parcours de téléchargement normal, pas l’accessibilité éventuelle d’une URL de stockage révélée directement.
- Le déchiffrement de la clé de signature est mémorisé par requête dans `SigningKey::getPrivateKey()` ; `rotate()` et `revoke()` vident le cache.

### Optimisation

- **Reprise correcte des téléchargements.** `resumeDownload()` distingue une réponse HTTP 206 partielle d’une réponse 200 complète et ne concatène le préfixe local que dans le premier cas. Un CDN ignorant `Range` ne corrompt plus le bundle.
- **Attente exponentielle avec variation aléatoire** de ±25 % dans `downloadWithRetry`, afin d’éviter des relances simultanées massives après une panne.
- **Nettoyage automatique par défaut.** Après application, le plugin garde trois bundles (actif et deux récents) ; `cleanupOldBundles: false` rétablit l’ancien comportement.

### Paiements (rupture de compatibilité)

- **Stripe et Cashier retirés au profit de PayPal (`srmklive/paypal`).** `SubscriptionController` couvre abonnement, activation, annulation, reprise et changement de formule via l’URL d’approbation PayPal. Le webhook passe de `/api/webhooks/stripe` à `/api/webhooks/paypal` ; `PayPalWebhookController` valide les transmissions avec `verifyWebHook`.
- La migration `2026_04_18_000001_add_paypal_provider_to_subscriptions` ajoute les colonnes indépendantes du fournisseur (`provider`, `provider_subscription_id`, `provider_status`, `provider_plan_id`) dans les tables concernées. Les colonnes `stripe_*` restent temporairement facultatives pour faciliter un retour en arrière.
- `.env.example` remplace `STRIPE_*` par `PAYPAL_MODE`, `PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_ENTERPRISE` et `PAYPAL_WEBHOOK_ID`.
- Le modèle `User` retire le trait Cashier `Billable` et ajoute `activeSubscription()`.

### Migration

- Une application utilisant `allowDowngrade: true` dans `UpdateOptions` ne pourra plus appliquer une ancienne version ; retirez ce champ et traitez le retour en arrière séparément.
- Les champs `enableEncryption`, `encryptionKey` et `encryptionSalt` fournis à `initialize()` ou `configure()` sont ignorés. Utilisez signature et somme de contrôle pour l’intégrité.
- `setUpdateUrl()` avertit de son obsolescence et n’agit plus. Fournissez `serverUrl` lors de l’initialisation.

## [1.4.9] - 2026-03-11

### Ajouté

- Lecture des manifestes depuis Firestore avec `backendType: 'firestore'`.
- Recherche sécurisée sous `apiKeys/{apiKey}/manifests/{channel}`.
- Guide concret de backend sans coût associant site Web, Firestore et Google Drive.

### Modifié

- Publication depuis le tableau de bord alignée sur l’envoi des assets à Google Drive et des manifestes à Firestore.
- Configuration et documentation du tableau de bord recommandant alors Firestore au lieu de l’ancienne route `/api/updates`.
- Types de configuration du paquet exposant Firestore pour l’intégration en production.

### Corrigé

- Publication du manifeste complet sur les chemins Firestore sécurisé et de compatibilité.
- Noms de fichiers corrects pour les ZIP de bundles et les manifestes envoyés sur Google Drive.

## [1.4.5] - 2026-02-25

### Modifié

- Mise à jour de toutes les dépendances.
- Suite de vérification réussie : 81 tests et aucun avertissement lint.
- Build Android Gradle `assembleDebug`, site et Firebase Functions vérifiés.
- État de préparation à la publication confirmé à cette date.

### Entretien

- Dépendances : Capacitor 8.x, TypeScript 5.9.3, Vitest 4.0.18, ESLint 9.39.2.
- Version Node.js exigée : 24.13.0 ou plus récente.

## [1.0.7] - 2025-08-15

### Corrigé

- **Échecs critiques du build Android** : version explicite 2.1.0 de la bibliothèque Google Play App Update ; résolution de `kotlinVersion` par déclaration dans Gradle ; versions explicites des dépendances Google Play Services ; ajout de `variables.gradle` pour gérer les variables. Aucune intervention manuelle requise chez les utilisateurs.

### Modifié

- Version du paquet portée à 1.0.7 et versions de dépendances critiques fixées dans `android/build.gradle` pour éviter des erreurs de résolution.

## [1.0.6] - 2025-08-15

### Corrigé

- **Build Android** : remplacement de la version Play App Update inexistante 18.2.0 par 2.1.0 ; déclaration de `kotlinVersion` dans `buildscript.ext` ; ajout de Kotlin stdlib ; réorganisation de `build.gradle` pour que les variables soient visibles.

### Documentation

- Références des méthodes et signatures alignées sur les définitions TypeScript.
- Noms d’événements corrigés pour les quatre événements alors définis : `downloadProgress`, `updateStateChanged`, `backgroundUpdateProgress` et `backgroundUpdateNotification`.
- Méthodes inexistantes et liens cassés retirés.

### Configuration Android

- `kotlinVersion: 1.9.22`, `playAppUpdateVersion: 2.1.0`, `playReviewVersion: 2.0.1` ; versions de dépendances gérées par variables.

## [1.4.0] - 2026-01-19

### Ajouté

- Implémentation TypeScript complète avec typage strict.
- Architecture modulaire du plugin et système de gestion des erreurs.
- Validation de sécurité, gestion des bundles, téléchargements avec relances, versions et configuration.
- Journalisation à plusieurs niveaux, gestion du cache, mises à jour en arrière-plan et initialisation du plugin.

### Modifié

- Architecture passée des classes aux fonctions.
- Types et interfaces améliorés.
- Validation des entrées renforcée et messages d’erreur plus clairs.

### Corrigé

- Dépendances circulaires retirées, compilation TypeScript réparée, tests correctement exclus dans `tsconfig`, et `console.log` remplacés par le journal dédié.

## 0.0.2 — brouillon de développement (non publié)

### Ajouté

- Documentation de toutes les fonctionnalités.
- Outils de signature des bundles et de sécurité.
- Pipeline CI/CD GitHub Actions de l’époque et exemple de serveur de mises à jour.
- Mode strict TypeScript et configuration plate ESLint v9.

### Corrigé

- Failles de sécurité du processus de mise à jour, erreurs de compilation TypeScript et protections contre la traversée des chemins.

### Sécurité

- HTTPS imposé pour les téléchargements ; vérification des signatures RSA, des sommes de contrôle et prise en charge de l’épinglage de certificats.

## 0.0.1 — brouillon de développement (non publié)

### Ajouté

- Première publication du plugin Capacitor Native Update.
- **Live Update / OTA** : téléchargement et gestion des bundles, modes immédiat, arrière-plan et manuel, correctifs delta, retour automatique en cas d’échec, canaux production/staging/development, chiffrement et signatures annoncés à cette date, contrôle d’intégrité SHA-256/512.
- **Mise à jour native** : vérification des versions des stores, parcours immédiat et flexible sur Android, ouverture du store, comparaison des versions et priorité.
- **Avis** : demande intégrée avec API natives, conditions de déclenchement configurables et limitation de fréquence.
- **Sécurité** : HTTPS par défaut, épinglage de certificats, signatures par clé publique, validation des entrées et stockage sécurisé par les keystores des plateformes.
- **Plateformes** : iOS en Swift, Android en Kotlin et repli Web.
- Définitions TypeScript, application d’exemple et documentation comprenant référence de l’API, guide de sécurité, migration et vue des fonctionnalités.

### Sécurité

- HTTPS par défaut pour les opérations de mise à jour, sommes de contrôle requises pour les bundles, protection contre la traversée de chemins et stockage sûr des paramètres sensibles.

### Problèmes connus à cette publication

- Configuration ESLint à adapter à la v9.
- Épinglage de certificats demandant une configuration manuelle.
- Correctifs delta exigeant une implémentation côté serveur.
