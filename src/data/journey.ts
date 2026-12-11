/**
 * The dated steps `/about-developer` shows, oldest first, the same days the website's page shows. Each traces to a
 * record: the plugin repository's first commit (2025-07-08), the npm publish days of native-update 1.0.0, 2.0.0, 4.0.0
 * and 5.0.0, this docs repository's first commit (2026-05-10), and the day both SDKs reached pub.dev and npm.
 * `key` names the step's words under `aboutDev.journey.` in the website catalogue.
 */
export const JOURNEY = [
  { day: '2025-07-08', key: 'firstCommit' },
  { day: '2025-08-14', key: 'v1' },
  { day: '2026-04-18', key: 'v2' },
  { day: '2026-05-10', key: 'docs' },
  { day: '2026-08-05', key: 'v4' },
  { day: '2026-11-19', key: 'sdks' },
  { day: '2026-12-01', key: 'v5' },
] as const;
