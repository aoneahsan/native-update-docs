---
sidebar_position: 4
title: Updates and renewals
description: "What counts as an update to a white-label Native Update deployment, how long updates are included after you pay, and how a renewal extends them."
keywords: [white label updates, license renewal, native update renewal, white label maintenance]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Updates and renewals

An update is every Native Update release after yours: new plugin versions, server releases and dashboard changes.
We apply them to your deployment; your customers pick up a new plugin version when they upgrade the package.

- **Included.** A license or a buyout includes six months of updates from the day you pay.
- **Renewals.** A renewal adds 3, 6 or 12 months, counted from the later of today and the day your updates end.
  Renew on the [updates page](https://nativeupdate.aoneahsan.com/white-label/updates) with your license key and the
  email it was issued to.
- **Without a renewal.** Your deployment keeps running on the release it has. Nothing is switched off.

Renewal prices are on the updates page, read from our licensing service.

## How a release reaches your customers

| Part | Who applies it | What your customers do |
| --- | --- | --- |
| Server and dashboard | We do, on your deployment | Nothing |
| Plugin | Your customers, from npm | Upgrade `native-update`, then release their app through the store |
| CLI | Your customers, with the plugin | Nothing more: it ships in the same package |

The plugin contains native code, so a new version of it can't travel as a live update. An app that is already installed
keeps the plugin it was built with until its next store release, and goes on receiving live updates in the meantime.
