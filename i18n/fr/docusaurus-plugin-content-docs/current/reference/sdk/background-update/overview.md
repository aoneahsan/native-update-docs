---
sidebar_position: 1
title: Mises à jour en arrière-plan — présentation
description: "Vérifiez la disponibilité des versions lorsque l’application Capacitor est fermée, avec des notifications facultatives selon les possibilités d’Android et d’iOS."
keywords: [Native Update arrière-plan, Capacitor WorkManager, BGTaskScheduler, vérification OTA, notification]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Mises à jour en arrière-plan — présentation

**L’API Background Update peut vérifier la disponibilité de nouvelles versions lorsque l’application Capacitor est en arrière-plan ou fermée.** Android utilise `WorkManager` et iOS `BGTaskScheduler`. Le système choisit quand la tâche peut tourner, selon le réseau, la batterie et l’usage de l’appareil. Une notification native peut ensuite signaler une version trouvée.

Cette page donne le principe général. Consultez les [méthodes](./methods.md), la [configuration](./config.md) et les [événements](./events.md) pour les signatures complètes.

## Quand l’utiliser ?

| Besoin | Adapté ? | Précision |
|---|---|---|
| Vérifier même quand l’application est fermée | Oui | Le système planifie la tâche native. |
| Vérifier seulement sur Wi-Fi avant l’ouverture | Android seulement | `requireWifi: true` impose un réseau non facturé sur Android ; iOS ne l’applique pas. Téléchargez et installez dans un parcours de premier plan. |
| Signaler une version par notification | Oui | Configurez `notificationPreferences` et demandez `POST_NOTIFICATIONS` sur Android 13 ou plus récent. |
| Vérifier toutes les 30 secondes | Non | Android impose au moins 15 minutes à la planification périodique ; iOS choisit ses propres créneaux. |
| Garantir une installation à une heure précise | Non | La planification est opportuniste. Vérifiez aussi au lancement avec [`checkForUpdate()`](../live-update/methods.md#checkforupdate). |

## Comportement par plateforme

| Aspect | Android | iOS | Web |
|---|---|---|---|
| Mécanisme | `WorkManager` et `PeriodicWorkRequest` | `BGTaskScheduler` et `BGAppRefreshTask` | Aucun planificateur dans le plugin web exporté ; `scheduleBackgroundCheck()` échoue. |
| Intervalle minimal | 15 minutes, avec retards possibles | Décidé par le système, sans cadence garantie | Vérification planifiée non prise en charge. |
| Réseau non facturé | `NetworkType.UNMETERED` si `requireWifi: true` | `requireWifi` non appliqué par le planificateur actuel | Type de réseau non déterminé de façon fiable. |
| Batterie | Contrainte `requiresBatteryNotLow` | Créneaux choisis par iOS | Sans objet. |
| Arrêt forcé | Bloque les tâches jusqu’à la prochaine ouverture | Suspend les tâches jusqu’à la prochaine ouverture | Sans objet. |
| Autorisation de notification | `POST_NOTIFICATIONS` à partir d’Android 13 | Autorisation iOS | Notifications planifiées non prises en charge. |

`checkInterval` est une demande de planification, jamais une heure garantie.

## Déroulement d’une vérification

Quand le système lance la tâche, le SDK vérifie les conditions de réseau et de batterie, puis les types de mises à jour sélectionnés. S’il trouve une version, il produit un résultat et éventuellement une notification. L’application décide plus tard, au premier plan, quand télécharger et appliquer le bundle.

```mermaid
flowchart TD
    A[Le système lance la tâche] --> B{Réseau disponible ?}
    B -- Non --> Z[Reporter]
    B -- Oui --> C{Batterie suffisante ?}
    C -- Non --> Z
    C -- Oui --> D[Vérifier les types demandés]
    D --> E{Version trouvée ?}
    E -- Non --> F[Enregistrer la vérification et terminer]
    E -- Oui --> G[Résultat et notification éventuelle]
    G --> H[L’application télécharge et applique au premier plan]
```

- Sur Android, `requireWifi` utilise `NetworkType.UNMETERED`. Le planificateur iOS actuel ne vérifie pas ce champ.
- `minimumBatteryLevel` est accepté dans la configuration mais n’est pas appliqué par les tâches natives actuelles.
- `respectBatteryOptimization` pilote sur Android la contrainte `requiresBatteryNotLow`. Le mettre à `false` retire cette contrainte ; cela ne demande pas d’exemption des optimisations de batterie.

## Intégration minimale

1. Appelez `enableBackgroundUpdates()` au démarrage de l’application. Le SDK conserve la configuration ; un appel par `appId` suffit.
2. Donnez `checkInterval` en millisecondes et prévoyez des retards. Même `900_000` peut être exécuté plus tard sur Android ; iOS peut attendre plusieurs heures.
3. Au lancement ou à la reprise, appelez aussi `checkForUpdate()`, puis téléchargez et appliquez explicitement la version au moment adapté.
4. Avant de dépendre d’une notification, appelez [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) et prévoyez un parcours sans notification si l’accès est refusé.

## Exemple d’intégration

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000, // 6 h demandées ; le système décide.
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Mise à jour disponible',
    description: 'Une nouvelle version de l’application est prête.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Redémarrer', updateLater: 'Plus tard', dismiss: 'Fermer' },
  },
});
```

## Questions fréquentes

### À quelle fréquence la tâche s’exécute-t-elle ?

Aucune plateforme ne promet un intervalle fixe. Android peut reporter `WorkManager` à cause de Doze, du réseau, de la batterie ou de l’usage. iOS choisit des créneaux opportunistes et peut en ignorer certains. Vérifiez de nouveau lorsque l’application s’ouvre.

### Puis-je déclencher une vérification immédiate ?

[`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) demande une vérification. Sur Android, il ajoute une tâche unique à `WorkManager` et retourne avant le résultat. Sur iOS, l’appel attend le contrôle. Pour un bouton « Vérifier les mises à jour » qui attend un résultat immédiat sur les deux plateformes, utilisez `checkForUpdate()`.

### L’autorisation de notification est-elle nécessaire ?

Uniquement pour afficher une notification native. La vérification fonctionne sans elle. Android 13 et les versions suivantes demandent `POST_NOTIFICATIONS` à l’exécution ; iOS demande aussi une autorisation. Sur les versions Android plus anciennes, elle est accordée à l’installation.

### La vérification consomme-t-elle beaucoup de batterie ?

Les systèmes limitent leurs tâches en arrière-plan. Android peut exiger un réseau non facturé et, par défaut, une batterie non faible. Les tâches natives actuelles vérifient la disponibilité ; elles ne téléchargent pas les bundles en arrière-plan.

### Et si l’application est arrêtée de force ?

Sur iOS, une fermeture forcée suspend la planification jusqu’à la réouverture. L’action Android **Force stop** arrête également les tâches `WorkManager`. Retirer simplement l’application de la liste des récentes est différent.

### Puis-je y exécuter une autre tâche ?

Non. Cette API ne sert qu’à vérifier les types de mises à jour choisis dans `updateTypes`. Pour un autre travail en arrière-plan, utilisez un plugin Capacitor adapté.

<div className="nu-author-card">
Référence entretenue par l’équipe Native Update. Source des types : <code>src/definitions.ts</code>. Une divergence ? <a href="https://nativeupdate.aoneahsan.com/contact">Écrivez-nous</a>.
</div>
