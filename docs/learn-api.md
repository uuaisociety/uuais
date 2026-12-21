# Learning System API (learn.uuais.com ↔ www)

The UUAIS Learning System gateway calls www server-to-server. The token is shared only with the gateway.

## `POST /api/learn/eligibility`
- **Auth:** `Authorization: Bearer $LEARN_GATEWAY_TOKEN`. The route fails closed when the token is unset. Wrong tokens are rate-limited: 10 per 15 minutes per IP, then 429.
- **Body:** `{ "uid": "<firebase uid>" }`. The gateway has already verified the member's Firebase ID token.
- **Response:** `{ "eligible": true, "displayName": "Ada" }` or `{ "eligible": false }`. Eligible means `users/{uid}.isMember === true` and a non-empty `privacyAcceptedAt`. Nothing else from the profile is returned.

## Environment
- `LEARN_GATEWAY_TOKEN`: random, 32 bytes or more. The gateway holds the same value as `WWW_SERVICE_TOKEN`.
