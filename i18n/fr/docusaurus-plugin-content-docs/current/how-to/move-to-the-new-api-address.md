---
sidebar_position: 9
title: "Passer à la nouvelle adresse de l’API"
description: "Le serveur de Native Update est maintenant sur api.nativeupdate.com et l’ancienne adresse répond toujours. Quoi changer dans votre application, vos scripts et vos applications d’IA, et quand."
keywords: [adresse api native-update, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# Passer à la nouvelle adresse de l’API

Le 24 décembre 2026, notre serveur est passé à `https://api.nativeupdate.com`. L’adresse précédente, `https://nativeupdatebe.aoneahsan.com`, répond toujours à chaque requête : une application publiée l’an dernier reçoit donc encore ses mises à jour aujourd’hui.

Nous voulons éteindre l’ancienne un jour. Ce sera seulement après un mois entier sans aucun appel, et votre tableau de bord vous prévient si quelque chose chez vous l’utilise encore.

## Ce qui change, ce qui ne change pas

| Où c’est réglé | Avant | Maintenant |
|---|---|---|
| `serverUrl` dans votre application | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, si vous l’utilisez | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` ou `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| API de gestion | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| Applications d’IA (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

Les identifiants d’application, clés API, jetons d’accès et clés de signature restent les mêmes. Vos webhooks aussi : c’est nous qui vous appelons, et la signature est calculée de la même façon.

## Votre application

Changez `serverUrl`. Si vous utilisez `allowedHosts`, changez-le dans la même version, car les bundles se téléchargent depuis l’adresse que votre application appelle.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

Publiez-le avec votre prochaine version sur le store, ou envoyez-le en mise à jour en direct. Dans ce cas, faites-la s’appliquer au prochain démarrage et non en pleine session : la configuration est verrouillée dès que `initialize()` a été exécuté.

Les personnes qui ne mettent pas à jour restent sur l’ancienne adresse, et elle continue de fonctionner pour elles.

## Les scripts et la CLI

Si vous n’avez jamais indiqué de serveur, mettez `native-update` à jour et c’est réglé : la nouvelle adresse est la valeur par défaut de la CLI. Sinon, changez `NATIVE_UPDATE_SERVER` ou `--server`. Tant qu’elle pointe vers l’ancienne, la CLI écrit une ligne sur stderr ; la sortie que vous analysez ne change donc pas.

## Les applications d’IA

Retirez Native Update de Claude, ChatGPT ou Cursor, puis ajoutez-le de nouveau avec la nouvelle adresse. Les étapes pour chacune sont dans [Connecter une application d’IA](../developers/assistants.md).

## Comment savoir si c’est bon ?

Chaque réponse de l’ancienne adresse porte un en-tête `Deprecation` et un `Link` vers le même chemin sur la nouvelle. La nouvelle n’envoie ni l’un ni l’autre.
