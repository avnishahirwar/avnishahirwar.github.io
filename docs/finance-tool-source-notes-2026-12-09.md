# Finance tool source notes — 2026-12-09

## Unified Pension Scheme (UPS)
Source: https://pfrda.org.in/schemes/national-pension-system/unified-pension-scheme
Observed: PFRDA describes UPS as effective 1 April 2025 for eligible Central Government employees under NPS. Assured payout is 50% of the last 12-month average basic pay immediately before superannuation after 25 years qualifying service; lesser qualifying service receives proportionate payout. Minimum guaranteed payout is ₹10,000/month after 10 years of service. PFRDA also describes 60% family payout, final withdrawal effects, and contributions. The calculator must label itself an estimate and not model corpus/benchmark-corpus reductions unless those inputs are provided.

## Floating-rate loan reset
Source: https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12529
Source FAQ: https://www.rbi.org.in/commonman/Upload/English/FAQs/PDFs/FAQRFIR10012025.pdf
Observed: RBI guidance says regulated entities should communicate the impact of resets; borrowers may be offered choices involving higher EMI, longer tenor, or both, prepayment, and switching to fixed rate under the lender's policy. Charges must be disclosed. The RBI circular applies to equated periodic instalment based personal loans; the calculator should clearly state it is an illustration and not a lender quote.

## Tax harvesting
Source: https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1
Observed: Income Tax Department ITR guidance distinguishes eligibility and cases involving short-term/long-term capital gains and brought-forward or carried-forward losses. A harvesting calculator should not claim final tax treatment. It should use user-entered eligible gains, loss, tax rate and transaction costs as a scenario model and link to official guidance.

## Insurance surrender value
Source discovery source: https://irdai.gov.in/
Observed: IRDAI's public site directs policyholders to policyholder information and insurer/regulatory materials. Surrender value is policy-specific. The calculator should use user-entered premiums, surrender factor, bonuses, loans and charges, label the result as an estimate, and tell users to use the insurer's benefit illustration/policy document for the contractual value. Do not encode a universal IRDAI surrender percentage.

## Implementation assumptions
- New tools are browser-only scenario estimators with visible formula, worked example, source links and limitations.
- No personal data, policy numbers, PAN, bank credentials or account identifiers are collected.
- No live rate is hard-coded into these tools.
