#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');

async function main() {
  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is required');
  }

  const credentials = JSON.parse(rawCredentials);
  const { client_email: clientEmail, private_key: privateKey, token_uri: tokenUri } = credentials;
  if (!clientEmail || !privateKey || !tokenUri) {
    throw new Error('Service account JSON is missing client_email, private_key, or token_uri');
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/firebase.readonly',
    aud: tokenUri,
    iat: issuedAt,
    exp: issuedAt + 3600
  };
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsignedJwt = `${encode(header)}.${encode(payload)}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(unsignedJwt), privateKey).toString('base64url');
  const assertion = `${unsignedJwt}.${signature}`;

  const response = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  const result = await response.json();
  if (!response.ok || !result.access_token) {
    throw new Error(`Google OAuth token exchange failed (HTTP ${response.status}): ${result.error_description || result.error || 'no access token returned'}`);
  }

  process.stdout.write(result.access_token);
}

main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
