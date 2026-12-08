---
sidebar_position: 2
title: Renouveler les clés de signature des bundles
description: "Préparez une rotation de clé en tenant compte de l’unique clé publique approuvée par chaque binaire installé."
keywords: [Native Update rotation clé, clé signature OTA, rotation clé RSA Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Renouveler les clés de signature des bundles

Chaque binaire installé approuve l’unique clé publique RSA passée dans `publicKey` lors de `NativeUpdate.initialize()`. Le SDK n’accepte pas de tableau de clés publiques et ne récupère pas de nouvelle clé de confiance sur le serveur. Un bundle porte une seule signature. **Changer la clé de signature exige un nouveau binaire de l’application.**

## Rotation planifiée

1. Générez une nouvelle paire de clés hors du dépôt :

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. Continuez de servir les bundles signés avec l’ancienne clé privée aux appareils qui exécutent encore l’ancien binaire. Préparez un nouveau binaire contenant la nouvelle clé publique et publiez-le dans la boutique.
3. Une fois le nouveau binaire disponible, signez avec la nouvelle clé privée les bundles qui lui sont destinés. Séparez les populations ancienne et nouvelle par application, canal ou cohorte de versions afin que chacune ne reçoive que des bundles vérifiables. Avant de publier, contrôlez les règles de sélection du serveur avec des appareils de test des deux versions.
4. Protégez l’ancienne clé de signature tant que les anciens binaires reçoivent des bundles OTA. Ne la retirez que lorsque cette population n’en reçoit plus. Un ancien binaire ne peut pas vérifier un bundle signé par la nouvelle clé ; il doit d’abord être mis à jour en boutique.

Ne publiez pas un bundle signé avec la nouvelle clé sur un canal encore utilisé par les anciens binaires : le SDK le rejetterait pour signature invalide. `min_native_version` peut aider à séparer les binaires admissibles, mais vérifiez la sélection réelle des cohortes et des canaux dans un environnement de test.

## Clé privée compromise

Suspendez immédiatement la livraison OTA de l’application ou du canal concerné sur le serveur. Générer une nouvelle clé ne révoque pas la confiance des appareils déjà installés : ils possèdent toujours l’ancienne clé publique. Protégez le stockage des bundles et les identifiants de téléversement, préparez un nouveau binaire avec la nouvelle clé publique, puis ne reprenez l’OTA qu’après avoir testé ce binaire et sa sélection côté serveur. Les anciens binaires doivent recevoir une mise à jour binaire pour retrouver le service OTA.

N’affirmez pas qu’un bouton de révocation du tableau de bord modifie la confiance des appareils : il ne peut pas changer une clé publique déjà embarquée. Utilisez les commandes du serveur hébergé pour arrêter de servir les bundles concernés, puis vérifiez la route de contrôle et un véritable appareil. Gardez la trace de la clé approuvée par chaque binaire.

## Vérifier les deux populations

Pour chaque binaire, signez un bundle de test avec la clé privée correspondante et vérifiez-le localement :

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

Utilisez ensuite un canal de test et un appareil portant ce binaire pour vérifier, télécharger et appliquer le bundle. Confirmez qu’un ancien binaire ne reçoit jamais un bundle signé avec la nouvelle clé. Voir [Tester les bundles en développement](./test-bundles-locally.md) et [Présentation de la sécurité](/reference/sdk/security/overview).

## Maintenance

L’[équipe Native Update](/about) maintient ce guide.
