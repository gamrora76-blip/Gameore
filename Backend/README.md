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

## Venue manager authentication

Build with `npm --prefix venue-manager run build` from the repository root and open
http://127.0.0.1:3000/venue-manager/ after starting Express. For development,
run `npm --prefix venue-manager run dev` alongside Express.

POST /api/venue-manager/auth/otp accepts mode (signup, login or reset), phone
and password. Include name for signup, the new password for reset and optional
remember=true for a 30-day login. Other sessions expire in 24 hours.
POST /api/venue-manager/auth/verify accepts id and code. POST /api/venue-manager/auth/logout
accepts an empty JSON object. GET /api/venue-manager/me restores the profile.

New manager accounts use manager: followed by the normalized phone as the MongoDB
key. They are separate from customer accounts and share the browser session cookie.
Verified signup creates a manager profile without assigning any venues or admin
privileges. In test mode, manager signup uses demo_users and a visible test OTP.

## Admin portal

Run `npm --prefix admin ci` and `npm --prefix admin run build` from the repository root.
Start the shared server and visit http://127.0.0.1:3000/admin/.
For frontend development, `npm --prefix admin run dev` watches the source and rebuilds
the bundle served by Express. Reload the page after editing.

Only numbers listed in ADMIN_PHONES can use admin signup or login. Existing
customer accounts with authorized numbers can log in directly. Test OTP mode
disables admin access. The portal uses POST /api/admin/auth/otp, /verify and
/logout under the same prefix, and GET /api/admin/me to restore the session.

GET /api/admin/dashboard returns venue applications, bookings for the last 180 days
and the signed-in admin's preferred report period. POST /api/admin/preferences
accepts days of 7, 30 or 90. POST /api/admin/venues/:id/review accepts status
Approved or Rejected and the displayed workspace version. This updates the
manager's venue and notifications together. Refresh after a 409 conflict.

Refunds and commissions are read-only. Only recorded amounts count toward reports.

### Manager workspace

Open http://127.0.0.1:3000/venue-manager/login after building the frontend.
The server serves client-side routes under /venue-manager/. The Vite dev server
also proxies /api to port 3000.

- GET /api/venue-manager/workspace returns the signed-in manager's dashboard data and version.
- POST /api/venue-manager/workspace accepts a version, page and item. Include the
  item id when editing a record. Reload after a 409 conflict. The server chooses
  the owner from the session. Each workspace is embedded in its manager account
  and limited to 12 MB. New venue, facility and profile photos are stored separately
  in MongoDB and can be PNG, JPEG or WebP up to 15 MB (15,000,000 bytes) each.
- POST /api/venue-manager/settings/password accepts currentPassword and newPassword.

Venue, branch and facility names are unique within each manager workspace and
cannot be renamed after creation. New and edited venues await approval.
Manual bookings last 60 minutes, use a manager-entered amount and start with
payment pending. Pricing rules are stored separately. Check-in uses a booking
reference on the booking date in India. Refresh the manager dashboard to see new customer bookings.

### Customer portal

Build with npm --prefix customer run build. Open http://127.0.0.1:3000/.
The dashboard uses GET /api/customer/dashboard. Approved venues appear even before branches or facilities are configured.
Booking requires an active branch, an active facility and a matching price. Saving a heart uses POST
/api/customer/facilities/:id/saved with a boolean saved field.

GET /api/customer/facilities/:id/slots?date=YYYY-MM-DD lists priced one-hour
slots for the next seven days starting tomorrow in India. A price must cover
the whole hour. Promotion takes priority over Weekend, Peak and Base, in that
order. Weekend only applies on Saturday and Sunday. Holiday overrides are
excluded until there is a holiday pricing calendar. Closed dates stay blocked.

POST /api/customer/facilities/:id/bookings accepts date, time and the displayed
price. The server checks availability, rate and workspace version. A successful
booking is confirmed with payment pending. No payment or refund is processed.
