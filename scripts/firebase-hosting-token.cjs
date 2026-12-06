#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is required');

  const credentials = JSON.parse(raw);
  const { client_email: email, private_key: privateKey, token_uri: tokenUri } = credentials;
  if (!email || !privateKey || !tokenUri) {
    throw new Error('Service-account JSON is missing client_email, private_key, or token_uri');
  }

  const now = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', typ: 'JWT' });
  const payload = encode({
    iss: email,
    scope: 'https://www.googleapis.com/auth/firebase.hosting',
    aud: tokenUri,
    iat: now,
    exp: now + 3600
  });
  const unsigned = header + '.' + payload;
  const assertion = unsigned + '.' +
    crypto.sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url');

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
    throw new Error('Google OAuth token exchange failed (HTTP ' + response.status + '): ' +
      (result.error_description || result.error || 'no access token returned'));
  }
  process.stdout.write(result.access_token);
}

main().catch(error => {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
});
