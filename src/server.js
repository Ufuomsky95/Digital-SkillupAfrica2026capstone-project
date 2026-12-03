
import { config } from './config.js';
import { Router } from './http/router.js';
import { createApp } from './http/app.js';

const router = new Router();

const app = createApp({ router });

app.listen(config.port, () => {
  console.log(`Event Ticketing server running at http://localhost:${config.port}`);
});
