---
sidebar_position: 8
title: Restreindre une clé API à votre application
description: "Limitez une clé native-update aux origines web, aux applications Android et aux identifiants iOS autorisés, puis vérifiez ce que ces restrictions protègent réellement."
keywords: [restriction clé API Native Update, origine web, certificat Android SHA-256, identifiant iOS, sécurité clé OTA]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Restreindre une clé API à votre application

La clé API `nu_app_…` accompagne votre application, qu’il s’agisse d’un binaire Capacitor ou d’un build web. Vous n’avez pas besoin d’un serveur intermédiaire uniquement pour la cacher. Dans le tableau de bord, ouvrez **Applications → Clés API → Restrictions** et indiquez les clients autorisés.

Une clé **sans restriction** fonctionne depuis n’importe où ; c’est la valeur initiale, conservée pour les clés existantes. Dès qu’une restriction est ajoutée, un client qui ne correspond à aucune entrée reçoit `403 API_KEY_RESTRICTED`.

## Web : origines autorisées

Ajoutez les origines exactes du site :

- `https://app.example.com` : un hôte précis.
- `https://*.example.com` : ses sous-domaines, **sans** l’hôte racine. Ajoutez `https://example.com` séparément si nécessaire.
- `http://localhost:5173` : développement local.
- `http://192.168.1.10:5173` : serveur local vu depuis un téléphone sur le réseau privé.

Le backend compare l’en-tête `Origin` de la requête à cette liste. Le JavaScript d’un autre site ne peut pas modifier cet en-tête contrôlé par le navigateur : la restriction réduit donc la réutilisation depuis un autre site. Un client hors navigateur peut toutefois forger `Origin` et réutiliser une clé visible dans un build web. Ce n’est pas une preuve d’identité. L’API de mise à jour `/v1/*` accepte les appels du navigateur avec CORS permissif ; le contrôle est appliqué par clé dans le backend.

### Protocole et port

`https://localhost`, `http://localhost:3843` et `https://localhost:3843` sont **trois origines distinctes**. Ajoutez celles que vous utilisez. Une WebView Capacitor **Android** peut envoyer `https://localhost`, même si l’application native est normalement vérifiée par la liste Android ci-dessous. Capacitor **iOS** envoie `capacitor://localhost` ; ce n’est pas une origine HTTP(S), donc utilisez la liste iOS.

### HTTPS sauf sur réseau local

Un hôte public doit utiliser HTTPS. Si vous saisissez `app.example.com`, la valeur enregistrée devient `https://app.example.com`. `http://app.example.com` est refusé.

HTTP sans chiffrement est accepté uniquement pour `localhost`, ses sous-domaines et les adresses de bouclage, privées ou locales : `127.0.0.1`, `10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`, `169.254.x.x`, `[::1]`, `fc00::/7`, `fe80::/10`. Une IP publique comme `203.0.113.5` ou `[2606:4700::1111]` exige HTTPS.

### Extensions de navigateur {#browser-extensions}

Une extension appelle l’API depuis sa propre origine. Ajoutez-la à la même liste :

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — une extension Chrome ou Edge, par son id de 32 lettres. Chaque boutique attribue son propre id à votre extension : ajoutez une entrée par boutique.
- `moz-extension://*` — toutes les extensions Firefox. Firefox donne une adresse aléatoire à chaque installation, la clé ne peut donc pas être limitée à la vôtre.

Ne mettez pas l’adresse de l’API dans `host_permissions`. Avec cette autorisation, Chrome n’envoie pas d’`Origin` sur les requêtes `GET`, et une clé restreinte répond `403`. Les en-têtes CORS de l’API autorisent déjà les appels des extensions.

## Android : applications autorisées

Ajoutez le **nom du package** et les **empreintes du certificat de signature**. `keytool` les affiche :

```bash
# Depuis le keystore :
keytool -list -v -keystore my-release.keystore -alias my-alias
# Ou depuis un fichier de certificat :
keytool -list -printcert -file cert.pem
```

Copiez SHA-256, et éventuellement SHA-1. Les deux-points et espaces sont retirés automatiquement.

:::tip Ajoutez les deux certificats
Si vous distribuez l’application par Google Play, ajoutez la clé de **téléversement** et le certificat **Play App Signing**. Google signe de nouveau l’application avec ce dernier ; les installations issues du store présentent donc son empreinte. Dans Play Console, ouvrez **Tester et publier → Intégrité de l’application**.
:::

Une entrée avec le seul nom du package est acceptée, mais plus faible : une autre application peut déclarer ce nom. Le tableau de bord le signale.

## iOS : applications autorisées

Ajoutez l’**identifiant de bundle** de l’application, par exemple `com.example.app`. Laissez l’identifiant d’équipe vide : le plugin n’envoie pas encore `X-Ios-Team-Id`.

## Version du plugin requise

Les restrictions Android et iOS utilisent des en-têtes d’identité présents depuis **native-update 3.2.0**. Un ancien binaire ne les envoie pas ; une restriction native le bloquera jusqu’à sa reconstruction avec une version compatible. Les restrictions d’origine web fonctionnent avec toutes les versions.

Le plugin joint automatiquement ces en-têtes à ses propres vérifications. Si votre code effectue lui-même la requête, récupérez d’abord l’identité :

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
// id = { platform, packageName?, certSha256?, certSha1?, bundleId? }
const headers: Record<string, string> = { 'X-API-Key': apiKey };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

## Portée réelle des restrictions

- **L’origine web limite les appels du navigateur depuis d’autres sites.** Un client non navigateur peut envoyer n’importe quel `Origin`. Traitez la clé incluse dans une application comme un identifiant de client soumis à des limites d’usage, pas comme un secret serveur.
- **Les en-têtes Android et iOS sont déclarés par le client.** Ils ne constituent pas une attestation cryptographique. Ils réduisent les réutilisations ordinaires et certains abus de quota, mais peuvent être rejoués avec `curl`. Si votre modèle exige une attestation forte de l’appareil, ajoutez Play Integrity ou App Attest de votre côté.
- **La liste autorisée n’est pas révélée.** Une requête bloquée ne voit que `API_KEY_RESTRICTED` et l’origine ou le package qu’elle a elle-même envoyé.

## Vérifier

Après l’enregistrement, le tableau des clés API affiche un résumé tel que `2 origins · 1 Android · 1 iOS` à la place de **Unrestricted**. Un compteur **Blocked requests** apparaît après un rejet. Publiez un build avec native-update 3.2.0 ou plus récent : les vérifications de votre vraie application doivent réussir, tandis qu’une requête `curl` ne correspondant pas à la liste doit recevoir `403`.
