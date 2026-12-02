# Friendly Calculator browser extension

Version: 1.1.0

The extension provides quick search and one-click access to the public calculator catalogue at https://friendlycalculator.in. It does not perform calculations inside the extension; it opens the selected calculator on the website.

## Browser packages

Run the package builder from the repository root or this folder:

```sh
python3 extension/build.py
```

It creates four separate packages in `extension/dist/`:

- `friendly-calculator-chrome-1.1.0.zip` — Chrome and Chromium-based browsers
- `friendly-calculator-edge-1.1.0.zip` — Microsoft Edge
- `friendly-calculator-opera-1.1.0.zip` — Opera desktop (Chromium Manifest V3; test in Opera before store submission)
- `friendly-calculator-firefox-1.1.0.zip` — Firefox desktop and Firefox for Android (Firefox 128 or later)

Chrome, Edge and Opera use the Chromium Manifest V3 service-worker package. Opera is Chromium-based, but its browser APIs and store review requirements must still be checked independently. Firefox uses the Manifest V3 background scripts format. Do not submit one browser's manifest package to another store without checking its compatibility.

## Install for testing

**Chrome:** open `chrome://extensions`, enable Developer mode, choose “Load unpacked”, and select the extracted extension folder.

**Microsoft Edge:** open `edge://extensions`, enable Developer mode, choose “Load unpacked”, and select the extracted extension folder.

**Opera desktop:** open `opera://extensions`, enable Developer Mode, choose “Load unpacked”, and select the extracted Opera/Chromium package folder. Test popup search and address-bar `fc` suggestions in the current stable Opera release before submitting it to Opera Add-ons.\n**Firefox desktop:** open `about:debugging#/runtime/this-firefox`, choose “Load Temporary Add-on”, and select the Firefox package's `manifest.json` (or load the unpacked Firefox build folder).

**Firefox for Android:** install from the official Firefox Add-ons listing after it has been approved and published. Temporary desktop installation instructions do not apply to Android.

## Address-bar search

Type `fc`, press Space (or Tab where offered), then type a calculator name such as `emi`, `gst`, or `sip`. Select a suggestion. If the search index is unavailable, the extension opens the main calculator directory.

## Phones and tablets

The browser toolbar extension is not supported by every mobile browser. On Android Chrome and iPhone/iPad browsers that do not support this extension, use the website's installable PWA:

- Android: open https://friendlycalculator.in/ in a supported browser and choose “Install app” or “Add to Home screen”.
- iPhone/iPad: open the website in Safari, tap Share, then “Add to Home Screen”.

PWA availability and installation wording vary by operating system and browser. The website remains usable directly in any modern mobile browser.

## Licence

The original extension source code is covered by the repository's [MIT License](../LICENSE). The reproducible browser ZIP builder includes a copy of that licence as `LICENSE` in each generated package. The repository licence does not grant rights to Friendly Calculator trademarks, logos, third-party assets or website editorial content; see the licence scope notice.

## Privacy

The extension requests access only to `https://friendlycalculator.in/*` so it can download the public calculator search index. Search text is processed locally in the extension and is not sent to Friendly Calculator. No analytics, advertising, account sign-in, or third-party tracking is included. See [PRIVACY.md](PRIVACY.md).

## Store submission status

The packages and store listing material are prepared. No Chrome Web Store, Microsoft Edge Add-ons, Opera Add-ons, or Firefox Add-ons submission is represented as approved or published until the respective developer dashboard confirms it. Store accounts, identity checks, policy declarations and review submissions must be completed by an eligible account holder.
