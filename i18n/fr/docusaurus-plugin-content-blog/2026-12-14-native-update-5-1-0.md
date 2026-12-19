---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Notes de version 5.1.0 : la version minimale, la plus ancienne que chaque plateforme de votre application accepte encore, avec des avis, un rapport d’appareil en retard et un mode blocage."
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0 a été publié sur npm le 14 décembre 2026. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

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
