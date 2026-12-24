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
## Build 5

### Prompt 1: SQLite database implementation
- **What I asked:** Help replace the in-memory repository with SQLite persistence using Node.js `node:sqlite`.
- **What came back:** Database schema, database connection, SQLite repository, seed script and updates to the server to use persistent storage.
- **What was wrong:** The initial implementation needed verification for database structure, foreign keys, seed consistency and data persistence after restarting the server.

### Prompt 2: Overselling demonstration
- **What I asked:** Help reproduce the overselling problem by allowing 50 attendees to attempt to book the final available ticket simultaneously.
- **What came back:** An overselling demonstration script and an automated test for concurrent booking attempts.
- **What was wrong:** The initial booking logic used a check-then-save approach. Multiple requests could pass the availability check before the database update, resulting in 50 successful booking responses despite only one available ticket.

### Prompt 3: Atomic booking reservation
- **What I asked:** Help fix overselling at the database level rather than relying on JavaScript checks.
- **What came back:** An atomic SQL update that increases the number of tickets sold only when sufficient capacity remains, together with a database transaction that saves the booking.
- **What was wrong:** The implementation needed automated testing to confirm that only one attendee could reserve the final ticket and that unsuccessful attempts returned SOLD_OUT.

### Prompt 4: Final Build 5 verification
- **What I asked:** Help verify the SQLite implementation, concurrent booking protection and database persistence.
- **What came back:** Database verification, seed verification, an overselling demonstration and an automated concurrency test.
- **What was wrong:** The implementation required final checks after restarting the server and confirmation that the SQLite database was excluded from Git.
- **Verification result:** All 49 automated tests passed. The 50-attendee demonstration produced exactly 1 successful booking and 49 SOLD_OUT responses. The database records remained available after restarting the server.

## Build 6

### Prompt 1: Frontend implementation using mock data
- **What I asked:** Help implement the Build 6 frontend using plain HTML, CSS and browser JavaScript modules, with mock data instead of connecting directly to the backend API.
- **What came back:** A homepage for browsing, searching, filtering and sorting events; an event details page; reusable UI helper functions; mock event data; and a mock API for event listing, booking, payment and cancellation.
- **What was wrong:** The frontend needed browser testing to verify that the pages loaded correctly and that the booking and payment interactions worked as expected.

### Prompt 2: Ticket booking and checkout
- **What I asked:** Help implement ticket selection, quantity validation, sold-out ticket handling, checkout countdown and mock card payments.
- **What came back:** JavaScript logic for selecting tickets, calculating booking totals, creating bookings, displaying the countdown, processing mock payments and allowing payment retries after a declined payment.
- **What was wrong:** The implementation required browser testing to verify the complete booking journey, including expired bookings, sold-out tiers and declined payments.

### Prompt 3: Frontend visual styling
- **What I asked:** Improve the appearance of the frontend with background photographs and gradient overlays.
- **What came back:** Additional CSS styling for the hero section, event cards, navigation, ticket selection and checkout panels.
- **What was wrong:** The initial visual review required further refinement, particularly around consistency and responsive presentation. The existing HTML and JavaScript functionality needed to remain unchanged.

### Prompt 4: Build 6 verification
- **What I asked:** Help verify the Build 6 frontend, inspect the AI log and run the existing automated test suite before proceeding to Build 7.
- **What came back:** A verification checklist and review of the existing project test results.
- **What was wrong:** The existing automated tests did not independently verify the browser frontend, so manual browser testing of search, filtering, ticket booking, countdown and payment remained necessary.
- **Verification result:** All 49 existing automated tests passed. Browser-based functional testing was also completed successfully.

## Build 7

### Prompt 1: Authentication and authorization implementation
- **What I asked:** Help implement user registration, login, password hashing, signed authentication tokens and role-based access control for attendees and organizers.
- **What came back:** Authentication services, password and token utilities, authentication routes, authorization guards and updates to the API to protect private operations.
- **What was wrong:** The implementation required testing to confirm that passwords were handled securely, invalid credentials were rejected, tokens were validated correctly and users could only perform actions permitted by their roles.

### Prompt 2: Frontend authentication integration
- **What I asked:** Help connect the Build 6 frontend to the authenticated backend API and implement login, registration, session management, My Tickets and Organizer Dashboard pages.
- **What came back:** Frontend API integration, browser session handling, login and registration functionality, attendee booking management and organizer event management.
- **What was wrong:** The frontend needed browser testing to confirm that authentication, role-based redirects, protected pages and API requests worked correctly.

### Prompt 3: Organizer and attendee workflows
- **What I asked:** Help implement and verify the complete browser journey for organizers to create and publish events and for attendees to discover events, book tickets and make mock payments.
- **What came back:** Organizer event creation, ticket tier management, event publishing and unpublishing, attendee booking and payment interactions, and booking management.
- **What was wrong:** The implementation required end-to-end testing to verify that organizers could only manage their own events and attendees could only access and manage their own bookings.

### Prompt 4: Frontend navigation and styling
- **What I asked:** Help implement consistent navigation across the frontend pages, showing links according to the user's authentication status and role.
- **What came back:** A reusable navigation module, navigation links for visitors, attendees and organizers, logout functionality and responsive navigation styling.
- **What was wrong:** The navigation needed browser testing to confirm that the correct links appeared for logged-out visitors, attendees and organizers.

### Prompt 5: API documentation and final verification
- **What I asked:** Help update the API examples to reflect Build 7 authentication, protected endpoints, role requirements, request formats and API error responses, and verify the implementation.
- **What came back:** Updated Build 7 REST API documentation, verification guidance and review of the automated tests and browser workflows.
- **What was wrong:** The previous API documentation described the earlier in-memory implementation and temporary user identification approach, so it needed to be replaced with documentation reflecting the authenticated SQLite-backed application.
- **Verification result:** All 88 automated tests passed. Browser testing confirmed successful organizer registration, event creation, ticket tier creation and publishing. Attendee registration, event discovery, booking and mock payment were also completed successfully. Navigation and role-specific links were tested for logged-out visitors, attendees and organizers.