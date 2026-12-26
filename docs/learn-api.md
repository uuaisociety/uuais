# Learning System API (learn.uuais.com ↔ www)

The UUAIS Learning System gateway calls www server-to-server. The token is shared only with the gateway.

## `POST /api/learn/eligibility`

- **Auth:** `Authorization: Bearer $LEARN_GATEWAY_TOKEN`. The route fails closed when the token is unset. Wrong tokens are rate-limited: 10 per 15 minutes per IP, then 429.
- **Body:** `{ "uid": "<firebase uid>" }`. The gateway has already verified the member's Firebase ID token.
- **Response:** `{ "eligible": true, "displayName": "Ada" }`, `{ "eligible": false }`, or `{ "eligible": false, "reason": "pilot" }`. Nothing else from the profile is returned.
  - Eligible means `users/{uid}.isMember === true` and a non-empty `privacyAcceptedAt`.
  - **Closed pilot:** the account also needs a verified `@uuais.com` email or the `learnBeta` custom claim. Both are read from Firebase Auth on every check, so granting takes effect at the next sign-in. Revoking ends a signed-in student's sessions at the gateway's next re-check, within 24 hours, and blocks them at their next sign-in. Without either, a member gets `reason: "pilot"`, and the gateway shows a closed-pilot message instead of "Join UUAIS". Set `LEARN_OPEN_TO_MEMBERS=1` to open the system to every member.
  - **Granting access:** `npm run set:learn-beta -- <email> [<email> ...] true`, or `false` to revoke. `--file <path>` reads one email per line. It uses the same credentials as `set:admin`.

## `GET /api/learn/access`

Used by the site header to show the "Learn" link under Projects. It answers `{ "access": true | false }` for the signed-in account, by the same rule as the eligibility route (`lib/learn-access.ts`). It only decides what the menu shows; the gateway checks access itself.

## Admin dashboard: Learning System tab (`/admin`, tab "Learning System")

- **Reads:** usage statistics (active students per day, week and month; AI cost over time against the monthly budget; cache hits; error and allowance rates) and the current model policy.
- **Students (super admins only, reading included):** each student's spend this week and over 30 days, the tutor models they used, a reset of the week's allowance and a choice of tutor.
  - The gateway knows account IDs only. `GET /api/admin/learning/students` adds names and emails from Firebase on the server, and nothing is stored.
  - Students on their own OpenRouter key are listed without figures.
  - A reset gives the student a new key at their next message. The gateway logs resets and tutor changes.
- **Writes (super admins only):** the tutor model and its reasoning effort, the background model, and the AI kill switch for everyone.
- **Admin proxy:** the browser calls `/api/admin/learning/*`. That route checks the admin session, allows writes only for super admins, and forwards to the gateway's `/admin/api/*`.
  - It sends `LEARN_GATEWAY_TOKEN` **and** the admin's own Firebase ID token, which the gateway re-verifies (it checks the `admin` and `superAdmin` claims itself).
  - Only known paths, methods and query keys pass through.
- **Student feedback:** `lesson-feedback` lists the thumbs students give after 5, 10, 20 and 40 questions in a session, and so on, with their optional comment and, if they ticked it, the last question and reply. Entries carry the model and the month, never the day, a name or an account ID.
- **Privacy:** groups of fewer than 5 students are hidden by the gateway, apart from the student list above. Apart from excerpts a student chose to share, nothing in the dashboard can read students' conversations.

## Account erasure

`lib/account-erasure.ts` calls the gateway's `POST /hooks/www/erase` right after deleting the CV consent record.

- If the gateway is configured but unreachable, the erasure stops and the account stays intact, so it can be retried.
- A `202` means the gateway accepted the erasure and finishes the remaining steps (the app's database, the OpenRouter key) itself.

## Environment (www)

- `LEARN_GATEWAY_URL`: the gateway's public URL, e.g. `https://learn.uuais.com`. When unset, learning-data erasure and the dashboard are disabled.
- `LEARN_GATEWAY_TOKEN`: the shared service token. The gateway holds the same value as `WWW_SERVICE_TOKEN`.
- `LEARN_OPEN_TO_MEMBERS`: unset during the closed pilot, so only verified `@uuais.com` accounts and `learnBeta` accounts get in. Set it to `1` to admit every eligible member.
