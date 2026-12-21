---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Native Update 4.3.0 release notes: every update check names its SDK and version, so the server offers only the builds that SDK can actually run."
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 was published on npm on 2026-11-19. The full release history is in the [changelog](/changelog).

<!-- truncate -->

## [4.3.0] - 2026-11-19

The update protocol learns which SDK is asking. Groundwork for the native Android, Flutter and React Native SDKs that
share this licence and backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Added

- **Every [update check](/backend/api-contract) sends `X-Client-Sdk: capacitor` and `X-Sdk-Version`** (web, Android and iOS). The server uses
  them to offer only builds this plugin can run.
- **`payloadType` on the update-check response** (server field; a Capacitor app is only ever offered `web_bundle`).
- **CLI `deploy --payload-type <web_bundle|assets>`** (default `web_bundle`) and the matching `payload_type` field on the
  Management API upload (OpenAPI 1.2.0).

### Server

- Builds carry a `payload_type`. An `assets` build is never offered to a Capacitor or React Native client, and a web
  bundle is never offered to a native Android, Flutter or iOS SDK (`PAYLOAD_NOT_SUPPORTED`). A client older than the
  header is treated as Capacitor, so every existing app keeps receiving its web bundles.
- The device record keeps the reporting SDK and its version.
