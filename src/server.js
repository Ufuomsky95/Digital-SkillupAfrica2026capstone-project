import { config } from './config.js';
import { createApp } from './http/app.js';
import { openDatabase } from './db/connection.js';
import { SQLiteRepository } from './repositories/sqlite.js';
import { createEventService } from './services/eventService.js';
import { createBookingService } from './services/bookingService.js';
import { createAuthService } from './services/authService.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { registerAuthRoutes } from './routes/auth.js';

// Open the persistent SQLite database
const db = openDatabase();

// Create the repository using SQLite
const repository = new SQLiteRepository(db);

// Initialize application services
const eventService = createEventService(repository);
const bookingService = createBookingService(repository);
const authService = createAuthService(repository, {
  tokenSecret: config.tokenSecret,
});

// Initialize API routes
const router = createApiRouter(
  eventService,
  bookingService,
  config.tokenSecret
);
registerAuthRoutes(router, authService, config.tokenSecret);

// Initialize HTTP application
const app = createApp({ router });

// Start the server
const server = app.listen(config.port, () => {
  console.log(`Event Ticketing server running at http://localhost:${config.port}`);
});

// Close the database gracefully when the server stops
function shutdown() {
  console.log('\nShutting down server...');

  server.close(() => {
    db.close();
    console.log('Database connection closed.');
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
