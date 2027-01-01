/**
 * Every place Native Update is released — the ONLY place a store or surface URL lives in this docs site
 * (standard aoneahsan-cccs-platform-links). Each surface passed its release proof on `verified`:
 * npm answers `npm view native-update version` (4.4.x), the dashboard and this site answered 200; on 2026-12-22 the pub.dev
 * API answered native_update 1.4.0; on 2026-12-11 the npm registry native-update-react-native 1.2.0; on 2026-12-22 the public Swift
 * repository answered with its tag 1.4.0; on 2027-01-01 the npm registry native-update-client 1.0.0.
 */
export type PlatformId = 'npm' | 'flutter' | 'react-native' | 'swift' | 'client' | 'web' | 'docs';

export interface Platform {
  id: PlatformId;
  /** Store or surface name (a proper name, not copy). */
  name: string;
  href: string;
  /** What this surface is for, in Native Update's words. */
  title: string;
  text: string;
  cta: string;
  primary?: boolean;
  verified: string;
}

export const PLATFORMS: readonly Platform[] = [
  {id: 'npm', name: 'Capacitor plugin', href: 'https://www.npmjs.com/package/native-update', title: 'npm install native-update', text: 'The Capacitor plugin: signed over-the-air updates, Play in-app updates and in-app review in your app.', cta: 'View on npm', primary: true, verified: '2026-11-20'},
  {id: 'flutter', name: 'Flutter SDK', href: 'https://pub.dev/packages/native_update', title: 'flutter pub add native_update', text: 'For Flutter apps: assets such as images and config update over the air. Dart code in a Google Play app still ships through the store.', cta: 'View on pub.dev', verified: '2026-12-11'},
  {id: 'react-native', name: 'React Native SDK', href: 'https://www.npmjs.com/package/native-update-react-native', title: 'npm install native-update-react-native', text: 'For React Native apps: the JavaScript bundle updates over the air, signed and checked like every release.', cta: 'View on npm', verified: '2026-12-11'},
  {id: 'swift', name: 'Swift SDK', href: 'https://github.com/aoneahsan/native-update-ios', title: 'github.com/aoneahsan/native-update-ios', text: 'For Swift and SwiftUI apps on iOS 16 or later: images, config and the other files your app reads update over the air, never code. Add it in Xcode with Swift Package Manager.', cta: 'View on GitHub', verified: '2026-12-22'},
  {id: 'client', name: 'Desktop and extension client', href: 'https://www.npmjs.com/package/native-update-client', title: 'npm install native-update-client', text: 'For Tauri desktop apps and browser extensions: the lowest version you still accept. An older copy gets a notice and tries to update again, and you get a report when that fails.', cta: 'View on npm', verified: '2027-01-01'},
  {id: 'web', name: 'Dashboard', href: 'https://nativeupdate.com', title: 'The dashboard', text: 'Your apps, channels, bundles and releases, the plans, and your keys.', cta: 'Open the dashboard', verified: '2026-11-20'},
  {id: 'docs', name: 'Documentation', href: 'https://docs.nativeupdate.com', title: 'These docs', text: 'A quick start, the SDK reference, and the CLI.', cta: 'Read the docs', verified: '2026-11-20'},
];

/** This site is the docs surface. */
export const CURRENT_SURFACE: PlatformId = 'docs';
export const OTHER_PLATFORMS: readonly Platform[] = PLATFORMS.filter((platform) => platform.id !== CURRENT_SURFACE);
export const PRIMARY_PLATFORM: Platform = PLATFORMS.find((platform) => platform.primary) ?? PLATFORMS[0];
export function platformHref(id: PlatformId): string {
  const found = PLATFORMS.find((platform) => platform.id === id);
  if (!found) throw new Error(`Unknown platform: ${id}`);
  return found.href;
}
/** `/apps` changes only when this list does: its sitemap date is the newest proof date. */
export const APPS_LASTMOD: string = PLATFORMS.map((platform) => platform.verified).sort().at(-1) ?? '2026-11-20';
