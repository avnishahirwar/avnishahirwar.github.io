# Friendly Calculator browser extension

Version: 1.0.1

A small browser toolbar search for the public calculator catalogue at https://friendlycalculator.in/.

## What it does

- Shows popular calculators when the popup opens.
- Searches the public calculator index by name and keywords.
- Opens a selected calculator in a new tab.
- On desktop browsers that expose the Omnibox API, type `fc`, press Space, and enter a calculator name.
- Uses only local extension HTML/CSS/JavaScript plus the public calculator index from Friendly Calculator.
- No account, analytics, advertisements, search-query upload, or tracking code.

The popup can display its built-in popular shortcuts without a network connection. Searching the full live catalogue and opening calculator pages require an internet connection.

## Browser packages

Run:

```bash
python3 extension/build.py --output extension/dist
python3 extension/test.py
```

The build creates two browser-specific packages:

- `friendly-calculator-chrome-edge-1.0.1.zip` — Chrome and Microsoft Edge desktop.
- `friendly-calculator-firefox-1.0.1.zip` — Firefox desktop and Firefox for Android, subject to Mozilla's compatibility review.

The package builder emits separate manifests. Chromium receives a Manifest V3 service worker; Firefox receives Manifest V3 background scripts and the required Gecko data-collection declaration. The shared source keeps the optional desktop Omnibox feature guarded so browsers without that API can still use the popup.

## Device coverage

| Device / browser | Intended route | Status |
| --- | --- | --- |
| Windows, macOS and Linux — Chrome | Chrome Web Store package | Package ready; store submission pending |
| Windows, macOS and Linux — Edge | Edge Add-ons package | Package ready; store submission pending |
| Windows, macOS and Linux — Firefox | AMO package | Package ready; store submission pending |
| Android — Firefox | AMO Android-compatible listing | Manifest target declared; real-device review pending |
| Android — Chrome and other mobile browsers without extension support | Install the website as a PWA / Add to Home Screen | Website PWA already exists |
| iPhone and iPad | Safari Add to Home Screen PWA; native Safari extension requires a separate Apple app wrapper and App Store release | PWA route available; Safari extension not built |
| Safari on Mac | Safari Web Extension wrapper and signing | Separate Xcode/App Store packaging required |

This is not a claim that one extension package installs in every browser. Browser extension APIs and store policies differ. Firefox Android supports add-ons, but Mozilla notes that individual add-ons must be compatible with Android.

## Local testing

1. Build the two packages.
2. For Chromium desktop, open the browser's extensions manager, enable developer mode, choose “Load unpacked”, and select a test build directory.
3. For Firefox, use the temporary add-on loader in `about:debugging` for local development.
4. Verify popup search, popular links, the address-bar shortcut where available, and calculator navigation.
5. Test Firefox Android on a physical device after AMO has accepted the Android-compatible listing.

Do not distribute an unsigned or unreviewed package as a public store listing.

## Permissions and privacy

The only host permission is `https://friendlycalculator.in/*`, used to fetch the public calculator search index. Search terms are processed locally in the popup. The extension does not transmit the user's typed search terms. Standard network metadata may be processed by the website's hosting/CDN when the public index is requested. See [PRIVACY.md](PRIVACY.md).

## Publication status

No Chrome Web Store, Microsoft Edge Add-ons, AMO or Apple App Store listing is claimed as published until the respective store returns a live public listing URL and approval status. Account registration, store policy acceptance, identity checks, submissions and final publication must be completed by the publisher account owner.

See [STORE-LISTING.md](STORE-LISTING.md) and [MARKETING-LAUNCH.md](MARKETING-LAUNCH.md).
