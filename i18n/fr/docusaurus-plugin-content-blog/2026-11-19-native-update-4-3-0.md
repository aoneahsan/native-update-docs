---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Notes de version 4.3.0 : chaque vérification indique son SDK et sa version, et le serveur ne propose que les bundles que ce SDK peut exécuter."
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 a été publié sur npm le 19 novembre 2026. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [4.3.0] - 2026-11-19

Le protocole de mise à jour identifie désormais le SDK appelant. Il prépare les SDK Android natif, Flutter et React Native qui partagent cette licence et ce backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Ajouté

- **Chaque contrôle transmet `X-Client-Sdk: capacitor` et `X-Sdk-Version`**, sur Web, Android et iOS. Le serveur ne propose alors que les versions utilisables par ce plugin.
- **`payloadType` dans la réponse de contrôle** ; une application Capacitor ne reçoit que `web_bundle`.
- **CLI `deploy --payload-type <web_bundle|assets>`** avec `web_bundle` par défaut, et champ `payload_type` équivalent dans l’API de gestion (OpenAPI 1.2.0).

### Serveur

- Les versions portent un `payload_type`. Un bundle `assets` n’est jamais proposé à Capacitor ou React Native ; un `web_bundle` n’est jamais proposé aux SDK Android, Flutter ou iOS natifs (`PAYLOAD_NOT_SUPPORTED`). Un client antérieur à cet en-tête est traité comme Capacitor et continue de recevoir ses bundles Web.
- La fiche de l’appareil conserve le SDK déclaré et sa version.
