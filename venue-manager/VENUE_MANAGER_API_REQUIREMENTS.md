# Gameora Venue Manager API requirements

**Proposed contracts for developer review.** The frontend uses in-memory mock records for operations. The authentication routes below already exist. All paths are relative to /api/venue-manager.

## Authentication and authorization

Use the existing HTTP-only session cookie. Require HTTPS in production, same-origin requests and CSRF protection on writes. Check manager membership and permission for every requested venue, branch, facility and record. Derive the manager identity from the session. Never accept roles, approval decisions or payment settlement from the client.

- POST /auth/otp accepts mode, phone, password, signup name and optional login remember. Return id and expires in epoch milliseconds. Use demoCode only in test environments.
- POST /auth/verify accepts id and code. Return verified and set the session cookie. Reject expired, consumed and invalid codes. Enforce rate limits.
- GET /me returns name, phone and isVenueManager.
- POST /auth/logout accepts an empty JSON object and returns 204 after revocation.

## Common conventions

Use JSON and opaque IDs. Return collections as {"items":[],"total":0,"page":1,"pageSize":20} and single records as {"item":{...}}. Create with POST and return 201. Update with PATCH /resource/{id} and return 200. Include id, updatedAt and version on mutable records. Reject stale updates with 409.

Support venueId, branchId, facilityId, from, to, q, status, sort, direction, page and pageSize where applicable. Limit pages to 100 rows. Validate sort keys and scoped IDs. Use inclusive local dates YYYY-MM-DD, HH:mm local times, ISO timestamps with timezone offsets and an explicit venue timezone. Use INR amounts with at most two decimal places. Reject negative amounts and invalid intervals.

| Screen | Method and path | Body or response fields |
|---|---|---|
| Dashboard | GET /dashboard | totals for venues, branches, active facilities, bookings today, upcoming, available slots, daily and monthly revenue, cancellations and check-ins. Include revenue series, trends, sports counts, slot totals, recent and upcoming bookings, approvals, notifications and maintenance alerts. |
| My Venues | GET, POST /venues, GET and PATCH /venues/{id} | name, description, address, contact, imageId, timezone. Return approvalStatus Pending, Approved or Rejected. |
| Branches | GET, POST /branches, PATCH /branches/{id} | venueId, name, address, contact, status Active or Inactive |
| Sports & Facilities | GET /sports, GET, POST /facilities, PATCH /facilities/{id} | venueId, branchId, sportId, name, type Indoor or Outdoor, capacity, amenities, imageId, status Active or Unavailable |
| Slots | GET /slots, PUT /slots/configuration, PATCH /slots/{id} | facilityId, date, durationMinutes, start, end. Allow manual changes between Available and Blocked. Return Reserved and Booked from reservations. |
| Operating hours | GET, PUT /operating-hours | branchId, weekly schedules with day, open, close, closed and holiday overrides with date and hours |
| Pricing | GET, POST /pricing, PATCH /pricing/{id} | facilityId, rule Base, Peak, Weekend, Holiday or Promotion, amount, start, end, validFrom, validTo |
| Maintenance | GET, POST /maintenance, PATCH /maintenance/{id} | facilityId, start, end, reason, status Scheduled, In progress or Completed. Return blockedSlotIds. |
| Bookings | GET, POST /bookings, GET /bookings/{id} | customer, facilityId, slotId. Return booking ID, venue, branch, sport, facility, date, time, amount, status and payment. Filter by payment. |
| Calendar | GET /bookings | from, to, view daily, weekly or monthly and scope filters. Return booking summaries. |
| QR Check-in | POST /check-in/verify, POST /check-in, GET /check-in | Verify qrToken or reference. Return customer, booking details, eligibility and short-lived verificationId. Submit verificationId once. History includes checkedInAt and managerId. |
| Refunds | GET /refunds | bookingId, cancellation reason, refund amount, status Pending, Processing, Refunded or Failed, transaction reference |
| Payments | GET /payments, GET /payments/summary | transaction ID, booking ID, method, amount, status, date. Return totals by status. |
| Reports | GET /reports, GET /reports/export | from, to, interval daily, weekly or monthly. Return revenue, bookings, branch totals, sport counts, facility utilization and cancellations. Export filtered UTF-8 CSV. |
| Reviews | GET /reviews | venueId, customer, review, rating, date, averageRating |
| Notifications | GET /notifications, PATCH /notifications/{id} | type booking, payment, cancellation or maintenance, message, createdAt, read |
| Profile | GET, PATCH /profile | name, email, phone, imageId. Require verification for contact changes. |
| Settings | GET, PATCH /settings, POST /settings/password | notification preferences by category, language. Password change requires currentPassword and newPassword. |

## Validation and examples

Require nonblank names, valid emails and phone numbers, capacity above zero, ratings from 1 to 5 and passwords of 8–128 characters. Validate that facilities belong to the selected branch. Prevent duplicate or overlapping reservations atomically. Check opening hours, closures, maintenance, pricing and availability on the server. Resolve conflicting pricing rules using a documented priority. Reject repeated check-ins and invalid booking windows.

Booking status values are Reserved, Confirmed, Checked in, Cancelled and Completed. Payment values are Pending, Paid, Failed and Refunded. Compute financial totals from verified transactions. Restrict gateway updates to trusted providers.

POST /branches

```json
{"venueId":"v1","name":"Indiranagar","address":"100 Feet Road","contact":"9876543210","status":"Active"}
```

201 Created

```json
{"item":{"id":"b1","venueId":"v1","name":"Indiranagar","address":"100 Feet Road","contact":"9876543210","status":"Active","version":1,"updatedAt":"2026-12-30T10:00:00Z"}}
```

GET /bookings?branchId=b1&status=Confirmed&page=1&pageSize=20

```json
{"items":[{"id":"GB1025","customer":"Priya Sharma","venue":"Greenfield Arena","branch":"Indiranagar","sport":"Badminton","facility":"Court 1","date":"2026-12-30","time":"10:00","amount":500,"status":"Confirmed","payment":"Paid"}],"total":1,"page":1,"pageSize":20}
```

Return 400 for invalid input, 401 for an expired session, 403 for forbidden access, 404 for missing records, 409 for conflicts, 413 for oversized uploads, 429 for rate limits and 503 for temporary unavailability. Include a safe error message, stable code, optional field errors and request ID.

```json
{"error":"This slot is already booked.","code":"SLOT_CONFLICT","fields":{"slotId":"Unavailable"},"requestId":"req-42"}
```

## Image uploads

POST /uploads as multipart/form-data with file and purpose (venue, facility or profile). Accept JPEG, PNG and WebP up to 15 MB. Verify file signatures, decode and re-encode images, strip metadata and enforce ownership. Return imageId, url, width and height. Reference the image ID in subsequent JSON writes. Local preview data URLs are temporary.

## Frontend integration

Replace the mock loader and write functions in src/data.js with scoped requests. Map display names to stable IDs. Keep loading, error and empty states for each screen. Refresh dependent records after writes. The current frontend reload clears mock changes. Production verification, account changes and financial processing require server responses.
