import {translate} from '@docusaurus/Translate';

/** One numbered step, with the page that covers it and, when there is one, the command to run. */
export type Step = { id: string; title: string; body: string; to: string; command?: string };
/** One setting passed to initialize(): the key as code, the sentence that explains it. */
export type Setting = { key: string; body: string };

/** What a machine and a phone need before the first install. */
export function beforeYouStart(): string[] {
  return [
    translate({id: 'home.setup.needs', message: 'Native Update v5 expects Node.js 24.16 or newer on the machine that builds your app, Capacitor 9 in the app, and iOS 16 or newer or Android 8.0 (API 26) or newer on the phones. Android builds use JDK 21 and Android Studio Hedgehog or newer. The installation guide lists each one with the reason for it.'}),
    translate({id: 'home.setup.source', message: 'You also need a place for releases to come from. The hosted service needs a Native Update account, which you open by signing in with Google on the product site. It gives you an app id, an API key for each app and the dashboard. If you run your own server instead, it has to answer the calls in the API contract, and you work without the dashboard.'}),
    translate({id: 'home.setup.otherStacks', message: 'React Native, Flutter and native Android or iOS apps use their own SDKs instead of this npm package. Their setup differs, and each has a guide below. Channels, rollouts and the dashboard work the same way for all of them.'}),
    translate({id: 'home.setup.codepush', message: 'Coming from CodePush in a Capacitor or Cordova app? A deployment becomes a channel, and a deployment key becomes an app API key. The migration guide installs Native Update beside CodePush, so both run until you remove the old one. React Native apps on react-native-code-push need a different path, because the bundle format differs.'}),
  ];
}

/** The first release of a Capacitor app, install to phone, in the order it really happens. */
export function firstRelease(): Step[] {
  return [
    {
      id: 'install',
      title: translate({id: 'home.release.install.title', message: 'Install the package'}),
      body: translate({id: 'home.release.install.body', message: 'Add the package and sync the native projects. On iOS the sync also runs pod install when Xcode is present.'}),
      to: '/getting-started/installation',
      command: 'yarn add native-update\nnpx cap sync',
    },
    {
      id: 'app',
      title: translate({id: 'home.release.app.title', message: 'Add the app in the dashboard'}),
      body: translate({id: 'home.release.app.body', message: 'Sign in on the product site and add an app. Copy its app id and API key. The key can be limited to your web origins, your Android package and its signing certificate, or your iOS bundle id.'}),
      to: '/how-to/restrict-api-keys',
    },
    {
      id: 'keys',
      title: translate({id: 'home.release.keys.title', message: 'Make a signing key pair'}),
      body: translate({id: 'home.release.keys.body', message: 'Do this once per app. The public key goes into the app. The private key stays out of git, in your own secret store or your CI secrets.'}),
      to: '/reference/cli/keys-generate',
      command: 'npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app',
    },
    {
      id: 'initialize',
      title: translate({id: 'home.release.init.title', message: 'Call initialize() at start'}),
      body: translate({id: 'home.release.init.body', message: 'Call it once when the app starts, with the settings in the next section. The settings are locked after that call. reset() clears them if you need to start again with other values.'}),
      to: '/getting-started/quick-start',
    },
    {
      id: 'ready',
      title: translate({id: 'home.release.ready.title', message: 'Confirm each good start'}),
      body: translate({id: 'home.release.ready.body', message: 'Call notifyAppReady() after the first screen has rendered. A new bundle that never makes this call is treated as failed after two cold starts, and the app goes back to the bundle before it.'}),
      to: '/how-to/roll-back-bundle',
    },
    {
      id: 'publish',
      title: translate({id: 'home.release.publish.title', message: 'Build, sign and publish'}),
      body: translate({id: 'home.release.publish.body', message: 'Build your web app, pack the output into a bundle, sign it and publish it to a channel. Publishing to the hosted service needs a management access token in NATIVE_UPDATE_TOKEN. That token is not the app’s API key, and it never goes into the app.'}),
      to: '/reference/cli/overview',
      command: [
        'npx native-update bundle create ./dist --version 1.0.1 --channel production',
        'npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip --key <private key file>',
        'npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip --app <app id> --version 1.0.1 --channel production --wait',
      ].join('\n'),
    },
    {
      id: 'watch',
      title: translate({id: 'home.release.watch.title', message: 'Watch it arrive, then take it back once'}),
      body: translate({id: 'home.release.watch.body', message: 'Open the app on a test phone. It checks its channel, downloads the bundle, checks the checksum and the signature, and applies it. Then stop delivery of that release from the dashboard while nothing is at stake, so the steps are familiar before a day when they matter.'}),
      to: '/tutorials/first-ota-update',
    },
  ];
}

/** The eight values most apps pass to initialize(). */
export function settings(): Setting[] {
  return [
    { key: 'appId', body: translate({id: 'home.config.appId', message: 'The app id the dashboard issued for this app. It must belong to the same app as the API key, or the check returns nothing.'}) },
    { key: 'serverUrl', body: translate({id: 'home.config.serverUrl', message: 'The address of your update server. For the hosted service it is https://nativeupdatebe.aoneahsan.com/api, and the package adds /v1/updates/check itself. Choose it here: setUpdateUrl() is deprecated and does nothing.'}) },
    { key: 'apiKey', body: translate({id: 'home.config.apiKey', message: 'The app’s API key from the dashboard. Devices send it with every check. It is a different thing from the access token the CLI uses to publish.'}) },
    { key: 'channel', body: translate({id: 'home.config.channel', message: 'The one channel this device checks, such as production or staging. Point a tester’s build at staging and it gets releases first.'}) },
    { key: 'autoUpdate', body: translate({id: 'home.config.autoUpdate', message: 'A legacy option kept in the settings shape, false by default. On Android and iOS, sync() only checks, so install with downloadUpdate() and then applyUpdate() at a moment your code chooses.'}) },
    { key: 'publicKey', body: translate({id: 'home.config.publicKey', message: 'The public key in PEM form, from the key pair you made. The device uses it to check each bundle’s RSA-SHA256 signature.'}) },
    { key: 'requireSignature', body: translate({id: 'home.config.requireSignature', message: 'Set it to true and an unsigned bundle is refused. Keep it on for anything real users run.'}) },
    { key: 'checksumAlgorithm', body: translate({id: 'home.config.checksum', message: 'SHA-256 or SHA-512. A bundle whose checksum does not match is never installed.'}) },
  ];
}

/** The life of one release, from upload to a confirmed start on a phone. */
export function updateFlow(): string[] {
  return [
    translate({id: 'home.flow.upload', message: 'You upload a signed bundle to one channel, with a version number higher than the one already out. The hosted service checks its checksum and signature in a job, and builds a delta when it can.'}),
    translate({id: 'home.flow.check', message: 'When the app checks, it sends its channel, its current version, its platform and a device id. The server answers with the newest release on that channel, but only if this device falls inside the rollout and runs a native build new enough for the bundle.'}),
    translate({id: 'home.flow.download', message: 'The app downloads over HTTPS: a delta when one applies, the full bundle when it does not. It checks the checksum and the signature against the public key it shipped with.'}),
    translate({id: 'home.flow.apply', message: 'The verified bundle is applied now, or staged for the next cold start, whichever your code chose.'}),
    translate({id: 'home.flow.confirm', message: 'The new bundle starts. If it calls notifyAppReady(), it stays. If two cold starts end without that call, the package restores the previous verified bundle, or the one shipped inside the app. There is no timer, so a slow start is not a failure.'}),
  ];
}
