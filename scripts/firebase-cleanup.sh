#!/usr/bin/env bash
set -Eeuo pipefail

: "\${FIREBASE_ACCESS_TOKEN:?FIREBASE_ACCESS_TOKEN is required}"
: "\${FIREBASE_PROJECT_ID:=friendlycalculatorin}"
: "\${FIREBASE_SITE_ID:=friendlycalculatorin}"
: "\${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "\${GH_TOKEN:?GH_TOKEN is required}"

APPLY="\${APPLY:-false}"
CONFIRM_PREVIEW_DELETION="\${CONFIRM_PREVIEW_DELETION:-false}"
OUT="\${OUTPUT_DIR:-artifacts/firebase-cleanup}"
API="https://firebasehosting.googleapis.com/v1beta1/projects/$FIREBASE_PROJECT_ID/sites/$FIREBASE_SITE_ID"
mkdir -p "$OUT"
LOG="$OUT/cleanup.log"
touch "$LOG"
log(){ printf '[%s] %s\n' "$(date -u +'%FT%TZ')" "$*" | tee -a "$LOG"; }
die(){ log "ERROR: $*"; exit 1; }

[[ "$APPLY" == true || "$APPLY" == false ]] || die "APPLY must be true or false"
[[ "$CONFIRM_PREVIEW_DELETION" == true || "$CONFIRM_PREVIEW_DELETION" == false ]] || die "CONFIRM_PREVIEW_DELETION must be true or false"
if [[ "$APPLY" == true ]]; then
  [[ "$CONFIRM_PREVIEW_DELETION" == true ]] || die "Both APPLY=true and CONFIRM_PREVIEW_DELETION=true are required"
  command -v firebase >/dev/null || die "Firebase CLI is not installed"
  [[ -s "\${GOOGLE_APPLICATION_CREDENTIALS:-}" ]] || die "GOOGLE_APPLICATION_CREDENTIALS is not set to a service-account file"
else
  log "DRY RUN: no Firebase changes will be made"
fi

api_get(){ curl --fail-with-body --silent --show-error --retry 3 -H "Authorization: Bearer $FIREBASE_ACCESS_TOKEN" "$1"; }
list_channels(){
  local out="$1" token="" url tmp
  : > "$out"
  while :; do
    url="$API/channels?pageSize=100"
    if [[ -n "$token" ]]; then url="$url&pageToken=$(jq -rn --arg t "$token" '$t|@uri')"; fi
    tmp="$(mktemp)"; api_get "$url" > "$tmp"
    jq -c '.channels[]?' "$tmp" >> "$out"
    token="$(jq -r '.nextPageToken // empty' "$tmp")"; rm -f "$tmp"
    [[ -n "$token" ]] || break
  done
}
list_channels "$OUT/channels-before.ndjson"
jq -s '.' "$OUT/channels-before.ndjson" > "$OUT/channels-before.json"
BEFORE="$(jq 'length' "$OUT/channels-before.json")"
NOW="$(date -u +%s)"
printf '%s\n' 'channel_id,created_at,expire_time,pr_number,pr_state,decision,reason' > "$OUT/decisions.csv"
DELETED=0
WAITING=0
SKIPPED=0

while IFS= read -r ch; do
  id="$(jq -r '.name|split("/")[-1]' <<< "$ch")"
  [[ "$id" == live ]] && continue
  if [[ ! "$id" =~ ^pr-([0-9]+)$ ]]; then
    reason="not a PR-number channel; no verified PR association"
    state=unknown; pr=""
    decision=SKIP; SKIPPED=$((SKIPPED+1))
  else
    pr="\${BASH_REMATCH[1]}"
    created="$(jq -r '.createTime // empty' <<< "$ch")"
    expiry="$(jq -r '.expireTime // empty' <<< "$ch")"
    created_s=0; expiry_s=0
    [[ -n "$created" ]] && created_s="$(date -u -d "$created" +%s 2>/dev/null || echo 0)"
    [[ -n "$expiry" ]] && expiry_s="$(date -u -d "$expiry" +%s 2>/dev/null || echo 0)"
    age=$((NOW-created_s))
    tmp="$(mktemp)"
    http="$(curl -sS -o "$tmp" -w '%{http_code}' -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$GITHUB_REPOSITORY/pulls/$pr" || true)"
    state=unknown
    [[ "$http" == 200 ]] && state="$(jq -r '.state // "unknown"' "$tmp")"
    rm -f "$tmp"
    decision=SKIP; reason=""
    if [[ "$state" == open ]]; then
      reason="linked PR is open; preserve channel"; SKIPPED=$((SKIPPED+1))
    elif [[ "$state" != closed ]]; then
      reason="PR state not verified (HTTP $http); fail closed"; SKIPPED=$((SKIPPED+1))
    elif (( created_s == 0 || expiry_s == 0 )); then
      reason="createTime/expireTime missing or invalid; fail closed"; SKIPPED=$((SKIPPED+1))
    elif (( age < 604800 )); then
      decision=WAIT; reason="age is under 7 days"; WAITING=$((WAITING+1))
    elif (( expiry_s > NOW )); then
      decision=WAIT; reason="Firebase expireTime has not passed"; WAITING=$((WAITING+1))
    elif [[ "$APPLY" == true ]]; then
      log "Deleting $id (PR #$pr closed; age=$((age/86400)) days; expired=$expiry)"
      firebase hosting:channel:delete "$id" --site "$FIREBASE_SITE_ID" --project "$FIREBASE_PROJECT_ID" --force
      decision=DELETED; reason="all gates passed; Firebase CLI deletion succeeded"; DELETED=$((DELETED+1))
    else
      decision=ELIGIBLE_DRY_RUN; reason="all gates passed; dry-run only"
      log "WOULD DELETE $id (PR #$pr closed; age=$((age/86400)) days; expired=$expiry)"
    fi
    [[ -n "$reason" ]] || reason="eligible channel"
  fi
  jq -nr --arg id "$id" --arg created "$(jq -r '.createTime // ""' <<< "$ch")" --arg expiry "$(jq -r '.expireTime // ""' <<< "$ch")" --arg pr "$pr" --arg state "$state" --arg decision "$decision" --arg reason "$reason" '[$id,$created,$expiry,$pr,$state,$decision,$reason]|@csv' >> "$OUT/decisions.csv"
  log "$decision $id: $reason"
done < <(jq -c '.[]' "$OUT/channels-before.json")

list_channels "$OUT/channels-after.ndjson"
jq -s '.' "$OUT/channels-after.ndjson" > "$OUT/channels-after.json"
AFTER="$(jq 'length' "$OUT/channels-after.json")"
jq -n --arg project "$FIREBASE_PROJECT_ID" --arg site "$FIREBASE_SITE_ID" --arg mode "$([[ "$APPLY" == true ]] && echo apply || echo dry-run)" --argjson before "$BEFORE" --argjson after "$AFTER" --argjson deleted "$DELETED" --argjson waiting "$WAITING" --argjson skipped "$SKIPPED" '{projectId:$project,siteId:$site,mode:$mode,channelsBefore:$before,channelsAfter:$after,deleted:$deleted,waiting:$waiting,skipped:$skipped}' > "$OUT/summary.json"
log "Complete: mode=$([[ "$APPLY" == true ]] && echo apply || echo dry-run), channels before=$BEFORE after=$AFTER, deleted=$DELETED, waiting=$WAITING, skipped=$SKIPPED"
{
  echo "## Firebase Hosting cleanup"
  echo "- Mode: $([[ "$APPLY" == true ]] && echo APPLY || echo DRY-RUN)"
  echo "- Channels before/after: $BEFORE / $AFTER"
  echo "- Deleted: $DELETED; waiting: $WAITING; skipped: $SKIPPED"
  echo "- Live channel is excluded; no live release, retention, domain, DNS or billing setting is changed."
} >> "$GITHUB_STEP_SUMMARY"
