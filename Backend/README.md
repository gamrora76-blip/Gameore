# Shared Express API

Run `npm ci` and `npm start` from Backend. Run `npm test` for isolated tests.
The server uses Backend/.env and listens on 127.0.0.1 port 3000 by default.
Each frontend can proxy /api to http://127.0.0.1:3000 without stripping the prefix.
The API runs independently of frontend builds. The customer build is also served at / when available.

## Routes

All three clients use the same HTTP-only session cookie. Send JSON for POST requests.

| Method | Path | Input or access |
| --- | --- | --- |
| POST | /api/auth/otp | phone, signup (boolean), name for signup |
| POST | /api/auth/verify | id from the OTP response and code as a string |
| POST | /api/auth/logout | Empty JSON object |
| GET | /api/me | Signed-in profile and access flags |
| GET | /api/customer/me | Any signed-in account |
| GET | /api/admin/me | Number listed in ADMIN_PHONES |
| GET | /api/venue-manager/me | MongoDB user with role set to venue-manager |

The original /api/otp, /api/verify and /api/logout paths remain available.
Missing sessions return 401. Insufficient permissions return 403.
Demo accounts have customer access only. Signup cannot assign roles.

## Code layout

server.js starts the service. src/config/database.js connects to MongoDB.
src/app.js mounts the shared src/auth routes and the customer, admin and
venue-manager routers. Add role-specific endpoints to their respective
src folders. Manager operations on venues must also check venue ownership.
