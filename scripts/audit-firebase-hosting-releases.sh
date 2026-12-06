#!/usr/bin/env bash
set -euo pipefail

: "${FIREBASE_ACCESS_TOKEN:?FIREBASE_ACCESS_TOKEN is required}"
: "${FIREBASE_PROJECT_ID:=friendlycalculatorin}"
: "${FIREBASE_SITE_ID:=friendlycalculatorin}"
: "${AUDIT_OUTPUT_DIR:=artifacts/firebase-hosting-audit}"

mkdir -p "$AUDIT_OUTPUT_DIR"
api="https://firebasehosting.googleapis.com/v1beta1/projects/$FIREBASE_PROJECT_ID/sites/$FIREBASE_SITE_ID"

: > "$AUDIT_OUTPUT_DIR/channels.ndjson"
page_token=""
while :; do
  url="$api/channels?pageSize=100"
  if [[ -n "$page_token" ]]; then
    encoded_token="$(jq -rn --arg token "$page_token" '$token | @uri')"
    url="$url&pageToken=$encoded_token"
  fi

  response="$(mktemp)"
  curl --fail-with-body --silent --show-error \
    -H "Authorization: Bearer $FIREBASE_ACCESS_TOKEN" \
    "$url" > "$response"

  jq -c '.channels[]?' "$response" >> "$AUDIT_OUTPUT_DIR/channels.ndjson"
  page_token="$(jq -r '.nextPageToken // empty' "$response")"
  rm -f "$response"
  [[ -n "$page_token" ]] || break
done
jq -s '.' "$AUDIT_OUTPUT_DIR/channels.ndjson" > "$AUDIT_OUTPUT_DIR/channels.json"

: > "$AUDIT_OUTPUT_DIR/releases.ndjson"
page_token=""
while :; do
  url="$api/releases?pageSize=100"
  if [[ -n "$page_token" ]]; then
    encoded_token="$(jq -rn --arg token "$page_token" '$token | @uri')"
    url="$url&pageToken=$encoded_token"
  fi

  response="$(mktemp)"
  curl --fail-with-body --silent --show-error \
    -H "Authorization: Bearer $FIREBASE_ACCESS_TOKEN" \
    "$url" > "$response"

  jq -c '.releases[]?' "$response" >> "$AUDIT_OUTPUT_DIR/releases.ndjson"
  page_token="$(jq -r '.nextPageToken // empty' "$response")"
  rm -f "$response"
  [[ -n "$page_token" ]] || break
done

jq -s '.' "$AUDIT_OUTPUT_DIR/releases.ndjson" > "$AUDIT_OUTPUT_DIR/releases.json"

: > "$AUDIT_OUTPUT_DIR/channel-releases.ndjson"
while IFS= read -r channel_id; do
  [[ -n "$channel_id" ]] || continue
  page_token=""
  while :; do
    url="$api/channels/$channel_id/releases?pageSize=100"
    if [[ -n "$page_token" ]]; then
      encoded_token="$(jq -rn --arg token "$page_token" '$token | @uri')"
      url="$url&pageToken=$encoded_token"
    fi

    response="$(mktemp)"
    curl --fail-with-body --silent --show-error \
      -H "Authorization: Bearer $FIREBASE_ACCESS_TOKEN" \
      "$url" > "$response"

    jq -c --arg channel "$channel_id" '.releases[]? | . + {auditChannelId: $channel}' "$response" >> "$AUDIT_OUTPUT_DIR/channel-releases.ndjson"
    page_token="$(jq -r '.nextPageToken // empty' "$response")"
    rm -f "$response"
    [[ -n "$page_token" ]] || break
  done
done < <(jq -r '.[].name | split("/")[-1]' "$AUDIT_OUTPUT_DIR/channels.json")

jq -s '.' "$AUDIT_OUTPUT_DIR/channel-releases.ndjson" > "$AUDIT_OUTPUT_DIR/channel-releases.json"
jq -n \
  --slurpfile channels "$AUDIT_OUTPUT_DIR/channels.json" \
  --slurpfile releases "$AUDIT_OUTPUT_DIR/releases.json" \
  --slurpfile channelReleases "$AUDIT_OUTPUT_DIR/channel-releases.json" \
  '{generatedAt: (now | todate), projectId: env.FIREBASE_PROJECT_ID, siteId: env.FIREBASE_SITE_ID, channels: ($channels[0] // []), siteReleases: $releases[0], channelReleases: $channelReleases[0], note: "Read-only inventory. No channels, releases, or versions were changed or deleted."}' \
  > "$AUDIT_OUTPUT_DIR/audit.json"

{
  echo "## Firebase Hosting — read-only release inventory"
  echo
  echo "- Project: `$FIREBASE_PROJECT_ID`"
  echo "- Hosting site: `$FIREBASE_SITE_ID`"
  echo "- Channels returned: $(jq '.channels | length' "$AUDIT_OUTPUT_DIR/audit.json")"
  echo "- Site-level releases returned: $(jq '.siteReleases | length' "$AUDIT_OUTPUT_DIR/audit.json")"
  echo "- Channel-specific releases returned: $(jq '.channelReleases | length' "$AUDIT_OUTPUT_DIR/audit.json")"
  echo
  echo "| Channel | Preview URL | Expires | Retention limit | Release count | Created |"
  echo "|---|---|---|---:|---:|---|"
  jq -r --slurpfile channelReleases "$AUDIT_OUTPUT_DIR/channel-releases.json" '.channels[] | .name as $fullName | ($fullName | split("/")[-1]) as $id | [$id, (.url // "—"), (.expireTime // "—"), ((.retainedReleaseCount // 0) | tostring), ([$channelReleases[0][] | select(.auditChannelId == $id)] | length | tostring), (.createTime // "—")] | @tsv' "$AUDIT_OUTPUT_DIR/audit.json" \
    | while IFS=
      done
  echo
  echo "The JSON artifact contains the complete paginated site-level and per-channel release histories for manual review."
  echo "This workflow is read-only. It does not call channel delete, release delete, or version delete APIs."
} >> "$GITHUB_STEP_SUMMARY"
\t' read -r channel url expires retained release_count created; do
        printf '| %s | %s | %s | %s | %s | %s |\n' "$channel" "$url" "$expires" "$retained" "$release_count" "$created"
      done
  echo
  echo "The JSON artifact contains the complete paginated site-level and per-channel release histories for manual review."
  echo "This workflow is read-only. It does not call channel delete, release delete, or version delete APIs."
} >> "$GITHUB_STEP_SUMMARY"
