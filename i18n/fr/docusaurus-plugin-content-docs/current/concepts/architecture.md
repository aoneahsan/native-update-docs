---
sidebar_position: 4
title: Architecture
description: "Schémas des composants de native-update : CLI, backend, SDK, modules natifs et stockage, du build jusqu’à l’exécution sur appareil."
keywords: [architecture native-update, architecture OTA, schéma Capacitor, flux de données, frontières de confiance]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Architecture

`native-update` comprend une CLI, un SDK, un backend et un stockage d’objets. Le parcours des données traverse plusieurs frontières de confiance ; comprendre l’ordre des échanges aide à diagnostiquer les erreurs. Les schémas ci-dessous montrent la compilation, le déploiement, l’exécution et les frontières qui les relient.

Ils utilisent [Mermaid](https://mermaid.js.org/), pris en charge sur ce site par `@docusaurus/theme-mermaid`.

## Composants

La **CLI** s’exécute sur le poste de développement et dans la CI. Elle crée, signe et vérifie les bundles localement, puis peut les publier via le backend avec un jeton d’accès de gestion. Elle ne s’exécute jamais sur l’appareil.

Le **backend** peut être le service Native Update hébergé ou votre propre serveur respectant le même contrat. Il conserve les métadonnées de version, authentifie les appareils par clé API et les opérateurs du tableau de bord par session, et écrit les statistiques.

Le **stockage d’objets** conserve les ZIP. Le service hébergé utilise FilesHub ; votre serveur peut employer un autre stockage ou le disque local. Les téléchargements normaux passent par une route backend signée et temporaire. Les objets FilesHub hébergés sont publics : connaître leur URL directe permet de les lire hors de cette route.

Le **SDK sur appareil** associe JavaScript et code natif dans l’application Capacitor. Il interroge le backend, télécharge, vérifie, prépare et applique. La couche TypeScript de `src/web.ts` s’exécute dans la WebView ; Kotlin se trouve dans `android/src/main/java/com/aoneahsan/nativeupdate/*.kt`, Swift dans `ios/Plugin/*.swift`.

Le **tableau de bord** est le frontend web de `website/`. Les opérateurs y téléversent les bundles, règlent les déploiements et consultent les statistiques. Il utilise le même backend via `/api/dashboard/*` et Sanctum ; les appareils utilisent `/api/v1/*` avec leurs clés API.

## À la compilation : créer le bundle

```mermaid
flowchart LR
    DEV[Code du développeur]
    CI[CI]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(Secrets CI:<br/>clé privée)]
    OUT[Bundle signé<br/>+ fichier .sig<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|code 0 si valide| OUT
```

La CI compile les fichiers web avec `yarn build`, puis exécute trois commandes. `bundle create` produit le ZIP, les métadonnées et sa somme SHA-256. `bundle sign` lit la clé privée depuis le gestionnaire de secrets de la CI, hors du dépôt, et écrit le fichier `.sig`. `bundle verify` sert de contrôle avant publication : si la clé publique ne correspond pas à la clé privée, la CI peut arrêter le déploiement.

Le résultat comprend le ZIP signé, son fichier `.sig` et les métadonnées JSON. Ces fichiers suffisent pour l’étape de publication.

## Au déploiement : publier une version autorisée

```mermaid
sequenceDiagram
    autonumber
    participant CI as CLI de publication
    participant BE as API backend
    participant DB as Base de données<br/>(table builds)
    participant OS as Stockage d’objets<br/>(FilesHub/S3/Drive)
    participant DASH as Tableau de bord

    CI->>BE: Téléversement API de gestion<br/>{bundle signé, métadonnées, jeton nu_pat}
    BE->>BE: Hachage des octets et validation des métadonnées
    BE->>OS: Transfert du bundle,<br/>visibilité publique
    OS-->>BE: URL et ID de stockage
    BE->>DB: INSERT build<br/>(version, canal, chemin,<br/>somme, signature, état actif)
    DB-->>BE: build_id
    BE-->>CI: Tâche acceptée; CLI attend le résultat
    Note over DASH: Un opérateur ouvre le tableau de bord
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: Builds
    BE-->>DASH: Liste des builds
```

Le téléversement de gestion calcule l’empreinte du fichier, valide les métadonnées, stocke les octets et crée un enregistrement de build. La CLI utilise un jeton de gestion ; une clé API d’appareil ne peut pas publier. Si l’appelant fournit une signature, le backend hébergé l’enregistre sans la vérifier contre la clé publique de l’application. Celle-ci fait la vérification avant l’activation.

Deux choix méritent attention. D’abord, les artefacts hébergés sont actuellement des objets FilesHub publics. La route backend signée et temporaire authentifie et comptabilise le téléchargement normal, mais l’URL directe d’un objet révélée contournerait cette route. La signature protège l’intégrité, pas la confidentialité des octets. Ensuite, le backend peut signer avec sa propre clé configurée lorsqu’aucune signature n’est fournie. Il ne peut pas vérifier une signature de l’appelant contre une clé publique embarquée dans l’application qu’il ne possède pas.

## À l’exécution : démarrer et mettre à jour

```mermaid
sequenceDiagram
    autonumber
    participant APP as Code de l’application
    participant SDK as SDK native-update
    participant BE as API backend
    participant OS as Stockage d’objets
    participant FS as Fichiers locaux

    Note over APP,FS: Premier démarrage du binaire installé
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Bundle préparé précédemment ?
    FS-->>SDK: Aucun
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: Métadonnées de mise à jour
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET <signed downloadUrl>
    BE->>OS: Lecture du bundle stocké
    OS-->>BE: Octets du ZIP
    BE-->>SDK: ZIP en flux
    SDK->>SDK: Contrôle SHA-256
    SDK->>SDK: Si exigé, vérification RSA-SHA256<br/>avec la clé publique de l’application
    SDK->>FS: Stocke le bundle vérifié en état READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Bundle vérifié
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Marque le bundle pour le prochain démarrage
    Note over APP,FS: Le processus se termine, puis redémarre
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Lit le chemin du bundle en attente
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Charge la WebView depuis<br/>/bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Confirme le bundle 1.4.0
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

Cet exemple prépare le bundle pour le prochain démarrage à froid. Le premier démarrage le cherche, le télécharge et le vérifie ; le second l’applique. `notifyAppReady()` confirme que le nouveau bundle s’est affiché correctement. Deux démarrages à froid sans confirmation entraînent un retour arrière. Pour appliquer immédiatement, appelez `applyUpdate(bundle.bundleId)` après le téléchargement ; l’application se recharge pendant la session actuelle.

## Frontières de confiance

```mermaid
flowchart TB
    subgraph TRUSTED[Sous votre contrôle]
        DEV[Poste de développement]
        CI[CI<br/>+ gestionnaire de secrets]
        BE[Backend]
        DB[Base de données]
    end

    subgraph SEMI[Exploité par vous, exposé]
        OS[Stockage d’objets]
    end

    subgraph DEVICE[Appareil]
        APP[WebView]
        NATIVE[Couche native Capacitor]
    end

    subgraph HOSTILE[Environnement non fiable]
        NET[Réseau<br/>FAI, Wi-Fi, portails captifs]
    end

    DEV -->|code| CI
    CI -->|bundle signé + .sig| BE
    BE -->|métadonnées| DB
    BE -->|octets| OS
    BE -->|contrat API| NET
    OS -->|octets via URL signée| NET
    NET -->|HTTPS| APP
    APP -->|appels du pont| NATIVE
```

Les URL d’objets FilesHub publics restent lisibles directement si elles sont révélées. La route backend signée protège le téléchargement normal, et la signature permet à l’appareil de refuser des octets modifiés. Aucun de ces contrôles ne rend privé un objet FilesHub public.

Entre le réseau et l’appareil, HTTPS assure le transport, avec un [épinglage de certificat](/reference/sdk/security/certificate-pinning) facultatif. Sans épinglage, un acteur disposant d’un certificat TLS valable pour votre domaine peut intercepter la connexion. Avec épinglage, le SDK refuse un certificat dont l’empreinte ne correspond pas, même s’il est autrement valide.

À l’intérieur de l’appareil, le pont Capacitor relie la WebView à la couche native. Celle-ci appelle les API de stockage et de réseau du système. Android planifie les vérifications de disponibilité avec WorkManager ; iOS utilise Background App Refresh. Traitez les méthodes du pont comme une partie du code de confiance de l’application.

## Versions des composants

La **version native du SDK** est celle compilée dans le dernier binaire installé depuis le store. Modifier Kotlin ou Swift exige un nouveau binaire. Le JavaScript d’une version npm plus récente peut entrer dans un bundle web ultérieur, à condition de rester compatible avec le code natif installé. Une correction de la couche native exige donc une nouvelle publication binaire.

La **version du backend** évolue lors de vos déploiements ou de ceux du service hébergé. Le contrat d’échange doit continuer à satisfaire les anciennes versions du SDK encore utilisées. Un champ nouveau ignoré par un ancien SDK est généralement sans effet ; supprimer un champ attendu peut casser ce SDK.

Le backend doit prendre en charge la plus ancienne version du SDK encore active sur les appareils. Selon la fréquence de mise à jour de votre public, cela peut remonter à plusieurs mois ou années. Tenez-en compte avant de modifier le contrat ; voir [Contrat API](/backend/api-contract).

## Pour continuer

- [Fonctionnement des mises à jour OTA](./how-ota-updates-work.md) : le cycle représenté par ces schémas.
- [Modèle de sécurité](./security-model.md) : les menaces couvertes par cette architecture.
- [Contrat API du backend](/backend/api-contract) : les données échangées entre SDK et backend.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
