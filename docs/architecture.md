
# System Architecture

## 1. Application Layers

```mermaid
flowchart TD
    A[HTTP Routes] --> B[Services]
    B --> C[Domain Rules]
    B --> D[Repositories]
    D --> E[(Database)]
```

- Routes: receive HTTP requests, validate basic request structure and return responses. They must not contain business rules.
- Services: coordinate application operations and enforce business rules.
- Domain Rules: contain reusable rules such as booking state transitions, inventory and event search.
- Repositories: save and retrieve application data. They must not decide business policies.

Lower layers must not call higher layers.

## 2. Main Data Model

```mermaid
erDiagram
    USERS ||--o{ EVENTS : organizes
    USERS ||--o{ BOOKINGS : makes
    EVENTS ||--o{ TICKET_TIERS : contains
    TICKET_TIERS ||--o{ BOOKINGS : receives

    USERS {
        string id
        string email
        string role
    }

    EVENTS {
        string id
        string organizerId
        string title
        string city
        string venue
        string startsAt
        string status
    }

    TICKET_TIERS {
        string id
        string eventId
        string name
        integer priceCents
        integer capacity
        integer sold
    }

    BOOKINGS {
        string id
        string reference
        string userId
        string tierId
        integer quantity
        integer amountCents
        string status
    }
```

## 3. Booking Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid
    pending --> cancelled
    paid --> checked_in
    paid --> refunded
    paid --> cancelled
    cancelled --> [*]
    refunded --> [*]
    checked_in --> [*]
```

Cancelled, refunded and checked-in bookings are final states.

A booking cannot be paid after cancellation, refunded twice or checked in twice.
