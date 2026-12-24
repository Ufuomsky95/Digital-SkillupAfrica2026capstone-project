# Build 7 – REST API Examples

## 1. Introduction

This document explains how to use the Event Ticketing API after the implementation of Build 7.

The API supports:

- User registration and login.
- Signed-token authentication.
- Role-based access control for attendees and organizers.
- Event creation and management.
- Ticket tier creation.
- Publishing and unpublishing events.
- Searching and filtering published events.
- Ticket bookings.
- Mock payments.
- Booking cancellations.
- Organizer event management.

The application uses SQLite for persistent data storage.

Payment processing is simulated. The application does not process real card payments.

## 2. Starting the server

The application requires a `TOKEN_SECRET` environment variable to sign and verify authentication tokens.

Configure the secret in PowerShell before starting the server:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:TOKEN_SECRET = [System.BitConverter]::ToString($bytes).Replace("-", "")
$rng.Dispose()

npm start
```

The generated secret is available in the current PowerShell session. Do not share it or commit it to the repository.

The server runs at:

```text
http://localhost:3000
```

For the examples below, the base URL is:

```text
http://localhost:3000
```

## 3. User registration

**Endpoint:** `POST /api/auth/signup`

**Purpose:** Creates a new attendee or organizer account.

**Request headers:**

```text
Content-Type: application/json
```

**Request body – Attendee registration:**

```json
{
  "email": "attendee@example.com",
  "password": "password123"
}
```

The role defaults to `attendee` when it is not supplied.

**Request body – Organizer registration:**

```json
{
  "email": "organizer@example.com",
  "password": "password123",
  "role": "organizer"
}
```

**Validation rules:**

- A valid email address is required.
- Passwords must contain at least 8 characters.
- The permitted public registration roles are `attendee` and `organizer`.
- An email address can only be registered once.
- Email addresses are normalized to lowercase.

**Successful response:** HTTP `201 Created`.

The response contains:

- `user`: The newly created user's public information.
- `token`: A signed authentication token.

Example response structure:

```json
{
  "user": {
    "id": "GENERATED_USER_ID",
    "email": "attendee@example.com",
    "role": "attendee"
  },
  "token": "SIGNED_AUTHENTICATION_TOKEN"
}
```

Passwords and password hashes are not included in the public user response.

Staff accounts cannot be created through public signup.

## 4. User login

**Endpoint:** `POST /api/auth/login`

**Purpose:** Authenticates an existing user.

**Request headers:**

```text
Content-Type: application/json
```

**Request body:**

```json
{
  "email": "attendee@example.com",
  "password": "password123"
}
```

**Successful response:** Returns the authenticated user's public information and a signed token.

Example response structure:

```json
{
  "user": {
    "id": "GENERATED_USER_ID",
    "email": "attendee@example.com",
    "role": "attendee"
  },
  "token": "SIGNED_AUTHENTICATION_TOKEN"
}
```

The token must be included in subsequent protected API requests.

If the email or password is incorrect, the API returns an `INVALID_CREDENTIALS` error.

## 5. Authentication and authorization

Build 7 uses signed bearer tokens to authenticate protected API requests.

Include the token in the request's `Authorization` header:

```text
Authorization: Bearer YOUR_AUTHENTICATION_TOKEN
```

For requests containing JSON data, also include:

```text
Content-Type: application/json
```

Replace `YOUR_AUTHENTICATION_TOKEN` with the token returned by signup or login.

### User roles

The application supports three roles:

- `attendee`: Can create and manage their own bookings.
- `organizer`: Can create and manage their own events.
- `staff`: An administrative role provisioned outside public signup.

Protected endpoints verify the user's token and role.

Organizers cannot manage events belonging to other organizers. Attendees cannot access or manage another attendee's bookings.

## 6. Retrieve the current user

**Endpoint:** `GET /api/auth/me`

**Purpose:** Retrieves the authenticated user's public account information.

**Request header:**

```text
Authorization: Bearer YOUR_AUTHENTICATION_TOKEN
```

**Successful response:**

```json
{
  "user": {
    "id": "GENERATED_USER_ID",
    "email": "attendee@example.com",
    "role": "attendee"
  }
}
```

A valid bearer token is required.

## 7. Create an event

**Endpoint:** `POST /api/events`

**Purpose:** Creates a new event. The event starts with a draft status.

**Access:** Organizer only.

**Request headers:**

```text
Content-Type: application/json
Authorization: Bearer ORGANIZER_TOKEN
```

**Request body:**

```json
{
  "title": "Lagos Tech Conference",
  "city": "Lagos",
  "venue": "Eko Hotel",
  "startsAt": "2027-02-15T10:00:00Z"
}
```

**Successful response:** HTTP `201 Created`, containing the created event.

The event is associated with the authenticated organizer.

## 8. Add a ticket tier

**Endpoint:** `POST /api/events/:id/tiers`

Replace `:id` with the event ID returned when the event was created.

**Access:** The organizer who owns the event.

**Request headers:**

```text
Content-Type: application/json
Authorization: Bearer ORGANIZER_TOKEN
```

**Request body:**

```json
{
  "name": "Regular",
  "priceCents": 250000,
  "capacity": 100
}
```

**Field descriptions:**

- `name`: Ticket category.
- `priceCents`: Ticket price represented as a whole number in the smallest currency unit.
- `capacity`: Total number of tickets available.

The application stores monetary values as whole numbers rather than decimal amounts.

## 9. Publish an event

**Endpoint:** `POST /api/events/:id/publish`

**Access:** The organizer who owns the event.

**Request header:**

```text
Authorization: Bearer ORGANIZER_TOKEN
```

An organizer can publish an event only if they own it and have added at least one ticket tier.

After publishing, the event becomes available in public event searches.

## 10. View organizer events

**Endpoint:** `GET /api/organizer/events`

**Access:** Organizer only.

**Request header:**

```text
Authorization: Bearer ORGANIZER_TOKEN
```

**Purpose:** Retrieves events belonging to the authenticated organizer.

The response contains an `events` array. Each entry includes event information, ticket tiers and a summary.

Organizers cannot retrieve another organizer's private dashboard data through this endpoint.

## 11. Unpublish an event

**Endpoint:** `POST /api/events/:id/unpublish`

**Access:** The organizer who owns the event.

**Request header:**

```text
Authorization: Bearer ORGANIZER_TOKEN
```

This endpoint changes the event's status back to draft.

Unpublished events are no longer available through the public event details endpoint.

## 12. Search and filter events

**Endpoint:** `GET /api/events`

**Access:** Public.

Examples:

Search by city:

```text
GET /api/events?city=Lagos
```

Search by title or venue:

```text
GET /api/events?q=Tech
```

Sort by price:

```text
GET /api/events?sort=price
```

Show events with available tickets:

```text
GET /api/events?onlyAvailable=true
```

Filter by maximum ticket price:

```text
GET /api/events?maxPriceCents=300000
```

Filter by date range:

```text
GET /api/events?from=2027-02-01&to=2027-02-28
```

Available sorting options:

- `date`: Earliest event first (default).
- `price`: Cheapest ticket first.
- `availability`: Events with the most available tickets first.

The endpoint returns published events.

## 13. Retrieve event details

**Endpoint:** `GET /api/events/:id`

**Access:** Public.

Replace `:id` with the event ID.

**Purpose:** Retrieves the details of a published event and its ticket tiers.

Unpublished events are not available through this endpoint.

## 14. Create a booking

**Endpoint:** `POST /api/bookings`

**Access:** Attendee only.

**Request headers:**

```text
Content-Type: application/json
Authorization: Bearer ATTENDEE_TOKEN
```

**Request body:**

```json
{
  "tierId": "REPLACE_WITH_TIER_ID",
  "quantity": 2
}
```

Replace the tier ID with the actual ID returned when the ticket tier was created.

A successful booking creates a pending booking with a unique reference.

The maximum number of tickets allowed in one booking is 10.

**Successful response:** HTTP `201 Created`, containing the booking information.

## 15. View attendee bookings

**Endpoint:** `GET /api/bookings`

**Access:** Attendee only.

**Request header:**

```text
Authorization: Bearer ATTENDEE_TOKEN
```

**Purpose:** Retrieves bookings belonging to the authenticated attendee.

An attendee cannot retrieve another attendee's bookings through this endpoint.

## 16. Make a mock payment

**Endpoint:** `POST /api/bookings/:reference/pay`

Replace `:reference` with the booking reference returned from the booking request.

**Access:** The attendee who owns the booking.

**Request headers:**

```text
Content-Type: application/json
Authorization: Bearer ATTENDEE_TOKEN
```

**Successful payment request:**

```json
{
  "decline": false
}
```

A successful payment changes the booking status from `pending` to `paid`.

**Simulate a declined payment:**

```json
{
  "decline": true
}
```

A declined payment returns a `PAYMENT_DECLINED` error and leaves the booking pending.

The mock payment gateway does not process real card payments.

## 17. Cancel a booking

**Endpoint:** `POST /api/bookings/:reference/cancel`

Replace `:reference` with the booking reference.

**Access:** The attendee who owns the booking.

**Request header:**

```text
Authorization: Bearer ATTENDEE_TOKEN
```

A successful cancellation changes the booking status to `cancelled` and releases the reserved ticket capacity.

Only pending bookings can be cancelled.

## 18. Health check

**Endpoint:** `GET /health`

**Access:** Public.

This endpoint checks whether the application server is running.

Expected response:

```json
{
  "status": "ok"
}
```

## 19. Common API errors

API errors are returned in a JSON object containing an error code and message.

| HTTP status | Error code | Meaning |
|---|---|---|
| 400 | BAD_JSON | Request body contains invalid JSON |
| 400 | BAD_REQUEST | Request body could not be read |
| 400 | VALIDATION | Request data failed validation |
| 400 | INVALID_STATE | Requested operation is not permitted in the current state |
| 401 | UNAUTHENTICATED | Authentication is missing or invalid |
| 401 | INVALID_CREDENTIALS | Email or password is incorrect |
| 402 | PAYMENT_DECLINED | Mock payment was declined |
| 403 | FORBIDDEN | User is not permitted to perform the action |
| 404 | NOT_FOUND | Requested resource or API route does not exist |
| 409 | SOLD_OUT | Insufficient tickets are available |
| 409 | EMAIL_TAKEN | An account with the email already exists |
| 413 | PAYLOAD_TOO_LARGE | Request body exceeds the allowed size |
| 500 | INTERNAL_ERROR | Unexpected server error |

## 20. Important Build 7 notes

- Application data is stored in SQLite.
- User passwords are securely hashed rather than stored as plain text.
- Authentication uses signed bearer tokens.
- Protected API endpoints enforce authentication and role-based authorization.
- Public signup supports attendee and organizer roles. Staff accounts are provisioned outside public signup.
- Organizers can only manage their own events.
- Attendees can only manage their own bookings.
- Payment processing is simulated and does not involve real card transactions.
- Booking expiry, refund processing and advanced waitlist handling are part of subsequent project development.