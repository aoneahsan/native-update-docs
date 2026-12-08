---
sidebar_position: 2
title: Intégrité et signature des bundles
description: "Les deux vérifications d’un bundle OTA : SHA-256 détecte les modifications d’octets, RSA-SHA256 authentifie le détenteur de la clé privée. Modèle de confiance et limites."
keywords: [intégrité bundle, signature OTA, somme SHA-256 Capacitor, RSA-SHA256, confiance Native Update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Intégrité et signature des bundles

Dans une version de production configurée avec une clé publique de confiance et des signatures obligatoires, le SDK vérifie la somme de contrôle et la signature RSA-SHA256 avant d’installer un bundle. Une version de développement peut autoriser explicitement les mises à jour non signées. Voici ce que chaque contrôle prouve, et où s’arrête sa garantie.

SHA-256 détecte un changement d’octets entre le serveur et l’appareil. La signature RSA-SHA256 établit que le bundle a été signé par le détenteur de la clé privée correspondante. Ensemble, ces contrôles écartent plusieurs substitutions possibles ; aucun ne prouve que le code lui-même fonctionne.

## Deux contrôles, deux questions

La somme SHA-256 répond à la question « Les octets reçus correspondent-ils à la valeur annoncée ? ». Tout le monde peut la calculer. Si les octets ou leur somme annoncée changent ensemble, elle ne démontre plus l’origine du bundle.

La signature RSA-SHA256 répond à une autre question : « Le détenteur de la clé privée a-t-il signé ces octets ? ». L’appareil la vérifie avec une clé publique de confiance fournie à l’application. Une clé publique reçue dans la même réponse non fiable que le bundle ne fournirait pas cette garantie. Les deux contrôles portent sur les mêmes octets, mais échouent pour des raisons différentes.

## Ce que détecte SHA-256

- **Une corruption pendant le transfert ou le stockage.** Un fichier tronqué ou un seul octet modifié produit une autre somme. Le SDK détecte l’erreur avant d’appliquer le bundle.
- **Une substitution sur un CDN.** Si le stockage sert d’autres octets alors que le serveur annonce toujours la somme initiale, la comparaison échoue.
- **Une confusion de versions.** Si les métadonnées annoncent 1.4.1 mais que le serveur livre les octets de 1.4.0, la somme locale ne correspond pas.

Le calcul est effectué par flux. Sa durée dépend de la taille du bundle et de l’appareil.

## Ce que SHA-256 ne démontre pas

Un attaquant qui peut remplacer à la fois le bundle **et** la somme annoncée peut faire correspondre les deux valeurs. SHA-256 vérifie une cohérence des octets, pas l’identité de celui qui les a fournis. La signature établit cette seconde garantie.

## Apport de RSA-SHA256

En mode de signature par l’appelant, la CI signe les octets du ZIP avec une clé privée conservée dans son gestionnaire de secrets. En mode de signature gérée par le serveur, le service hébergé utilise sa propre clé. L’application doit posséder la clé publique de confiance correspondant au mode choisi. Un attaquant ne peut produire une signature acceptée sans la clé privée correspondante.

La garantie suit l’emplacement de cette clé. Avec une signature par l’appelant, un CDN, un stockage, un backend ou un réseau compromis ne peuvent pas signer un bundle sans la clé séparée. Avec une signature gérée par le serveur, une compromission du service de signature ou de sa clé permettrait de créer un bundle accepté par l’appareil. Dans les deux modes, une compromission limitée au stockage ne suffit pas. Le SDK fait confiance à la signature vérifiée, pas à la seule affirmation du serveur.

## La chaîne de confiance

**L’appareil** possède la clé publique de confiance fournie par l’application. Il vérifie la signature sans se fier au serveur ou au réseau pour choisir une nouvelle clé.

**La CI** peut posséder la clé privée dans un gestionnaire de secrets. Dans ce mode, elle signe le bundle et produit le fichier `.sig`. Le service hébergé peut aussi signer avec une clé gérée côté serveur si l’appelant n’a pas fourni de signature ; l’appareil doit alors faire confiance à la clé publique correspondante.

**Le backend** conserve le bundle et sa signature. Si l’appelant fournit une signature détachée, le service hébergé l’enregistre sans la vérifier contre la clé publique de l’application : celle-ci n’est pas enregistrée sur le service. Une signature erronée peut donc être téléversée, mais l’appareil correctement configuré rejette le bundle. En mode de signature côté serveur, le backend signe seulement lorsqu’aucune signature n’a été fournie et qu’une clé gérée existe.

**Le CDN ou stockage d’objets** conserve les octets. La vérification hébergée donne à l’appareil une route de téléchargement signée à durée limitée vers le backend, qui diffuse l’objet FilesHub. Cet objet reste public : son URL directe, si elle est connue, contourne l’expiration et le contrôle d’accès de la route. Modifier les octets ne suffit pas à produire une signature valable pour un appareil qui l’exige.

**Le réseau** transporte le bundle entre le stockage et l’appareil. Un intermédiaire peut tenter de changer les octets. La vérification de signature les rejette, tandis qu’un [épinglage de certificat](/reference/sdk/security/certificate-pinning) configuré peut aussi refuser la connexion plus tôt.

La rotation, la réponse à une fuite et la migration entre clés servent à maintenir cette chaîne. Consultez [Changer les clés de signature](/how-to/rotate-signing-keys).

## Ce que la signature ne protège pas

**La perte de la clé privée.** Son détenteur peut signer un bundle que l’appareil acceptera. Restreignez l’accès aux secrets de CI, contrôlez les journaux et prévoyez une rotation d’urgence. Un module matériel de sécurité peut renforcer ce périmètre.

**Un bundle défectueux mais correctement signé.** La signature atteste une provenance, pas la qualité du code. Un appareil peut revenir à une version saine après des démarrages sans `notifyAppReady()`, et le tableau de bord peut arrêter les nouvelles livraisons. Cet arrêt ne rétablit pas les appareils qui ont déjà installé la version.

**La rediffusion d’un ancien bundle signé.** Sa signature reste valide : elle n’a pas de date d’expiration intégrée. Lors du choix normal d’une mise à jour, la vérification de version écarte un bundle plus ancien. L’URL signée du backend expire selon sa durée configurée, normalement 30 minutes, mais cela ne protège pas l’URL directe d’un objet FilesHub public déjà révélée. Conservez les contrôles de version et de signature.

**Une substitution conjointe des octets et de la somme.** Si le CDN seul change les octets, SHA-256 détecte l’écart. Si la valeur annoncée change également, la signature obligatoire fait encore échouer un bundle non signé par la clé de confiance.

**Une ancienne clé compromise.** Les binaires déjà publiés qui font confiance à cette clé continuent de le faire après sa rotation côté serveur. Leur retirer cette confiance demande une nouvelle version binaire. Consultez le [guide de rotation](/how-to/rotate-signing-keys).

**Les changements de code natif.** Un bundle OTA ne remplace pas le code natif compilé. Les bibliothèques `.dylib` et `.so` n’entrent pas dans ce parcours ; publiez une nouvelle version dans le store.

## Choix de l’algorithme

Native Update utilise RSA-SHA256, pris en charge par ses implémentations Node, Android, iOS et OpenSSL. Un autre algorithme demanderait une prise en charge par le signataire et par chaque vérificateur sur appareil.

La signature RSA-SHA256 est déterministe : le même ZIP signé deux fois par la même clé donne la même signature. Une signature RSA-4096 occupe 512 octets ; RSA-2048, 256 octets. Les deux utilisent RSASSA-PKCS1-v1_5 avec SHA-256. La version 5 n’accepte pas d’autre algorithme de signature.

## À retenir

SHA-256 contrôle la cohérence des octets. RSA-SHA256 authentifie le détenteur de la clé privée, lorsque l’appareil exige la signature et possède une clé publique de confiance. Ni l’un ni l’autre ne détecte un défaut fonctionnel dans du code correctement signé : associez-les au suivi des versions, au déploiement progressif et au retour à une version saine.

## Pour continuer

- [Modèle de sécurité](./security-model.md) : les autres contrôles et leurs limites.
- [Épinglage de certificat](/reference/sdk/security/certificate-pinning) : protection de la connexion.
- [Changer les clés de signature](/how-to/rotate-signing-keys) : procédure de rotation.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
