---
sidebar_position: 5
title: Modèle de sécurité
description: "Menaces visées par native-update, protections du transport, du contenu et de l’exécution, limites et pratiques nécessaires avant la mise en production."
keywords: [sécurité Native Update, menace OTA, mise à jour Capacitor, épinglage certificat, signature bundle]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Modèle de sécurité

Une mise à jour OTA livre du code qui s’exécute avec les droits de votre application sur des appareils déjà installés. Une version malveillante acceptée peut donc toucher tous les appareils qui la reçoivent. Cette page présente les menaces que Native Update traite, les contrôles disponibles et les pratiques que vous devez assurer autour du SDK.

## Les menaces

**1. Observation passive du réseau.** Un fournisseur d’accès ou l’exploitant d’un réseau Wi-Fi voit le trafic sans pouvoir le modifier immédiatement. Utilisez HTTPS pour tous les points d’accès en production. Les bibliothèques réseau des plateformes assurent la vérification TLS.

**2. Modification active du trafic.** Un intermédiaire peut remplacer les octets du bundle, par exemple après une compromission de l’autorité de certification. Si les signatures sont obligatoires, l’appareil rejette les octets qui ne correspondent pas à la clé publique de confiance. L’[épinglage de certificat](/reference/sdk/security/certificate-pinning), facultatif, compare aussi les clés publiques SPKI de la chaîne TLS aux empreintes SHA-256 configurées.

**3. Infrastructure compromise.** Un acteur ayant accès au CDN, au stockage ou à la base de données peut modifier les octets servis. Une signature obligatoire résiste à la compromission du seul stockage lorsque la clé privée est conservée ailleurs. L’application doit obtenir sa clé publique de confiance indépendamment de la réponse de mise à jour. La fuite de la clé privée est un autre scénario, plus grave.

HTTPS protège le transport. La protection du contenu contre les cas 2 et 3 dépend de signatures obligatoires et d’une clé publique de confiance ; l’épinglage ajoute un contrôle facultatif de la connexion.

## Trois niveaux de contrôle

### 1 — Transport

Utilisez HTTPS pour le serveur et les URL de bundles. Le SDK impose HTTPS aux points de mise à jour en production ; les réglages réseau de l’application hôte comptent également. La réponse hébergée fournit une URL signée à durée limitée vers une route du backend. Cette route diffuse un objet FilesHub public : sa signature ne rend pas privé l’objet si son URL directe est connue.

L’épinglage complète HTTPS. Le SDK natif compare les empreintes SPKI `sha256/<base64>` configurées aux clés publiques de la chaîne de certificats TLS validée. Une clé de certificat final ou intermédiaire peut correspondre. L’épinglage peut rejeter un certificat de remplacement pourtant accepté par le système.

Cette option demande de préparer les rotations. Conservez une empreinte actuelle et une empreinte de secours par hôte. Une clé intermédiaire peut survivre au renouvellement d’un certificat final ; une clé finale réduit davantage la confiance accordée. Voir la [configuration de l’épinglage](/reference/sdk/security/certificate-pinning).

### 2 — Intégrité du contenu

Dans une version de production configurée avec une clé publique de confiance et des signatures obligatoires, l’appareil vérifie SHA-256 sur les octets du bundle, puis leur signature RSA-SHA256, avant de le charger. Une version de développement peut autoriser explicitement les mises à jour non signées. La somme de contrôle seule n’authentifie pas l’origine : un attaquant contrôlant à la fois les octets et les métadonnées peut modifier les deux. Voir [Intégrité et signature](./bundle-integrity-and-signing.md).

### 3 — Sûreté à l’exécution

Un bundle correctement signé peut tout de même casser l’application. `notifyAppReady()` signale un démarrage sain. Si deux démarrages à froid du nouveau bundle se terminent sans ce signal, le SDK revient au bundle vérifié précédent au lancement suivant. Il conserve un historique local pour ce retour.

Appelez `notifyAppReady()` après le parcours indispensable au démarrage. Si une modification empêche cet appel, le bundle est considéré comme défectueux ; ce contrôle protège aussi contre une erreur de développement.

## Protection couverte

Avec les contrôles correspondants, le système peut écarter :

- un bundle modifié sur le réseau, le CDN, le stockage ou le serveur, tant que la clé de signature de confiance n’est pas elle-même compromise ;
- un bundle qui échoue au démarrage, grâce au retour local après deux démarrages non confirmés ;
- une version plus ancienne proposée comme mise à jour normale, grâce à la comparaison des versions.

La sélection d’une mise à jour demande une clé d’application. La route normale de téléchargement hébergée utilise une URL signée liée à la version, à l’application et à la somme de contrôle ; le backend vérifie son expiration. L’objet FilesHub sous-jacent reste public : son URL directe contourne les contrôles de cette route. La route signée protège le trafic normal des appareils ; la somme et la signature obligatoire protègent l’intégrité de l’installation, même si l’URL de l’objet est révélée.

Les clés API ont une limite par clé, de 600 requêtes par 15 minutes par défaut, complétée par des limites de route pour réduire les abus.

## Hors du modèle

**Clé privée compromise.** Son détenteur peut signer des bundles acceptés. Restreignez l’accès, contrôlez les journaux et préparez une [rotation d’urgence](/how-to/rotate-signing-keys).

**Compte du tableau de bord compromis.** Une session volée peut agir selon les autorisations du compte. Le service hébergé utilise la connexion Google et la [connexion en deux étapes](/developers/two-step-sign-in) pour les actions concernées ; sur un serveur personnel, la protection du compte vous appartient.

**Code malveillant mais légitimement signé.** La signature prouve qui a signé les octets, pas leur innocuité. Faites relire les versions et protégez le parcours de publication.

**Dépendance malveillante.** Un package npm compromis peut entrer dans un bundle, être signé et diffusé. Vérifiez le verrouillage des dépendances et les alertes de sécurité en dehors du SDK.

**Appareil compromis.** Un appareil débridé ou rooté peut modifier des fichiers ou contourner des garanties du système. Évaluez séparément ce risque pour votre application.

**Canaux auxiliaires et injection de fautes.** Le projet utilise les API cryptographiques des plateformes mais ne revendique aucun audit spécifique de résistance à ces attaques.

**Déni de service.** Les limites de débit ne sont pas une protection anti-DDoS. L’infrastructure qui sert vos mises à jour doit traiter ce risque.

## Pratiques nécessaires

- Pour des bundles signés par l’appelant, gardez la clé privée dans un stockage de secrets contrôlé, hors du dépôt, des journaux et des messages. Le service hébergé peut aussi gérer une clé côté serveur lorsque l’appelant ne fournit pas de signature. Protégez et faites tourner la clé dont votre application accepte les signatures.
- La clé publique de confiance fournie par l’application doit correspondre à la clé privée qui signe les bundles. Vérifiez un bundle signé avant sa publication.
- Appelez `notifyAppReady()` dans le parcours de démarrage de chaque version. Sans cet appel, un nouveau bundle peut être annulé automatiquement.
- Séparez les clés API de développement et de production. Révisez les bundles avant de les signer et de les diffuser.
- Relisez avec soin chaque changement de `publicKey` : une clé erronée dans un nouveau binaire peut interrompre les mises à jour OTA de tous les appareils qui l’installent.

## Secteurs réglementés

Les exigences propres à la finance, à la santé ou au secteur public dépassent ce modèle.

**Modules cryptographiques.** Le projet ne revendique aucune validation FIPS. Vérifiez l’OS, l’implémentation et la configuration exacts de vos appareils si une telle validation est requise.

**Journaux d’audit.** Le projet ne revendique aucune certification SOC 2 ou HIPAA. Si votre conformité dépend d’événements précis ou d’une durée de conservation, vérifiez les contrôles et enregistrements réels du service hébergé, ou exploitez un serveur qui répond à ces exigences.

**Réseaux isolés.** Un serveur personnel suivant le contrat peut fonctionner sur un réseau privé. Le SDK utilise l’URL HTTPS que l’application lui fournit.

## Pour continuer

- [Intégrité et signature](./bundle-integrity-and-signing.md) : les contrôles des octets.
- [Architecture](./architecture.md) : les frontières de confiance.
- [Référence de la sécurité](/reference/sdk/security/overview) : inspection de l’état sur l’appareil.
- [Changer les clés de signature](/how-to/rotate-signing-keys) : procédure opérationnelle.
- [Connexion en deux étapes](/developers/two-step-sign-in) : protection du compte.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
