# Friendly Calculator — Physical iPhone and screen-reader acceptance checklist

**Purpose:** Record the manual device checks that automated WebKit viewport and axe-core tests cannot establish.

**Current execution status:** Not physically tested in this run. GitHub Actions WebKit testing uses a simulated 390 × 844 mobile viewport on macOS; it is not a physical iPhone and does not prove VoiceOver behaviour.

## Required device pass

- Device: record the exact iPhone model and iOS version.
- Browser: Safari, latest iOS version available on the test device.
- Orientation: portrait and landscape.
- Zoom: confirm pinch zoom and text enlargement do not hide controls or force horizontal page scrolling.
- Display: test default appearance, Dark Mode and the largest available Dynamic Type setting.
- Assistive technology: enable VoiceOver and navigate the homepage, directory, Salary Breakup Calculator and Compound Interest Calculator.
- Keyboard: connect a hardware keyboard and verify Tab, Shift+Tab, Enter, Space and Escape.

## Acceptance criteria

1. On page load, the first keyboard stop is “Skip to main content”; activating it moves focus to the main content.
2. The mobile navigation button announces its name, expanded/collapsed state and controlled navigation region. Escape closes the menu and returns focus to the trigger.
3. Settings is announced as a dialog with a meaningful title. Focus starts inside, remains within the dialog while open, and returns to the Settings trigger after Escape or Close.
4. Every input announces a unique name, relevant unit and validation/help text. Buttons announce an action rather than an icon or visual-only label.
5. Calculator results are announced after calculation without requiring the user to discover a visual-only update. Error messages identify the affected input and how to correct it.
6. Related calculator links have descriptive names. Headings and landmarks follow a logical reading order.
7. No control is clipped, obscured by the fixed Settings/assistant controls, or smaller than a practical touch target.
8. No horizontal overflow occurs at the tested zoom/text size. Sticky/fixed controls remain usable with the software keyboard open.

## Evidence to attach after the physical pass

Record the tester, device, iOS version, date, route, VoiceOver outcome, keyboard outcome, screenshots or screen recording where permitted, issues found, and retest result. Do not mark this checklist as passed based only on a desktop browser viewport.
