=== Friendly Calculator Embed ===
Contributors: avnishahirwar
Tags: calculator, embed, finance, gst, emi, salary
Requires at least: 5.8
Tested up to: 6.8
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Embed selected free Friendly Calculator tools in WordPress posts and pages with a simple shortcode.

== Description ==

Friendly Calculator Embed adds the [friendly_calculator] shortcode. It displays a responsive iframe served from Friendly Calculator. No API key or account is required for the basic public embeds.

Supported tools: Basic Calculator, Loan EMI, Home Loan EMI, GST, SIP, FD, Income Tax and CTC Salary.

== Installation ==

1. Upload the friendly-calculator-embed folder to /wp-content/plugins/, or install the ZIP through Plugins > Add New > Upload Plugin.
2. Activate **Friendly Calculator Embed**.
3. Add a shortcode to any post or page.

== Shortcodes ==

[friendly_calculator]

[friendly_calculator calculator="gst"]

[friendly_calculator calculator="loan-emi" height="760" title="Loan EMI Calculator"]

Supported calculator values: basic, loan-emi, home-loan-emi, gst, sip, fd, income-tax, salary.

Height must be between 420 and 1200 pixels; invalid values use 760.

== Privacy ==

The plugin does not collect, store, or transmit visitor data. The calculator is loaded in an iframe from friendlycalculator.in. The embedded service may have its own privacy and cookie practices; review the Friendly Calculator privacy policy.

== External services ==

This plugin connects to https://friendlycalculator.in/ to display the selected calculator. The visitor's browser loads the iframe directly from that website. See https://friendlycalculator.in/calculator/privacy.html.

== License ==

GPLv2 or later.
