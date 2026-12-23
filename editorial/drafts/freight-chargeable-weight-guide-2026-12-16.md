---
title: "Freight Cost Calculator: Actual, Volumetric and Chargeable Weight"
description: "Understand dimensional weight, chargeable weight and a worked freight estimate. Use the carrier's own divisor and tariff before requesting a quote."
canonical: "https://friendlycalculator.in/blog/freight-chargeable-weight-guide.html"
status: "draft"
reviewed: "2026-12-16"
---

# Freight Cost Calculator: Actual, Volumetric and Chargeable Weight

Freight pricing can depend on both the physical weight of a parcel and the space it occupies. A light but bulky shipment may have a higher dimensional weight than its scale weight. The carrier's rules determine which figure is billed.

Use the [Freight Cost Calculator](https://friendlycalculator.in/calculators/freight-cost-calculator.html) to test an estimate with the divisor and rate supplied for your shipment.

## The three weights

- **Actual gross weight:** the shipment's physical weight, including packaging and pallets where the carrier requires them.
- **Volumetric (dimensional) weight:** a weight-equivalent calculated from the package dimensions and a carrier-specific divisor.
- **Chargeable weight:** commonly the greater of actual gross weight and volumetric weight, subject to the carrier's service rules and rounding.

For dimensions in centimetres and a divisor expressed in cm³/kg:

\[
\text{Volumetric weight (kg)}=
\frac{L\times W\times H}{\text{Carrier divisor}}
\]

The calculator then uses:

\[
\text{Chargeable weight}=\max(\text{Actual weight},\text{Volumetric weight})
\]

Its illustrative freight estimate is:

\[
\text{Freight estimate}=
(\text{Chargeable weight}\times\text{Rate per kg})+
\text{Fixed charges}
\]

## Worked example

Assume one parcel has:

- Actual gross weight: 10 kg
- Length: 50 cm
- Width: 40 cm
- Height: 30 cm
- Carrier divisor entered: 5,000 cm³/kg
- Rate: ₹80 per chargeable kg
- Fixed handling charge: ₹150

Volume:

\[
50\times40\times30=60,000\text{ cm}^3
\]

Volumetric weight:

\[
60,000/5,000=12\text{ kg}
\]

The chargeable weight is the greater value: 12 kg.

Illustrative freight:

\[
(12\times₹80)+₹150=₹1,110
\]

This is a worked estimate using the stated inputs—not a carrier quote.

## Why the divisor must be checked

There is no single divisor that applies to every carrier, route and transport mode. DHL's guidance explains that dimensional weight is compared with actual weight and the greater value is used for chargeable weight. Its Global Forwarding guidance also shows that density ratios differ by mode: the published examples use different divisors for air, less-than-container-load ocean and rail freight, while road freight can vary by location and carrier.

Therefore, enter the divisor from the specific carrier, service, route and contract you intend to use. Do not copy a divisor from another shipment or assume that a commonly seen value is universal.

## Before relying on an estimate

1. Measure the packed parcel, not only the product.
2. Confirm the carrier's required units and divisor.
3. Check whether the carrier rounds dimensions or chargeable weight per parcel.
4. Confirm minimum billable weight, fuel surcharge, remote-area fees, handling, insurance, duties and taxes.
5. For multiple parcels, follow the carrier's package-by-package calculation and rounding rules.
6. Compare the estimate with the carrier's written tariff or quote.

## Assumptions and limitations

This calculator applies the divisor and rate entered by the user. It does not fetch live carrier tariffs, determine the correct divisor for a route, include every surcharge, calculate customs duties or guarantee a booking price. Actual invoices may differ because of measurement checks, rounding, service level, contract terms and additional charges.

## Frequently asked questions

### Is chargeable weight always the higher of actual and volumetric weight?

That is a common air-freight rule and is described in the cited carrier guidance. The applicable service contract controls the final method, including any minimums, rounding and special handling.

### Does a divisor of 5,000 apply to every shipment?

No. Divisors and density ratios vary by carrier, mode, service and route. Use the value specified for the shipment you are pricing.

### Are dimensions entered in centimetres?

This worked method uses centimetres and a divisor in cm³/kg. If a carrier specifies inches, pounds or another unit convention, convert all dimensions and the divisor consistently before calculating.

### Is the result a final freight quotation?

No. It is a planning estimate. Confirm the carrier tariff, surcharges, taxes, service restrictions and final measured package details before committing to a shipment.

## Sources and further reading

- [DHL Express — Volumetric Weight Help](https://dct.dhl.com/help): explains volumetric weight and comparison with actual weight.
- [DHL Global Forwarding India — Calculating Chargeable Weights](https://www.dhl.com/in-en/home/global-forwarding/freight-forwarding-education-center/calculating-chargeable-weights.html): explains actual, volumetric and chargeable weight and gives mode-specific examples.

*Source review date: 16 December 2026. Carrier rules and tariffs can change; verify the current service terms before quoting.*
