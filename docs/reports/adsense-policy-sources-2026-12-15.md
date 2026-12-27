# AdSense policy sources reviewed — 15 December 2026

This note records the official Google Help pages reviewed while hardening Friendly Calculator's ad loading. It is not an approval decision or a substitute for the account's Policy Center notice.

## Official sources

- AdSense Program policies: https://support.google.com/adsense/answer/48182?hl=en
- Ad placement policies: https://support.google.com/adsense/answer/1346295?hl=en
- Google consent management requirements for the EEA, UK and Switzerland: https://support.google.com/adsense/answer/13554116?hl=en
- Invalid traffic guidance: https://support.google.com/adsense/answer/16737?hl=en

## Findings applied to the repository

Google states that publishers must not artificially inflate impressions or clicks, encourage clicks, use deceptive implementation, or place ads where they may be mistaken for navigation or controls. Google also says pages showing ads should be easy to navigate and should not use disruptive pop-ups or misleading navigation.

The placement guidance specifically warns about links, buttons, download controls, navigation buttons, drop-down menus and applications near ads because they can cause accidental clicks. It also prohibits misleading headings and language that draws attention to ads or asks visitors to click.

For personalized ads in the EEA and UK, and in Switzerland, Google requires a Google-certified CMP integrated with the IAB Transparency and Consent Framework. Google says Privacy & Messaging European regulations messages are certified, but the publisher must publish and verify the message in the account and test the live consent journeys.

## Repository safeguard

The current hardening removes direct AdSense loaders from policy/consent pages and reviewed low-content pages. The shared gate requires the canonical production host, explicit page opt-in, indexability, a real `<main>` region and at least 400 visible main words. The CMP-safe follow-up also waits for the CMP loader to initialize before the shared gate inserts the publisher script. These safeguards reduce implementation risk; they do not prove account approval or CMP publication.
