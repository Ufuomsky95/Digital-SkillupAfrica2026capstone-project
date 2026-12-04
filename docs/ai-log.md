# AI Log

This document records significant AI assistance used during the development of the Event Ticketing and Booking capstone project.

## Build 2

### Prompt 1: Event search and sorting implementation
- **What I asked:** Help implement event searching, filtering and sorting features.
- **What came back:** JavaScript functions for searching events, filtering by different criteria and sorting event results.
- **What was wrong:** The implementation needed testing to confirm that filtering, sorting and date handling worked correctly.

### Prompt 2: Performance and testing
- **What I asked:** Help test the event search functionality and compare the performance of different data lookup methods.
- **What came back:** Automated tests and a benchmark comparing Array.find() with Map.get().
- **What was wrong:** The implementation required verification against the expected results and performance requirements.

## Build 3

### Prompt 1: Application architecture
- **What I asked:** Help develop the application architecture, booking state machine and HTTP server.
- **What came back:** Architecture documentation, booking state transitions, HTTP routing and a server skeleton.
- **What was wrong:** The server and routes needed integration testing to confirm that health checks, static files and API error responses worked correctly.

### Prompt 2: HTTP testing
- **What I asked:** Help implement and test the HTTP router and application.
- **What came back:** Automated tests for route matching, URL parameters, health checks and unknown routes.
- **What was wrong:** The implementation needed additional verification for invalid request bodies and error handling.

## Build 4

### Prompt 1: REST API implementation
- **What I asked:** Help implement the in-memory REST API for event creation, ticket tiers, publishing, event search, booking, mock payments and cancellation.
- **What came back:** Memory repository, event service, booking service, API routes and mock payment gateway.
- **What was wrong:** The API needed end-to-end testing to verify that the services, repository and routes worked together.

### Prompt 2: HTTP error handling
- **What I asked:** Help investigate and correct an HTTP test failure involving invalid JSON requests.
- **What came back:** An updated JSON request parser and HTTP error-handling logic.
- **What was wrong:** The status-code declaration was initially placed outside the catch block, causing a ReferenceError. The error response was also missing from the catch block. These issues were corrected.

### Prompt 3: Final application verification
- **What I asked:** Review the application and resolve the remaining HTTP test failures.
- **What came back:** A corrected app.js implementation.
- **What was wrong:** The corrected implementation passed all 48 automated tests.