# Build 4 – REST API Examples

## 1. Introduction

This document explains how to use the Event Ticketing API developed in Build 4.

The API allows users to:
- Create events.
- Add ticket tiers to events.
- Publish events.
- Search and filter published events.
- Book tickets.
- Make mock payments.
- Cancel pending bookings.

The application currently uses in-memory storage. Data will be lost when the server restarts.

## 2. Starting the server

Run the following command from the project directory:

```powershell
npm start
```

The server runs at:

```text
http://localhost:3000
```

For the examples below, the base URL is:

```text
http://localhost:3000
```

## 3. User identification

Build 4 uses a temporary user identification method.

Protected requests must include:

```text
x-user-id: organizer-1
```

For attendee operations, use the attendee's ID:

```text
x-user-id: attendee-1
```

This is a temporary mechanism. Proper authentication will be implemented in Build 7.

## 4. Create an event

**Endpoint:** `POST /api/events`

**Purpose:** Creates a new event. The event starts with a draft status.

**Request headers:**

```text
Content-Type: application/json
x-user-id: organizer-1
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

**Expected response:** An event object containing its generated ID and draft status.

## 5. Add a ticket tier

**Endpoint:** `POST /api/events/:id/tiers`

Replace `:id` with the event ID returned when the event was created.

**Request headers:**

```text
Content-Type: application/json
x-user-id: organizer-1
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
- `priceCents`: Ticket price in the smallest currency unit.
- `capacity`: Total number of tickets available.

The application stores prices as whole numbers, not decimal amounts.

## 6. Publish an event

**Endpoint:** `POST /api/events/:id/publish`

**Request header:**

```text
x-user-id: organizer-1
```

An organizer can publish an event only if they own it and have added at least one ticket tier.

After publishing, the event becomes available in public event searches.

## 7. Search and filter events

**Endpoint:** `GET /api/events`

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

Available sorting options:
- `date`: Earliest event first (default).
- `price`: Cheapest ticket first.
- `availability`: Events with the most available tickets first.

## 8. Create a booking

**Endpoint:** `POST /api/bookings`

**Request headers:**

```text
Content-Type: application/json
x-user-id: attendee-1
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

## 9. Make a mock payment

**Endpoint:** `POST /api/bookings/:reference/pay`

Replace `:reference` with the booking reference returned from the booking request.

**Request headers:**

```text
Content-Type: application/json
x-user-id: attendee-1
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

A declined payment returns a payment error and leaves the booking pending.

The mock payment gateway does not process real card payments.

## 10. Cancel a booking

**Endpoint:** `POST /api/bookings/:reference/cancel`

**Request header:**

```text
x-user-id: attendee-1
```

The booking reference must belong to the user making the request.

A successful cancellation changes the booking status to `cancelled` and releases the reserved ticket capacity.

## 11. Health check

**Endpoint:** `GET /health`

This endpoint checks whether the application server is running.

Expected response:

```json
{
  "status": "ok"
}
```

## 12. Common API errors

| HTTP status | Error code | Meaning |
|---|---|---|
| 400 | BAD_JSON | Request body contains invalid JSON |
| 400 | VALIDATION | Request data failed validation |
| 401 | UNAUTHENTICATED | Required user ID is missing |
| 403 | FORBIDDEN | User is not permitted to perform the action |
| 404 | NOT_FOUND | Requested resource does not exist |
| 409 | SOLD_OUT | Insufficient tickets are available |
| 413 | PAYLOAD_TOO_LARGE | Request body exceeds the allowed size |
| 402 | PAYMENT_DECLINED | Mock payment was declined |
| 500 | INTERNAL_ERROR | Unexpected server error |

## 13. Important Build 4 limitations

- Data is stored in memory and does not survive a server restart.
- User identification uses the temporary `x-user-id` header.
- Payment processing is simulated.
- Database transactions and concurrency protection will be implemented in Build 5.
- Proper user authentication and role-based access control will be implemented in Build 7.
- Refund processing and advanced waitlist handling will be implemented in Build 8.