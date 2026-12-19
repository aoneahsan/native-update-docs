import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

/**
 * Sidebar layout for native-update docs.
 *
 * Sections marked "(Batch N)" are populated in the indicated batch of the
 * docs-site project plan. Empty categories show only existing pages until
 * later batches add the missing files.
 */
const sidebars: SidebarsConfig = {
  mainSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      collapsed: false,
      items: [
        'getting-started/installation',
        'getting-started/quick-start',
        // 'getting-started/configuration',  // Batch 4
      ],
    },
    {
      type: 'category',
      label: 'Dashboard',
      collapsed: true,
      items: ['dashboard/ai-assistants', 'dashboard/jobs', 'dashboard/referrals', 'dashboard/support'],
    },
    {
      type: 'category',
      label: 'SDK Reference',
      collapsed: false,
      items: [
        {
          type: 'category',
          label: 'Live Update (OTA)',
          collapsed: true,
          items: [
            'reference/sdk/live-update/overview',
            'reference/sdk/live-update/methods',
            'reference/sdk/live-update/types',
            'reference/sdk/live-update/enums',
            'reference/sdk/live-update/events',
            'reference/sdk/live-update/config',
          ],
        },
        {
          type: 'category',
          label: 'App Update',
          collapsed: true,
          items: [
            'reference/sdk/app-update/overview',
            'reference/sdk/app-update/methods',
            'reference/sdk/app-update/types',
            'reference/sdk/app-update/events',
            'reference/sdk/app-update/config',
          ],
        },
        {
          type: 'category',
          label: 'App Review',
          collapsed: true,
          items: [
            'reference/sdk/app-review/overview',
            'reference/sdk/app-review/methods',
            'reference/sdk/app-review/config',
          ],
        },
        {
          type: 'category',
          label: 'Background Update',
          collapsed: true,
          items: [
            'reference/sdk/background-update/overview',
            'reference/sdk/background-update/methods',
            'reference/sdk/background-update/config',
            'reference/sdk/background-update/events',
          ],
        },
        {
          type: 'category',
          label: 'Security',
          collapsed: true,
          items: [
            'reference/sdk/security/overview',
            'reference/sdk/security/error-codes',
            'reference/sdk/security/certificate-pinning',
          ],
        },
        {
          type: 'category',
          label: 'Core',
          collapsed: true,
          items: [
            'reference/sdk/core/lifecycle',
            'reference/sdk/core/config',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'CLI Reference',
      collapsed: true,
      items: [
        'reference/cli/overview',
        'reference/cli/init',
        'reference/cli/keys-generate',
        'reference/cli/bundle-create',
        'reference/cli/bundle-sign',
        'reference/cli/bundle-verify',
        'reference/cli/bundle-flutter-patch',
        'reference/cli/server-start',
        'reference/cli/monitor',
        'reference/cli/backend-create',
        'reference/cli/deploy',
      ],
    },
    {
      type: 'category',
      label: 'Developers',
      collapsed: true,
      link: { type: 'doc', id: 'developers/index' },
      items: [
        'developers/access-tokens',
        'developers/api',
        'developers/assistants',
        'developers/webhooks',
        'developers/two-step-sign-in',
        'developers/changelog',
      ],
    },
    {
      type: 'category',
      label: 'Public API',
      collapsed: true,
      items: [
        'public-api/overview',
        'public-api/endpoints',
        'public-api/async-jobs',
      ],
    },
    {
      type: 'category',
      label: 'Backend',
      collapsed: true,
      items: [
        'backend/overview',
        'backend/node-express-minimal',
        'backend/api-contract',
      ],
    },
    {
      type: 'category',
      label: 'Platforms',
      collapsed: true,
      items: [
        'platforms/android',
        'platforms/ios',
        'platforms/web',
      ],
    },
    {
      type: 'category',
      label: 'Other frameworks',
      collapsed: true,
      items: ['frameworks/native-android', 'frameworks/native-ios', 'frameworks/react-native', 'frameworks/flutter'],
    },
    {
      type: 'category',
      label: 'Tutorials',
      collapsed: true,
      items: [
        'tutorials/first-ota-update',
      ],
    },
    {
      type: 'category',
      label: 'How-to guides',
      collapsed: true,
      items: [
        'how-to/manage-channels',
        'how-to/restrict-api-keys',
        'how-to/rotate-signing-keys',
        'how-to/roll-back-bundle',
        'how-to/set-an-update-floor',
        'how-to/migrate-from-codepush',
        'how-to/ci-cd-github-actions',
        'how-to/test-bundles-locally',
        'how-to/troubleshooting',
      ],
    },
    {
      type: 'category',
      label: 'White-label & licensing',
      collapsed: true,
      link: { type: 'doc', id: 'white-label/overview' },
      items: ['white-label/delivery', 'white-label/setup', 'white-label/updates', 'white-label/verify', 'white-label/faq'],
    },
    {
      type: 'category',
      label: 'Moving to Native Update',
      collapsed: true,
      items: [
        'compare/index',
        'compare/capgo',
        'compare/capawesome-cloud',
        'compare/ionic-appflow',
        'compare/capawesome-app-update-review',
        'compare/expo-eas-update',
        'compare/shorebird',
        'compare/revopush',
        'compare/codepushgo',
        'compare/cresc',
        'compare/stallion',
        'compare/codemagic-patch',
        'compare/appcircle-codepush',
        'compare/appsonair',
        'compare/hot-updater',
        'compare/code-push-server',
      ],
    },
    {
      type: 'category',
      label: 'Concepts',
      collapsed: true,
      items: [
        'concepts/how-ota-updates-work',
        'concepts/bundle-integrity-and-signing',
        'concepts/update-strategies-compared',
        'concepts/architecture',
        'concepts/security-model',
        'concepts/error-handling-philosophy',
      ],
    },
    // {
    //   type: 'category',
    //   label: 'SDK Reference (placeholder for later batches)',
    //   collapsed: true,
    //   items: [
    //     {
    //       type: 'category',
    //       label: 'Background Update',  // Batch 4
    //       items: [
    //         'reference/sdk/background-update/overview',
    //         'reference/sdk/background-update/methods',
    //         'reference/sdk/background-update/config',
    //         'reference/sdk/background-update/events',
    //       ],
    //     },
    //     {
    //       type: 'category',
    //       label: 'Security',  // Batch 4
    //       items: [
    //         'reference/sdk/security/overview',
    //         'reference/sdk/security/error-codes',
    //         'reference/sdk/security/certificate-pinning',
    //       ],
    //     },
    //     {
    //       type: 'category',
    //       label: 'Core',  // Batch 4
    //       items: [
    //         'reference/sdk/core/lifecycle',
    //         'reference/sdk/core/config',
    //       ],
    //     },
    //   ],
    // },
    'ai-integration',
    'changelog',
    {
      type: 'category',
      label: 'About',
      collapsed: true,
      items: ['about-the-author'],
    },
  ],
};

export default sidebars;
