# Friendly Calculator Verified Partner — Admin Procedure

This is an internal operating note for the static verification registry. The public lookup is at [https://friendlycalculator.in/partners/verify/](https://friendlycalculator.in/partners/verify/).

## Badge types

- **Free Resource badge:** public attribution for linking to Friendly Calculator. It is not an endorsement or a partner approval.
- **Powered by badge:** use only on a page that contains a live calculator embedded from Friendly Calculator. Keep the embed's own attribution.
- **Verified Partner badge:** reserved for a domain and use case manually reviewed and approved in writing by Friendly Calculator. The public checker confirms the active record; it does not certify every statement or product on the partner website.

## Approve and issue an ID

1. Receive a partner review request through the existing business enquiry form.
2. Confirm the applicant's identity and authority over the website domain. Review the exact public page and collaboration/embed use case.
3. Check that the proposed badge placement is clear and not misleading. Agree the approval scope and date in writing.
4. Choose a unique ID in the format `FCVP-YYYY-NNNN`. Check the existing registry first; do not reuse an ID.
5. Add one record to `assets/verified-partners.json` and update `updated_at`. Use the website hostname only in `domain`, without a scheme or path:

```json
{
  "version": 1,
  "updated_at": "YYYY-MM-DD",
  "partners": [
    {
      "id": "FCVP-YYYY-NNNN",
      "name": "Approved partner name",
      "domain": "example.com",
      "scope": "Approved site and use case",
      "approved_at": "YYYY-MM-DD",
      "status": "active"
    }
  ]
}
```

This is an example schema only. Replace every placeholder with reviewed details; never publish an example or unapproved entry as active.

6. Commit the registry change through a reviewed pull request. After the registry is published, send the partner the unique URL `https://friendlycalculator.in/partners/verify/?id=FCVP-YYYY-NNNN`. They can copy the generated HTML snippet from that page.

## Renewal, scope change and revocation

- Re-review material domain, ownership, placement or collaboration changes before extending approval.
- To suspend or revoke an approval, change that record's `status` from `active` to `revoked` (or another non-active status) and update the registry date. Keep the record for traceability; do not reuse its ID.
- The lookup only releases badge code for a complete record whose status is exactly `active`. If the registry is unreachable or invalid, the page reports that verification could not be completed and releases no code.
- The static image itself cannot enforce the host domain. Visitors must compare the approved website displayed by the verification page with the site showing the badge; do not describe the badge as technically domain-locked.

## Current state

The committed registry is intentionally empty. No partner is currently represented as an active Verified Partner by this release. The public free Resource and Powered by badges can be used under their displayed conditions without claiming Verified Partner status.

## Safety and release controls

- Never auto-approve submissions or generate self-service IDs.
- Never place an active record in the registry without completed manual review and written approval.
- Do not store contact details, credentials, API keys or other private information in the public registry.
- Keep the verification endpoint `noindex,follow`; individual ID URLs are not intended as search landing pages.
- After a registry release, check the exact `?id=` URL on `friendlycalculator.in` and verify that active records return the expected domain/scope and inactive IDs release no badge code.
