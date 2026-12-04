import { config } from './config.js';
import { createApp } from './http/app.js';
import { MemoryRepository } from './repositories/memory.js';
import { createEventService } from './services/eventService.js';
import { createBookingService } from './services/bookingService.js';
import { createApiRouter } from './routes/apiRoutes.js';

const repository = new MemoryRepository();

const eventService = createEventService(repository);
const bookingService = createBookingService(repository);

const router = createApiRouter(eventService, bookingService);
const app = createApp({ router });

app.listen(config.port, () => {
  console.log(`Event Ticketing server running at http://localhost:${config.port}`);
});
