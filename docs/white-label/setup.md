---
sidebar_position: 3
title: Setting up a white-label deployment
description: The steps from payment to your customers' first release on a white-labelled Native Update — the license email, domains and DNS, branding, the deploy and the license file.
keywords: [white label setup, native update deployment, custom domain ota server, white label onboarding]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Setting up a white-label deployment

1. **Pay on the pricing page.** You pay by Wise bank transfer for the exact total and send us the transfer reference.
   Once we've confirmed the transfer, the license email arrives with your license key and its certificate. The
   thank-you page says where the order stands; the email is the record.
2. **Confirm the details.** We write to confirm the domains, your logo, your product name and your colors. Send the
   logo as SVG if you have one.
3. **Point your DNS.** We send the records for the dashboard and update domains. They stay in your DNS, under your
   control.
4. **We deploy it.** The deployment carries your license key and serves the [license file](./verify.md) on each domain.
   You get the dashboard address.
5. **Your customers start.** They install `native-update`, set `serverUrl` to your update domain, and upload their
   first signed bundle. The [quick start](../getting-started/quick-start.md) applies unchanged, with your server in
   place of ours.

Your included months of updates count from the day you paid, not from the day the deployment went live.

## Check it before you invite customers

1. Open the license file on both domains and [verify it](./verify.md).
2. Make a key pair with [`keys generate`](../reference/cli/keys-generate.md). The private key stays with whoever signs
   the releases; your deployment never needs it.
3. Send one release to a test app on a channel of its own and check it with
   [`bundle verify`](../reference/cli/bundle-verify.md).
4. [Roll it back](../how-to/roll-back-bundle.md) once, so your support team has seen it happen.
