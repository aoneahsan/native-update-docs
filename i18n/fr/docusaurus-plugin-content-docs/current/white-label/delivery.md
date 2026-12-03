---
sidebar_position: 2
title: Contenu d’une licence en marque blanche
description: "Tableau de bord et serveur de mises à jour, plugin native-update et CLI : les deux groupes proposés sous licence et ce que notre équipe exploite."
keywords: [tableau de bord OTA marque blanche, serveur mises à jour marque blanche, licence plugin native-update, OTA Capacitor agence]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# Contenu d’une licence en marque blanche

La licence couvre les groupes que vous choisissez sur la [page des tarifs](https://nativeupdate.aoneahsan.com/white-label/pricing). Deux groupes sont proposés actuellement.

## Tableau de bord et serveur de mises à jour

La partie hébergée de Native Update fonctionne sous votre nom :

- **Vos domaines.** Le tableau de bord et l’API de mises à jour répondent sur les domaines que vous choisissez, par exemple `releases.your-company.com` et `updates.your-company.com`, tous deux en HTTPS.
- **Votre nom et vos couleurs.** Votre logo, le nom du produit et ses couleurs figurent sur le tableau de bord, sa page de connexion et ses e-mails.
- **Les comptes de vos clients.** Ils se connectent, créent leurs applications, téléversent des bundles signés, diffusent une version par pourcentage, surveillent les démarrages ratés et arrêtent la livraison de nouvelles mises à jour si nécessaire, comme sur Native Update. Les appareils déjà passés à une version la conservent jusqu’à la livraison d’un correctif ou à une réinitialisation locale. Leurs applications et versions résident dans votre déploiement.
- **Hébergement et versions.** Nous hébergeons le serveur, y appliquons chaque version de Native Update et le surveillons.

## Plugin et CLI {#plugin-and-cli}

La partie installée dans les applications de vos clients :

- Ils installent le même paquet `native-update` depuis npm et le relient à votre serveur :

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- La CLI envoie leurs versions vers votre serveur depuis l’intégration continue avec `--server` ou `NATIVE_UPDATE_SERVER` :

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- Nous continuons de publier le paquet sous son nom actuel. La licence ne le renomme pas et ne publie pas de copie distincte.

Les mises à jour en direct transportent les changements de la couche web ; les changements natifs passent toujours par la boutique. Cette règle reste vraie quel que soit le nom du service.

## Ce qui n’est pas inclus

- Le code source : il n’est fourni qu’avec le [rachat](https://nativeupdate.aoneahsan.com/white-label/buyout).
- Les modifications réservées à votre activité : il s’agit d’un [travail sur mesure](https://nativeupdate.aoneahsan.com/white-label/custom-work), facturé sur devis.
- Les coûts que vous choisissez vous-même, comme votre domaine ou des services payants que vous ajoutez.
