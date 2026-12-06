# Security Policy

Friendly Calculator welcomes responsible reports about security issues affecting this repository, the public website, its REST API, and its remote MCP service.

## Supported scope

Please report vulnerabilities that can be reproduced against the current production release or the current `main` branch, including:
- Website and browser-side security issues
- REST API authentication, authorization, input validation, and quota enforcement
- MCP transport, tool handling, and authentication boundaries
- Exposure of credentials, private data, or internal service information

Issues in third-party platforms or infrastructure should also be reported to the relevant provider.

## How to report

1. Open this repository's **Security** tab and use **Report a vulnerability** if GitHub private vulnerability reporting is available.
2. If that option is unavailable, contact the repository owner through the contact method shown on the owner's GitHub profile. Do not publish exploit details in a public issue or discussion.

Include the affected URL or component, impact, reproduction steps, relevant request/response details with all secrets and personal data removed, and any safe proof of concept.

## Please avoid

- Publicly disclosing an unpatched vulnerability.
- Sending API keys, passwords, access tokens, private customer data, or real user calculation inputs.
- Testing against other users' accounts or data, or performing destructive, disruptive, or high-volume tests.

## Response and disclosure

The maintainer will review reports and may request additional details. No fixed response or remediation deadline is promised. Coordinated disclosure is preferred after a fix or mitigation is available.