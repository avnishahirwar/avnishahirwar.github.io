=== Friendly Calculator Embed ===
Contributors: friendlycalculator
Tags: calculator, emi calculator, finance, embed, widget
Requires at least: 5.8
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Embed free, responsive Friendly Calculator widgets (loan EMI, SIP, GST, income tax, salary and more) into any WordPress post, page or sidebar.

== Description ==

Friendly Calculator Embed adds a free, no-signup calculator widget to your WordPress site in one line. It is built for Indian personal-finance, tax and business blogs that want to give readers a working calculator next to the article, without building or maintaining one.

**Features**

* Shortcode: `[friendly_calculator tool="loan-emi" height="620"]`
* Classic widget for sidebars and footers
* Block-editor (Gutenberg) block: search for "Friendly Calculator" in the block inserter
* 17 ready-made tools: Loan EMI, Home Loan EMI, Loan Prepayment, GST, SIP, FD, RD, NPS, HRA Exemption, CTC to In-Hand Salary, Income Tax, Salary, and Hindi versions of the most-used tools
* Fully responsive iframe, lazy-loaded so it does not slow down your page
* No account, API key or JavaScript build step required
* Visitor inputs are never sent to or stored by your site; the calculator runs entirely on friendlycalculator.in

**Attribution**

Each embed shows a small "Powered by Friendly Calculator" credit line linking back to the calculator's page and to friendlycalculator.in. Please keep this link visible — it is how the free tool stays free, and removing it is against the terms of use. Everything else about the embed (size, placement, surrounding content) is entirely up to you.

**Available tool slugs**

`basic`, `loan-emi`, `home-loan-emi`, `loan-prepayment`, `gst`, `sip`, `fd`, `rd`, `nps`, `hra`, `ctc-salary`, `income-tax`, `salary`, `home-loan-emi-hi`, `sip-hi`, `fd-hi`, `income-tax-hi`

== Installation ==

1. Upload the `friendly-calculator-embed` folder to `/wp-content/plugins/`, or install the zip from the Plugins → Add New → Upload screen.
2. Activate the plugin through the 'Plugins' screen in WordPress.
3. Add `[friendly_calculator tool="loan-emi"]` to any post or page, drop the "Friendly Calculator" widget into a sidebar, or add the "Friendly Calculator" block from the block inserter.

== Frequently Asked Questions ==

= Does this cost anything? =

No. Friendly Calculator is free to use and free to embed.

= Does it slow down my site? =

The iframe is lazy-loaded, so it only loads once a visitor scrolls near it.

= Can I change the height? =

Yes — pass a `height` attribute in pixels, e.g. `[friendly_calculator tool="sip" height="700"]`.

= Does Friendly Calculator see my visitors' data? =

The calculator runs client-side inside the iframe on friendlycalculator.in. Your WordPress site does not receive or store the inputs, and Friendly Calculator does not require sign-in to use the public calculators.

== Changelog ==

= 1.0.0 =
* Initial release: shortcode, classic widget and Gutenberg block for 17 calculators.
