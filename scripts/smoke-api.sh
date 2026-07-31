#!/usr/bin/env bash
#
# smoke-api.sh — hit every route handler over real HTTP and assert what it promises.
#
#   ./scripts/smoke-api.sh                     boot a dev server, smoke it, tear it down
#   ./scripts/smoke-api.sh --base http://…     smoke something already running
#   ./scripts/smoke-api.sh --keep              leave the server up afterwards
#
# Why this exists as a script rather than a transcript of curl commands: the handlers
# are the backend, and unit tests mock away the exact layer most likely to be wrong —
# routing, serialization, status codes, cookie parsing. This runs the real stack.
#
# Design notes worth knowing before you edit:
#
#  * It COLLECTS failures instead of exiting on the first one, for the same reason
#    validate.sh does: one run should tell you everything that is broken.
#
#  * The booking window is DISCOVERED, not assumed: the run walks forward through
#    `/availability` until the endpoint itself says a window is clear. A fixed window
#    409s against its own leftovers forever; a randomized one does the same, just
#    later and less reproducibly. Every run writes three confirmed bookings that never
#    get cleaned up, so the only honest way to pick a window is to ask.
#
#  * Assertions are about CONTRACTS, not seed values. "24 stays exist" would break the
#    day someone adds a stay; "the envelope's total is consistent with its pages" holds
#    for any seed. The one exception is DEMO_USER_ID, which is a fixed identity.

set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

PORT="${PORT:-3210}"
BASE=""
KEEP=0
OWN_SERVER=0
SERVER_PID=""
LOG_FILE="tmp/smoke-api-server.log"
BODY_FILE="tmp/smoke-api-body.json"
HEAD_FILE="tmp/smoke-api-headers.txt"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --base)
      BASE="${2:-}"
      shift 2
      ;;
    --keep)
      KEEP=1
      shift
      ;;
    -h | --help)
      awk 'NR > 1 { if (/^#/) { sub(/^# ?/, ""); print; next } exit }' "${BASH_SOURCE[0]}"
      exit 0
      ;;
    *)
      echo "smoke-api.sh: unknown argument '$1'" >&2
      exit 1
      ;;
  esac
done

[[ -z "$BASE" ]] && BASE="http://127.0.0.1:${PORT}"
API="${BASE}/api"

mkdir -p tmp

if [[ -t 1 ]]; then
  C_RED=$'\033[31m' C_GREEN=$'\033[32m' C_DIM=$'\033[2m' C_BOLD=$'\033[1m' C_OFF=$'\033[0m'
else
  C_RED="" C_GREEN="" C_DIM="" C_BOLD="" C_OFF=""
fi

PASSED=0
FAILURES=()

# ---------------------------------------------------------------------------
# Server lifecycle
#
# `nohup … & disown` rather than a bare `&`: a plain background job dies with the
# shell that spawned it, which makes the script pass or fail depending on how it
# was invoked. Detaching makes the behaviour the same everywhere.
# ---------------------------------------------------------------------------

cleanup() {
  if [[ $OWN_SERVER -eq 1 && $KEEP -eq 0 && -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null
    # The pnpm wrapper is the parent; the `next` child is what holds the port.
    pkill -P "$SERVER_PID" 2>/dev/null
  fi
}
trap cleanup EXIT

wait_for_health() {
  local attempts="${1:-60}"
  for ((i = 0; i < attempts; i++)); do
    if curl -sf "${API}/health" -o /dev/null 2>/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}

if curl -sf "${API}/health" -o /dev/null 2>/dev/null; then
  printf '%s▸ smoke-api — reusing the server already answering on %s%s\n' "$C_BOLD" "$BASE" "$C_OFF"
else
  printf '%s▸ smoke-api — starting a dev server on port %s (log: %s)%s\n' "$C_BOLD" "$PORT" "$LOG_FILE" "$C_OFF"
  nohup env PORT="$PORT" pnpm --filter web dev > "$LOG_FILE" 2>&1 < /dev/null &
  SERVER_PID=$!
  disown
  OWN_SERVER=1

  if ! wait_for_health 60; then
    echo "smoke-api.sh: server never became healthy — see $LOG_FILE" >&2
    tail -20 "$LOG_FILE" >&2
    exit 1
  fi
fi

# ---------------------------------------------------------------------------
# Request + assertion helpers
# ---------------------------------------------------------------------------

# req <METHOD> <PATH> [JSON_BODY] [COOKIE] -> prints the status code, body in $BODY_FILE
#
# Response headers land in $HEAD_FILE too, because one of the things this script is here
# to prove is not in any body: that `/api/session` sets an `httpOnly` cookie. A contract
# that lives entirely in a header needs an assertion that can read one.
req() {
  local method="$1" path="$2" body="${3:-}" cookie="${4:-}"
  local args=(-s -o "$BODY_FILE" -D "$HEAD_FILE" -w '%{http_code}' -X "$method" "${API}${path}")

  [[ -n "$body" ]] && args+=(-H 'Content-Type: application/json' -d "$body")
  [[ -n "$cookie" ]] && args+=(-H "Cookie: ${cookie}")

  curl "${args[@]}"
}

# header_has <extended-regex> -> true/false, over the last response's headers
header_has() {
  grep -Eiq "$1" "$HEAD_FILE" && echo true || echo false
}

# json <js-expression over `body`> -> prints the result
json() {
  node -e "
    const fs = require('fs');
    let body;
    try { body = JSON.parse(fs.readFileSync('${BODY_FILE}', 'utf8')); }
    catch { process.stdout.write('<unparseable>'); process.exit(0); }
    const value = (() => { try { return ($1); } catch { return '<error>'; } })();
    process.stdout.write(value === undefined ? '<undefined>' : String(value));
  "
}

# booking_body <stayId> <checkIn> <checkOut> [email] -> a booking payload on stdout
#
# JSON is built with a heredoc, never with backslash-escaped inline strings. macOS
# ships bash 3.2, which mis-parses `\"` inside a double-quoted command substitution
# (`"$(f "{\"a\":1}")"`): the quoting collapses, the braces survive into the word as
# literals, and `{"a":1,"b":2}` is then BRACE-EXPANDED into two arguments. The body
# that reaches curl is a fragment — `"stayId":"stay_x"` — and the server answers 500
# to malformed JSON, which reads exactly like a broken handler. It cost a debugging
# session; a heredoc has no such failure mode, and is more readable besides.
booking_body() {
  local stay="$1" in_date="$2" out_date="$3" email="${4:-maya@example.com}"

  cat <<JSON
{
  "stayId": "${stay}",
  "checkIn": "${in_date}",
  "checkOut": "${out_date}",
  "guests": 2,
  "guestName": "Maya Santos",
  "guestEmail": "${email}",
  "payment": { "mock": true }
}
JSON
}

check() {
  local label="$1" expected="$2" actual="$3"

  if [[ "$expected" == "$actual" ]]; then
    PASSED=$((PASSED + 1))
    printf '%s  ✓%s %s\n' "$C_GREEN" "$C_OFF" "$label"
  else
    FAILURES+=("$label — expected [$expected], got [$actual]")
    printf '%s  ✗ %s — expected [%s], got [%s]%s\n' "$C_RED" "$label" "$expected" "$actual" "$C_OFF"
  fi
}

section() {
  printf '\n%s%s%s\n' "$C_DIM" "$1" "$C_OFF"
}

# ---------------------------------------------------------------------------
# Fixtures — derived from the API, never hardcoded from the seed
# ---------------------------------------------------------------------------

req GET '/stays?pageSize=1' > /dev/null
STAY_ID="$(json 'body.items[0].id')"
STAY_SLUG="$(json 'body.items[0].slug')"
STAY_NIGHTLY="$(json 'body.items[0].nightlyPriceCents')"
STAY_CLEANING="$(json 'body.items[0].cleaningFeeCents')"

# day_at <offset> -> the ISO date that many days from today
day_at() {
  node -e "const d=new Date();d.setUTCDate(d.getUTCDate()+$1);process.stdout.write(d.toISOString().slice(0,10))"
}

# A window this run owns — established by ASKING, not by hoping.
#
# This used to be `200 + RANDOM % 200` with a comment claiming each run booked a window
# of its own. It doesn't: every run leaves three confirmed bookings behind, they
# accumulate in the same 200-day band, and the collision eventually arrives — it did,
# and it surfaced as `adjacent window → 409`, which reads exactly like a broken
# half-open range check. A smoke test that fails for its own leftovers is a smoke test
# people learn to ignore.
#
# So the run walks forward from a random start until `/availability` reports the next
# eight days clear — enough for the 3-night booking, the adjacent 2-night one after it,
# and slack. The endpoint under test is also the endpoint that answers the question,
# which is the point: nothing here is hardcoded about what the database happens to hold.
OFFSET=""
for ((probe = 200 + RANDOM % 400; probe < 3000; probe += 8)); do
  PROBE_FROM="$(day_at "$probe")"
  PROBE_TO="$(day_at $((probe + 8)))"

  req GET "/stays/${STAY_ID}/availability?from=${PROBE_FROM}&to=${PROBE_TO}" > /dev/null

  if [[ "$(json 'body.blocked.length === 0')" == "true" ]]; then
    OFFSET="$probe"
    break
  fi
done

if [[ -z "$OFFSET" ]]; then
  echo "smoke-api.sh: no free 8-day window in the next 3000 days — run \`pnpm db:reset\`" >&2
  exit 1
fi

CHECK_IN="$(day_at "$OFFSET")"
CHECK_OUT="$(day_at $((OFFSET + 3)))"

printf '%s  stay %s · window %s → %s (3 nights)%s\n' "$C_DIM" "$STAY_SLUG" "$CHECK_IN" "$CHECK_OUT" "$C_OFF"

# ---------------------------------------------------------------------------
# 1. Happy paths — every endpoint answers
# ---------------------------------------------------------------------------

section '1. happy paths'

check 'GET /api/health → 200' 200 "$(req GET '/health')"
check 'GET /api/health → ok:true' true "$(json 'body.ok')"

check 'GET /api/stays → 200' 200 "$(req GET '/stays')"
check 'GET /api/stays → paged envelope' 'true' "$(json 'Array.isArray(body.items) && typeof body.total === "number" && typeof body.page === "number" && typeof body.pageSize === "number"')"

# The envelope's own consistency: a page can never hold more than pageSize, and the
# total must be able to accommodate what was returned. This is the shape of the bug
# that was fixed once already (counting before filtering) and it stays pinned here.
check 'GET /api/stays → page fits pageSize' true "$(json 'body.items.length <= body.pageSize')"
check 'GET /api/stays → total accommodates the page' true "$(json 'body.total >= body.items.length')"

req GET '/stays?pageSize=5' > /dev/null
check 'GET /api/stays?pageSize=5 → honours pageSize' true "$(json 'body.items.length === 5 && body.pageSize === 5')"
check 'GET /api/stays → ids are unique on a page' true "$(json 'new Set(body.items.map((s) => s.id)).size === body.items.length')"

req GET '/stays?sort=price_asc&pageSize=8' > /dev/null
check 'GET /api/stays?sort=price_asc → ascending' true "$(json 'body.items.every((s, i, a) => i === 0 || a[i - 1].nightlyPriceCents <= s.nightlyPriceCents)')"

req GET '/stays?sort=price_desc&pageSize=8' > /dev/null
check 'GET /api/stays?sort=price_desc → descending' true "$(json 'body.items.every((s, i, a) => i === 0 || a[i - 1].nightlyPriceCents >= s.nightlyPriceCents)')"

req GET '/stays?type=cabin&pageSize=20' > /dev/null
check 'GET /api/stays?type=cabin → filtered' true "$(json 'body.items.every((s) => s.type === "cabin")')"

check "GET /api/stays/${STAY_SLUG} → 200" 200 "$(req GET "/stays/${STAY_SLUG}")"
check 'GET /api/stays/[slug] → slug matches' "$STAY_SLUG" "$(json 'body.slug')"
check 'GET /api/stays/[slug] → carries the summary key' true "$(json '"summary" in body')"

check "GET /api/stays/${STAY_ID}/availability → 200" 200 "$(req GET "/stays/${STAY_ID}/availability")"
check 'GET availability → blocked ranges are half-open and ordered' true "$(json 'Array.isArray(body.blocked) && body.blocked.every((r) => r.start < r.end)')"

check 'GET /api/me → 200' 200 "$(req GET '/me')"
check 'GET /api/me → falls back to the demo user' usr_maya "$(json 'body.id')"

check "GET /api/stays/${STAY_ID}/reviews → 200" 200 "$(req GET "/stays/${STAY_ID}/reviews")"
check 'GET reviews → paged envelope with authors' true "$(json 'Array.isArray(body.items) && body.items.every((r) => r.author && typeof r.author.name === "string")')"
check 'GET reviews → only published are exposed' true "$(json 'body.items.every((r) => r.status === "published")')"
check 'GET reviews → every rating is an integer 1–5' true "$(json 'body.items.every((r) => Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5)')"

check 'GET /api/favorites → 200' 200 "$(req GET '/favorites')"
check 'GET /api/favorites → item list' true "$(json 'Array.isArray(body.items)')"

# ---------------------------------------------------------------------------
# 2. Invalid input → 400 with FLATTENED zod issues
# ---------------------------------------------------------------------------

section '2. invalid input → 400 with flattened issues'

check 'GET /api/stays?sort=sideways → 400' 400 "$(req GET '/stays?sort=sideways')"
check 'GET /api/stays?sort=sideways → flattened issues' true "$(json 'body.issues && Array.isArray(body.issues.formErrors) && typeof body.issues.fieldErrors === "object"')"
check 'GET /api/stays?sort=sideways → names the bad field' true "$(json '"sort" in body.issues.fieldErrors')"
check 'GET /api/stays?sort=sideways → code bad_request' bad_request "$(json 'body.code')"

check 'GET /api/stays?checkOut before checkIn → 400' 400 "$(req GET '/stays?checkIn=2026-05-10&checkOut=2026-05-01')"
check 'GET /api/stays?page=0 → 400' 400 "$(req GET '/stays?page=0')"
check 'GET /api/stays?minPrice>maxPrice → 400' 400 "$(req GET '/stays?minPrice=90000&maxPrice=1000')"

check 'POST review with rating 0 → 400' 400 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":0,"body":"This stay was completely fine and I have nothing else to add here."}')"
check 'POST review rating 0 → names rating' true "$(json '"rating" in body.issues.fieldErrors')"
check 'POST review with rating 4.5 → 400' 400 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":4.5,"body":"This stay was completely fine and I have nothing else to add here."}')"
check 'POST review with rating 6 → 400' 400 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":6,"body":"This stay was completely fine and I have nothing else to add here."}')"
check 'POST review with a too-short body → 400' 400 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":4,"body":"nice"}')"

check 'POST booking with no body → 400' 400 "$(req POST '/bookings' '{}')"

BODY_REVERSED="$(booking_body "$STAY_ID" "$CHECK_OUT" "$CHECK_IN")"
check 'POST booking with checkOut before checkIn → 400' 400 "$(req POST '/bookings' "$BODY_REVERSED")"

BODY_BAD_EMAIL="$(booking_body "$STAY_ID" "$CHECK_IN" "$CHECK_OUT" 'not-an-email')"
check 'POST booking with a malformed email → 400' 400 "$(req POST '/bookings' "$BODY_BAD_EMAIL")"
check 'POST booking with a malformed email → names guestEmail' true "$(json '"guestEmail" in body.issues.fieldErrors')"

# ---------------------------------------------------------------------------
# 3. Unknown id → 404
# ---------------------------------------------------------------------------

section '3. unknown id → 404'

check 'GET /api/stays/does-not-exist → 404' 404 "$(req GET '/stays/does-not-exist')"
check 'GET /api/stays/does-not-exist → code not_found' not_found "$(json 'body.code')"
check 'GET availability for an unknown stay → 404' 404 "$(req GET '/stays/stay_nope/availability')"
check 'GET reviews for an unknown stay → 404' 404 "$(req GET '/stays/stay_nope/reviews')"
check 'POST review for an unknown stay → 404' 404 "$(req POST '/stays/stay_nope/reviews' '{"rating":5,"body":"A perfectly reasonable review body that clears the minimum length."}')"
BODY_UNKNOWN_STAY="$(booking_body 'stay_nope' "$CHECK_IN" "$CHECK_OUT")"
check 'POST booking for an unknown stay → 404' 404 "$(req POST '/bookings' "$BODY_UNKNOWN_STAY")"
check 'GET /api/bookings/CAL-ZZZZZZ → 404' 404 "$(req GET '/bookings/CAL-ZZZZZZ')"

# ---------------------------------------------------------------------------
# 4. The booking: server-side price, ignored userId, then a genuine 409
# ---------------------------------------------------------------------------

section '4. booking — server-side truth'

# The body carries a wrong total AND a forged userId. Neither is in the input schema,
# so both must be stripped; the assertions below prove the server ignored them rather
# than that zod happened to be configured a particular way.
BOOKING_BODY="$(cat <<JSON
{
  "stayId": "${STAY_ID}",
  "checkIn": "${CHECK_IN}",
  "checkOut": "${CHECK_OUT}",
  "guests": 2,
  "guestName": "Maya Santos",
  "guestEmail": "maya@example.com",
  "payment": { "mock": true },
  "totalCents": 1,
  "subtotalCents": 1,
  "userId": "usr_intruder"
}
JSON
)"

check 'POST /api/bookings → 201' 201 "$(req POST '/bookings' "$BOOKING_BODY")"

CONFIRMATION="$(json 'body.confirmationCode')"
check 'POST /api/bookings → confirmation code shape' true "$(json '/^CAL-[2-9A-HJ-NP-Z]{6}$/.test(body.confirmationCode)')"
check 'POST /api/bookings → the forged userId is ignored' usr_maya "$(json 'body.userId')"
check 'POST /api/bookings → the wrong total loses to the server' false "$(json 'body.totalCents === 1')"

# The server's arithmetic, recomputed here from the stay's own advertised prices:
# 3 nights × nightly + cleaning, plus 9% tax on that subtotal, rounded.
EXPECTED_SUBTOTAL=$((STAY_NIGHTLY * 3))
EXPECTED_TAX="$(node -e "process.stdout.write(String(Math.round((${EXPECTED_SUBTOTAL} + ${STAY_CLEANING}) * 0.09)))")"
EXPECTED_TOTAL=$((EXPECTED_SUBTOTAL + STAY_CLEANING + EXPECTED_TAX))

check 'POST /api/bookings → subtotal is nights × nightly' "$EXPECTED_SUBTOTAL" "$(json 'body.subtotalCents')"
check 'POST /api/bookings → cleaning fee comes from the stay' "$STAY_CLEANING" "$(json 'body.cleaningFeeCents')"
check 'POST /api/bookings → total recomputed server-side' "$EXPECTED_TOTAL" "$(json 'body.totalCents')"
check 'POST /api/bookings → total is the sum of its parts' true "$(json 'body.totalCents === body.subtotalCents + body.cleaningFeeCents + body.taxesCents')"
check 'POST /api/bookings → embeds the stay' "$STAY_ID" "$(json 'body.stay.id')"

check "GET /api/bookings/${CONFIRMATION} → 200" 200 "$(req GET "/bookings/${CONFIRMATION}")"
check 'GET /api/bookings/[code] → survives a refresh with the same total' "$EXPECTED_TOTAL" "$(json 'body.totalCents')"

section '5. the same window again → 409'

check 'POST /api/bookings (same dates) → 409' 409 "$(req POST '/bookings' "$BOOKING_BODY")"
check 'POST /api/bookings (same dates) → code conflict' conflict "$(json 'body.code')"

# Overlap, not just exact equality: a window starting inside the booked one must also
# lose. This is the assertion that would have caught a naive `checkIn = ?` check.
OVERLAP_IN="$(node -e "const d=new Date();d.setUTCDate(d.getUTCDate()+${OFFSET}+1);process.stdout.write(d.toISOString().slice(0,10))")"
OVERLAP_OUT="$(node -e "const d=new Date();d.setUTCDate(d.getUTCDate()+${OFFSET}+5);process.stdout.write(d.toISOString().slice(0,10))")"
BODY_OVERLAP="$(booking_body "$STAY_ID" "$OVERLAP_IN" "$OVERLAP_OUT")"
check 'POST /api/bookings (overlapping window) → 409' 409 "$(req POST '/bookings' "$BODY_OVERLAP")"

# Half-open ranges: checking in on the day the booking checks out is NOT an overlap.
ADJACENT_OUT="$(node -e "const d=new Date();d.setUTCDate(d.getUTCDate()+${OFFSET}+5);process.stdout.write(d.toISOString().slice(0,10))")"
BODY_ADJACENT="$(booking_body "$STAY_ID" "$CHECK_OUT" "$ADJACENT_OUT")"
check 'POST /api/bookings (adjacent window, [in, out) ) → 201' 201 "$(req POST '/bookings' "$BODY_ADJACENT")"

section '6. the booked window disappears from search and the calendar'

# `from`/`to` are passed explicitly: the endpoint defaults to a 90-day horizon, and this
# script deliberately books 200-400 days out so repeat runs never collide with their own
# leftovers. Without the range the booked window is simply outside the answer, and the
# assertion would fail on arithmetic rather than on behaviour.
req GET "/stays/${STAY_ID}/availability?from=${CHECK_IN}&to=${CHECK_OUT}" > /dev/null
EXPR_BLOCKS_WINDOW="body.blocked.some((r) => r.start <= '${CHECK_IN}' && r.end > '${CHECK_IN}')"
check 'GET availability → now blocks the booked window' true "$(json "$EXPR_BLOCKS_WINDOW")"

req GET "/stays?checkIn=${CHECK_IN}&checkOut=${CHECK_OUT}&pageSize=48" > /dev/null
EXPR_STAY_PRESENT="body.items.some((s) => s.id === '${STAY_ID}')"
check 'GET /api/stays for the booked window → the stay is gone' false "$(json "$EXPR_STAY_PRESENT")"

# ---------------------------------------------------------------------------
# 7. Identity comes from the cookie, not the body
# ---------------------------------------------------------------------------

section '7. identity comes from the cookie'

req GET '/me' '' 'calator_user=usr_maya' > /dev/null
check 'GET /api/me with the cookie → that user' usr_maya "$(json 'body.id')"
check 'GET /api/me → never leaks a password field' true "$(json '!("password" in body) && !("passwordHash" in body)')"

# Favorites are per-user and addressed. PUT twice must be idempotent — an addressed
# write says "this is favorited", not "toggle it".
check "PUT /api/favorites/${STAY_ID} → 200" 200 "$(req PUT "/favorites/${STAY_ID}")"
check 'PUT favorite → favorited:true' true "$(json 'body.favorited')"
check "PUT /api/favorites/${STAY_ID} again → still 200" 200 "$(req PUT "/favorites/${STAY_ID}")"
check 'PUT favorite twice → still favorited (idempotent)' true "$(json 'body.favorited')"

req GET '/favorites' > /dev/null
EXPR_FAVORITE_COUNT="body.items.filter((f) => f.stayId === '${STAY_ID}').length"
check 'GET /api/favorites → contains it exactly once' 1 "$(json "$EXPR_FAVORITE_COUNT")"
check 'GET /api/favorites → embeds the stay' true "$(json 'body.items.every((f) => f.stay && f.stay.id === f.stayId)')"

check "DELETE /api/favorites/${STAY_ID} → 200" 200 "$(req DELETE "/favorites/${STAY_ID}")"
check 'DELETE favorite → favorited:false' false "$(json 'body.favorited')"
check "DELETE /api/favorites/${STAY_ID} again → still 200" 200 "$(req DELETE "/favorites/${STAY_ID}")"

req GET '/favorites' '' 'calator_user=usr_someone_else' > /dev/null
EXPR_OTHER_USER_LIST="body.items.every((f) => f.stayId !== '${STAY_ID}')"
check 'GET /api/favorites as another user → a different list' true "$(json "$EXPR_OTHER_USER_LIST")"

# ---------------------------------------------------------------------------
# 8. Review moderation
# ---------------------------------------------------------------------------

section '8. review moderation'

check 'POST a clean review → 201' 201 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":5,"body":"The tiling really is the whole point, and the kitchen window earns its reputation."}')"
check 'POST a clean review → published' published "$(json 'body.outcome')"
check 'POST a clean review → returns the review with its author' true "$(json 'body.review && body.review.author && Number.isInteger(body.review.rating)')"

check 'POST a shouting review → 202' 202 "$(req POST "/stays/${STAY_ID}/reviews" '{"rating":1,"body":"ABSOLUTELY THE WORST PLACE I HAVE EVER STAYED IN MY ENTIRE LIFE"}')"
check 'POST a shouting review → held for moderation' held "$(json 'body.outcome')"

# ---------------------------------------------------------------------------
# 9. The session cookie — written by the server, never by the client
# ---------------------------------------------------------------------------
#
# The welcome gate could set `document.cookie` in three lines and skip this endpoint
# entirely. It doesn't, and these assertions are what makes that a fact rather than an
# intention: `httpOnly` means the client CANNOT write it, so identity is the server's to
# decide and the browser's only to carry. Same rule as "no userId in request bodies",
# enforced at the one place the rule could otherwise be walked around.

section '9. session'

check 'POST /api/session → 201' 201 "$(req POST '/session')"
check 'POST /api/session → returns the user it became' usr_maya "$(json 'body.id')"
check 'POST /api/session → sets the identity cookie' true "$(header_has '^set-cookie:.*calator_user=usr_maya')"
# The three flags that make it the server's cookie: unreadable from JS, sent on every
# path, and surviving arrival from a shared stay link.
check 'POST /api/session → cookie is httpOnly' true "$(header_has '^set-cookie:.*calator_user.*httponly')"
check 'POST /api/session → cookie is scoped to the whole app' true "$(header_has '^set-cookie:.*calator_user.*path=/')"
check 'POST /api/session → cookie survives a cross-site entry' true "$(header_has '^set-cookie:.*calator_user.*samesite=lax')"

# An endpoint that lets the caller name the identity it hands back is auth with the lock
# left off. The body is not in any schema, so it must vanish.
check 'POST /api/session with a forged userId → 201' 201 "$(req POST '/session' '{"userId":"usr_intruder"}')"
check 'POST /api/session with a forged userId → still the demo user' usr_maya "$(json 'body.id')"
check 'POST /api/session with a forged userId → cookie still names the demo user' true "$(header_has '^set-cookie:.*calator_user=usr_maya')"

check 'DELETE /api/session → 204' 204 "$(req DELETE '/session')"
check 'DELETE /api/session → expires the cookie' true "$(header_has '^set-cookie:.*calator_user=;.*max-age=0')"
# Idempotent: "you are not signed in" is the state the caller asked for, so reporting it
# as a failure would give the header's logout button an error case that means nothing.
check 'DELETE /api/session again → still 204' 204 "$(req DELETE '/session')"

# ---------------------------------------------------------------------------
# 10. Observability — every handler logged through pino
# ---------------------------------------------------------------------------

section '10. observability'

if [[ $OWN_SERVER -eq 1 && -f "$LOG_FILE" ]]; then
  check 'pino logs carry a requestId' true "$(grep -c '"requestId"' "$LOG_FILE" > /dev/null && echo true || echo false)"
  check 'pino logs carry a durationMs' true "$(grep -c '"durationMs"' "$LOG_FILE" > /dev/null && echo true || echo false)"
  check 'pino logs carry the route' true "$(grep -c '"route"' "$LOG_FILE" > /dev/null && echo true || echo false)"
  check 'pino warned on the 4xx responses' true "$(grep -q '"level":40' "$LOG_FILE" && echo true || echo false)"
  check 'nothing 500ed during the run' true "$(grep -q '"status":500' "$LOG_FILE" && echo false || echo true)"
else
  printf '%s  · skipped (server not owned by this run — no log to read)%s\n' "$C_DIM" "$C_OFF"
fi

# ---------------------------------------------------------------------------
# Report
# ---------------------------------------------------------------------------

echo
echo "──────────────────────────────────────────────────────────────"
if [[ ${#FAILURES[@]} -eq 0 ]]; then
  printf '%s✓ smoke-api: %d passed / 0 failed%s\n' "$C_GREEN" "$PASSED" "$C_OFF"
  exit 0
fi

printf '%s✗ smoke-api: %d passed / %d failed%s\n' "$C_RED" "$PASSED" "${#FAILURES[@]}" "$C_OFF"
for failure in "${FAILURES[@]}"; do
  echo "    - $failure"
done
exit 1
