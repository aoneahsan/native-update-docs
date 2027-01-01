import { translate } from '@docusaurus/Translate';
import type { PlatformId } from '@site/src/data/platforms';

/** One released surface in the reader's language. A package's title is its install line, which stays as written. */
export interface PlatformCopy {
  readonly name: string;
  readonly title?: string;
  readonly text: string;
  readonly cta?: string;
}

/**
 * Every surface's words, for `/apps` and the home hero. Called while rendering, so the locale's translations are in.
 *
 * @returns the words, keyed by platform id
 */
export function platformCopy(): Readonly<Record<PlatformId, PlatformCopy>> {
  return {
    npm: {
      name: translate({ id: 'apps.npm.name', message: 'Capacitor plugin' }),
      text: translate({ id: 'apps.npm.text', message: 'The Capacitor plugin: signed over-the-air updates, Play in-app updates and in-app review in your app.' }),
      cta: translate({ id: 'apps.npm.cta', message: 'View on npm' }),
    },
    flutter: {
      name: translate({ id: 'apps.flutter.name', message: 'Flutter SDK' }),
      text: translate({ id: 'apps.flutter.text', message: 'For Flutter apps: assets such as images and config update over the air. Dart code in a Google Play app still ships through the store.' }),
      cta: translate({ id: 'apps.flutter.cta', message: 'View on pub.dev' }),
    },
    'react-native': {
      name: translate({ id: 'apps.react-native.name', message: 'React Native SDK' }),
      text: translate({ id: 'apps.react-native.text', message: 'For React Native apps: the JavaScript bundle updates over the air, signed and checked like every release.' }),
      cta: translate({ id: 'apps.react-native.cta', message: 'View on npm' }),
    },
    swift: {
      name: translate({ id: 'apps.swift.name', message: 'Swift SDK' }),
      text: translate({ id: 'apps.swift.text', message: 'For Swift and SwiftUI apps on iOS 16 or later: images, config and the other files your app reads update over the air, never code. Add it in Xcode with Swift Package Manager.' }),
      cta: translate({ id: 'apps.swift.cta', message: 'View on GitHub' }),
    },
    client: {
      name: translate({ id: 'apps.client.name', message: 'Desktop and extension client' }),
      text: translate({ id: 'apps.client.text', message: 'For Tauri desktop apps and browser extensions: the lowest version you still accept. An older copy gets a notice and tries to update again, and you get a report when that fails.' }),
      cta: translate({ id: 'apps.client.cta', message: 'View on npm' }),
    },
    web: {
      name: translate({ id: 'apps.web.name', message: 'Dashboard' }),
      title: translate({ id: 'apps.web.title', message: 'The dashboard' }),
      text: translate({ id: 'apps.web.text', message: 'Your apps, channels, bundles and releases, the plans, and your keys.' }),
      cta: translate({ id: 'apps.web.cta', message: 'Open the dashboard' }),
    },
    docs: {
      name: translate({ id: 'apps.docs.name', message: 'Documentation' }),
      title: translate({ id: 'apps.docs.title', message: 'These docs' }),
      text: translate({ id: 'apps.docs.text', message: 'A quick start, the SDK reference, and the CLI.' }),
    },
  };
}
