# Learning System API (learn.uuais.com ↔ www)

The UUAIS Learning System gateway calls www server-to-server. The token is shared only with the gateway.

## `POST /api/learn/eligibility`
- **Auth:** `Authorization: Bearer $LEARN_GATEWAY_TOKEN`. The route fails closed when the token is unset. Wrong tokens are rate-limited: 10 per 15 minutes per IP, then 429.
- **Body:** `{ "uid": "<firebase uid>" }`. The gateway has already verified the member's Firebase ID token.
- **Response:** `{ "eligible": true, "displayName": "Ada" }` or `{ "eligible": false }`. Eligible means `users/{uid}.isMember === true` and a non-empty `privacyAcceptedAt`. Nothing else from the profile is returned.

## Environment


## Admin dashboard: Learning System tab (`/admin`, tab "Learning System")
- **Reads:** usage statistics (active students per day, week and month; AI cost over time against the monthly budget; cache hits; error and allowance rates) and the current model policy.
- **Writes (super admins only):** the tutor model and its reasoning effort, the background model, and the AI kill switch for everyone.
- **Admin proxy:** the browser calls `/api/admin/learning/*`. That route checks the admin session, allows writes only for super admins, and forwards to the gateway's `/admin/api/*`.
  - It sends `LEARN_GATEWAY_TOKEN` **and** the admin's own Firebase ID token, which the gateway re-verifies (it checks the `admin` and `superAdmin` claims itself).
  - Only known paths, methods and query keys pass through.
- **Privacy:** groups of fewer than 5 students are hidden by the gateway. Nothing in the dashboard can read students' conversations.

## Account erasure
`lib/account-erasure.ts` calls the gateway's `POST /hooks/www/erase` right after deleting the CV consent record.
- If the gateway is configured but unreachable, the erasure stops and the account stays intact, so it can be retried.
- A `202` means the gateway accepted the erasure and finishes the remaining steps (the app's database, the OpenRouter key) itself.

## Environment (www)
- `LEARN_GATEWAY_URL`: the gateway's public URL, e.g. `https://learn.uuais.com`. When unset, learning-data erasure and the dashboard are disabled.
- `LEARN_GATEWAY_TOKEN`: the shared service token. The gateway holds the same value as `WWW_SERVICE_TOKEN`.
