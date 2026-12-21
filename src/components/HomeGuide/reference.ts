import {translate} from '@docusaurus/Translate';

/** A titled line that links to the page covering it in full. */
export type Item = { id: string; title: string; body: string; to: string };
/** A term the docs use, as the reader meets it. */
export type Term = { id: string; term: string; body: string };
/** A symptom, the likely cause and fix, and where the troubleshooting guide covers it. */
export type Fix = { id: string; title: string; code?: string; body: string; to: string };

/** What a release may carry on each stack. Store rules set the line; each guide states it. */
export function stacks(): Item[] {
  return [
    { id: 'capacitor', title: 'Capacitor', to: '/getting-started/installation', body: translate({id: 'home.stacks.capacitor', message: 'The whole web bundle: HTML, CSS, JavaScript and the assets beside them. New plugins and changes to native code go through the store.'}) },
    { id: 'react-native', title: 'React Native', to: '/frameworks/react-native', body: translate({id: 'home.stacks.reactNative', message: 'The JavaScript bundle and its assets, loaded before React starts, on Android and iOS. Each upload names the app version it was built for, so no phone receives JavaScript that calls native code it lacks.'}) },
    { id: 'flutter', title: 'Flutter', to: '/frameworks/flutter', body: translate({id: 'home.stacks.flutter', message: 'The files the app reads, such as images, configuration and text. Dart code can travel only to Android apps installed outside Google Play, through bundle flutter-patch. Version 1.2.0 on pub.dev covers Android; iOS support comes with 1.4.0, which is not on pub.dev yet.'}) },
    { id: 'android', title: translate({id: 'home.stacks.android.title', message: 'Native Android'}), to: '/frameworks/native-android', body: translate({id: 'home.stacks.android', message: 'The files a Kotlin app reads, with delta downloads when they help, and Play’s immediate update when a release needs new native code.'}) },
    { id: 'ios', title: translate({id: 'home.stacks.ios.title', message: 'Native iOS'}), to: '/frameworks/native-ios', body: translate({id: 'home.stacks.ios', message: 'The signed files a UIKit or SwiftUI app reads, with delta downloads. Never Swift code: Apple does not allow code downloaded after review.'}) },
  ];
}

/** The two places releases can come from. `{apps}` and `{mau}` are the Free plan's limits. */
export function serverChoice(apps: string, mau: string): string[] {
  return [
    translate({id: 'home.server.hosted', message: 'The hosted service gives you the dashboard, channels, staged rollouts, analytics, the job log, API key limits and the update floor. Its Free plan covers {apps} apps and {mau} monthly active users, and the paid plans raise those limits.'}, {apps, mau}),
    translate({id: 'home.server.own', message: 'Your own server is any HTTPS backend that answers the calls in the API contract. The package works the same against either, and the checks on the device do not change: checksum, signature and rollback. What you give up is the dashboard, so eligibility, rollouts and limits become your own code. The small Express example shows the calls; it is a starting point, not a production server.'}),
  ];
}

/** The version these docs describe, the end date for 4.x and the floor. `{version}` is the published package. */
export function versionLine(version: string): string[] {
  return [
    translate({id: 'home.versions.line', message: 'These docs describe native-update {version}, in version 5, the one major we maintain. New features and fixes land in 5 only. Version 4, for Capacitor 8, takes security fixes until 14 February 2027 and nothing after that, so plan the move to Capacitor 9 before then.'}, {version}),
    translate({id: 'home.versions.floor', message: 'From 5.1.0 you can set an update floor: the oldest version each platform of your app still accepts. A device below it first tries to update itself, then shows the notice your app draws, and in block mode a full-screen prompt to update. Set it in the dashboard, or with native-update floor set from CI.'}),
  ];
}

/** Eleven words a reader meets on almost every page here. */
export function terms(): Term[] {
  return [
    { id: 'bundle', term: translate({id: 'home.terms.bundle.term', message: 'Bundle'}), body: translate({id: 'home.terms.bundle', message: 'A ZIP made from your app’s build output, with a version, a checksum and a signature. Up to 100 MB compressed and 500 MB uncompressed.'}) },
    { id: 'channel', term: translate({id: 'home.terms.channel.term', message: 'Channel'}), body: translate({id: 'home.terms.channel', message: 'A named line of releases. Each device checks exactly one.'}) },
    { id: 'rollout', term: translate({id: 'home.terms.rollout.term', message: 'Rollout'}), body: translate({id: 'home.terms.rollout', message: 'The share of devices offered a release at their next check. A device outside it correctly reports that it is up to date.'}) },
    { id: 'stop-delivery', term: translate({id: 'home.terms.stop.term', message: 'Stop delivery'}), body: translate({id: 'home.terms.stop', message: 'Sets a release’s rollout to 0%. No new device picks it up; devices already on it keep it until a fixed release arrives.'}) },
    { id: 'rollback', term: translate({id: 'home.terms.rollback.term', message: 'Rollback'}), body: translate({id: 'home.terms.rollback', message: 'Going back to the last bundle that worked. The package does it on its own after two cold starts without a confirmed start. It cannot undo native code or data the bad bundle already wrote.'}) },
    { id: 'notify-app-ready', term: 'notifyAppReady()', body: translate({id: 'home.terms.ready', message: 'The call that marks the running bundle as good. Make it after the first screen renders.'}) },
    { id: 'delta', term: translate({id: 'home.terms.delta.term', message: 'Delta'}), body: translate({id: 'home.terms.delta', message: 'A download of only the files that changed, in the NUDELTA/1 format. The full bundle is the fallback.'}) },
    { id: 'api-key', term: translate({id: 'home.terms.key.term', message: 'App API key'}), body: translate({id: 'home.terms.key', message: 'The key a device sends with each check. Limit it to your origins, your Android package or your iOS bundle id.'}) },
    { id: 'cold-start', term: translate({id: 'home.terms.cold.term', message: 'Cold start'}), body: translate({id: 'home.terms.cold', message: 'The app starting from closed, not returning from the background. Rollback counts these.'}) },
    { id: 'next-start', term: translate({id: 'home.terms.next.term', message: 'Next start'}), body: translate({id: 'home.terms.next', message: 'Staging a verified bundle so it loads at the next cold start instead of now, for work that must finish without a reload.'}) },
    { id: 'access-token', term: translate({id: 'home.terms.token.term', message: 'Access token'}), body: translate({id: 'home.terms.token', message: 'A nu_pat_ token for the CLI, CI and the public API. It reaches only the apps you pick, and you can revoke it in one step.'}) },
  ];
}

/** Start from what you see; each line points at the part of the guide that covers it. */
export function fixes(): Fix[] {
  return [
    { id: 'no-update', to: '/how-to/troubleshooting', title: translate({id: 'home.fix.none.title', message: 'No update is offered'}), body: translate({id: 'home.fix.none', message: 'Check that the device’s channel matches the upload, that the app id and key belong to the same app, that the new version is higher, and that the device falls inside the rollout. A direct request to /v1/updates/check shows whether the server has anything to offer.'}) },
    { id: 'download', to: '/how-to/troubleshooting', title: translate({id: 'home.fix.download.title', message: 'The download stops'}), body: translate({id: 'home.fix.download', message: 'Watch the downloadProgress and updateStateChanged events. Plain http download addresses are refused; serve bundles over HTTPS, and retry with a pause between attempts.'}) },
    { id: 'checksum', to: '/how-to/troubleshooting', title: translate({id: 'home.fix.checksum.title', message: 'The checksum fails'}), code: 'VERIFICATION_ERROR', body: translate({id: 'home.fix.checksum', message: 'The bundle changed after it was signed. Build and sign it again instead of retrying the same file.'}) },
    { id: 'signature', to: '/how-to/rotate-signing-keys', title: translate({id: 'home.fix.signature.title', message: 'The signature fails'}), code: 'SIGNATURE_ERROR', body: translate({id: 'home.fix.signature', message: 'The public key in the app does not pair with the private key that signed the bundle. If you changed keys, follow the key rotation guide.'}) },
    { id: 'rolled-back', to: '/how-to/troubleshooting', title: translate({id: 'home.fix.rolledBack.title', message: 'The app went back to the old version'}), body: translate({id: 'home.fix.rolledBack', message: 'The new bundle never called notifyAppReady(), so the package rolled it back after two cold starts. Make the call after the first screen renders.'}) },
    { id: 'native', to: '/how-to/troubleshooting', title: translate({id: 'home.fix.native.title', message: 'A bundle needs a newer native build'}), body: translate({id: 'home.fix.native', message: 'The server does not offer a bundle whose minimum native version is above the device’s. Ship the store update first.'}) },
    { id: 'network', to: '/getting-started/quick-start', title: translate({id: 'home.fix.network.title', message: 'The server cannot be reached'}), code: 'NETWORK_ERROR', body: translate({id: 'home.fix.network', message: 'The device cannot reach serverUrl. Open it from the phone itself; on iOS, App Transport Security blocks plain http.'}) },
    { id: 'quota', to: '/getting-started/quick-start', title: translate({id: 'home.fix.quota.title', message: 'The phone has no room for the bundle'}), code: 'QUOTA_EXCEEDED', body: translate({id: 'home.fix.quota', message: 'The local cache is full. Remove old bundles with delete() before the next download.'}) },
    { id: 'not-implemented', to: '/getting-started/installation', title: translate({id: 'home.fix.plugin.title', message: 'The plugin is not implemented on Android or iOS'}), body: translate({id: 'home.fix.plugin', message: 'The native sources were not picked up. Run npx cap sync again and clean the native build.'}) },
    { id: 'stuck', to: '/how-to/set-an-update-floor', title: translate({id: 'home.fix.stuck.title', message: 'Some phones never update'}), body: translate({id: 'home.fix.stuck', message: 'Set an update floor. Devices below it try to update themselves, and the ones that stay stuck send a report with their last update attempts.'}) },
  ];
}

/** The checks worth doing before a release reaches real users. */
export function beforeProduction(): Item[] {
  return [
    { id: 'test', to: '/how-to/test-bundles-locally', title: translate({id: 'home.prod.test.title', message: 'Test a bundle on a real phone'}), body: translate({id: 'home.prod.test', message: 'bundle verify checks the signature against your public key, and nothing more. It does not prove the JavaScript runs or that a phone can install the bundle. For that, publish to a test channel, install a test build pointed at it, and step through checkForUpdate(), downloadUpdate(), applyUpdate() and notifyAppReady() on the device. Send a bundle with the wrong signature too, and confirm it is refused.'}) },
    { id: 'restrict', to: '/how-to/restrict-api-keys', title: translate({id: 'home.prod.restrict.title', message: 'Know what a key restriction protects'}), body: translate({id: 'home.prod.restrict', message: 'Limiting an app key to your origins, package or bundle id stops casual reuse and quota abuse. It is not attestation: a client outside a browser can send any origin or app header it likes. Treat a key that ships inside an app as a client credential with limits, never as a server secret.'}) },
    { id: 'rotate', to: '/how-to/rotate-signing-keys', title: translate({id: 'home.prod.rotate.title', message: 'Change a signing key without stranding phones'}), body: translate({id: 'home.prod.rotate', message: 'Installed apps trust the public key they shipped with. The rotation guide moves you to a new key while the apps already on phones keep accepting your releases.'}) },
    { id: 'rollback-limits', to: '/how-to/roll-back-bundle', title: translate({id: 'home.prod.limits.title', message: 'Know what a rollback cannot do'}), body: translate({id: 'home.prod.limits', message: 'A rollback swaps the bundle only. It does not take back a native change that shipped through the store, reach a phone that is offline, or undo data the bad bundle already wrote. Plan the clean-up an incident needs alongside it.'}) },
    { id: 'ci', to: '/how-to/ci-cd-github-actions', title: translate({id: 'home.prod.ci.title', message: 'Release from CI'}), body: translate({id: 'home.prod.ci', message: 'Keep the private key and the access token as CI secrets. Build and verify on every change, publish to a test channel first, and promote to production once the test channel looks right.'}) },
    { id: 'automate', to: '/developers', title: translate({id: 'home.prod.automate.title', message: 'Drive it from a script or an AI app'}), body: translate({id: 'home.prod.automate', message: 'Whatever you do to a release in the dashboard, you can also do with a nu_pat_ access token and the public API, or from an AI app over MCP with the permissions you tick. Signed webhooks tell your own server when something changes. A token deletes nothing unless you gave it a delete permission.'}) },
  ];
}
