# Gameore

Use Node.js 24.2+ and run these commands from the repository root.

```sh
npm --prefix Backend ci
npm --prefix customer ci
npm --prefix customer run build
npm --prefix Backend start
```

Open http://127.0.0.1:3000/#signup. For live frontend updates run npm --prefix customer run dev alongside the API. Run npm --prefix Backend test for isolated tests.

## Backend/.env

Keep this file private. Restart after configuration changes.

- MONGODB_URI connects to MongoDB. MONGODB_DB overrides the database name. The default test database maps to gameore.
- MSG91_TEST_MODE=false uses real SMS. Configure WIDGET_ID and TOKEN_AUTH or AUTHKEY. TOKEN_AUTH takes precedence.
- MSG91_TEST_MODE=true displays local codes, uses demo_users instead of users and disables admin status. Only use this locally.
- ADMIN_PHONES accepts comma-separated numbers. Ten local digits default to India. Use + and the country code for international numbers.

Users are keyed by normalized phone number. Each account has one active 24-hour session. OTP challenges expire after five minutes, five failed attempts, resend or restart. Production requires HTTPS for cookies.
