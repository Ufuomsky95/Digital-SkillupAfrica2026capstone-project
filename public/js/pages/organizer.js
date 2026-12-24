
import {
  createEvent,
  addTier,
  publishEvent,
  unpublishEvent,
  listOrganizerEvents
} from '../api.js';

import { getUser } from '../session.js';
import { formatMoney, formatDate } from '../ui.js';

// Page elements
const messageElement = document.querySelector('#organizer-message');
const createEventForm = document.querySelector('#create-event-form');
const tierSection = document.querySelector('#tier-section');
const tierForm = document.querySelector('#create-tier-form');
const tierEventName = document.querySelector('#tier-event-name');
const publishButton = document.querySelector('#publish-event-button');
const eventsContainer = document.querySelector('#organizer-events');
const loadingElement = document.querySelector('#organizer-loading');
const emptyElement = document.querySelector('#organizer-empty');

// Keep track of the event currently being created.
let currentEventId = null;
let currentEventTierCount = 0;

// Display a message to the organizer.
function showMessage(message) {
  messageElement.textContent = message;
  messageElement.hidden = false;
}

// Clear the displayed message.
function hideMessage() {
  messageElement.textContent = '';
  messageElement.hidden = true;
}

// Create HTML elements safely using textContent.
function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

// Create a card for an existing organizer event.
function createEventCard(item) {
  const { event, tiers, summary } = item;

  const card = createElement('article', 'dashboard-card');

  const title = createElement('h3', '', event.title);

  const status = createElement(
    'span',
    `booking-status status-${event.status === 'published' ? 'paid' : 'pending'}`,
    event.status.toUpperCase()
  );

  const city = createElement('p', 'booking-detail', `City: ${event.city}`);
  const venue = createElement('p', 'booking-detail', `Venue: ${event.venue}`);
  const date = createElement('p', 'booking-detail', `Date: ${formatDate(event.startsAt)}`);

  const tierCount = createElement(
    'p',
    'booking-detail',
    `Ticket tiers: ${summary.tierCount}`
  );

  const seats = createElement(
    'p',
    'booking-detail',
    `Seats remaining: ${summary.seatsLeft}`
  );

  const minimumPrice = createElement(
    'p',
    'booking-detail',
    summary.minPriceCents === null
      ? 'No ticket prices added'
      : `Starting price: ${formatMoney(summary.minPriceCents)}`
  );

  card.append(
    title,
    status,
    city,
    venue,
    date,
    tierCount,
    seats,
    minimumPrice
  );

  // Show the available ticket tiers.
  if (tiers.length > 0) {
    const tierHeading = createElement('h4', '', 'Ticket Tiers');

    card.append(tierHeading);

    for (const tier of tiers) {
      const tierDetails = createElement(
        'p',
        'booking-detail',
        `${tier.name}: ${formatMoney(tier.priceCents)} | ${tier.capacity} tickets`
      );

      card.append(tierDetails);
    }
  }


  // Allow organizers to continue managing draft events.
  if (event.status === 'draft') {
    const manageButton = createElement(
      'button',
      'btn btn-secondary',
      'Manage Draft'
    );

    manageButton.type = 'button';

    manageButton.addEventListener('click', () => {
      currentEventId = event.id;
      currentEventTierCount = tiers.length;

      tierEventName.textContent = `Add ticket tiers for: ${event.title}`;
      tierSection.hidden = false;
      publishButton.disabled = currentEventTierCount < 1;

      tierSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });

      showMessage(`You are now managing "${event.title}".`);
    });

    card.append(manageButton);
  }


  // Published events can be unpublished.
  if (event.status === 'published') {
    const button = createElement(
      'button',
      'btn btn-secondary',
      'Unpublish Event'
    );

    button.type = 'button';

    button.addEventListener('click', async () => {
      const confirmed = window.confirm(
        `Are you sure you want to unpublish "${event.title}"?`
      );

      if (!confirmed) return;

      button.disabled = true;
      hideMessage();

      try {
        await unpublishEvent(event.id);
        showMessage('Event unpublished successfully.');
        await loadOrganizerEvents();
      } catch (error) {
        showMessage(error.message);
        button.disabled = false;
      }
    });

    card.append(button);
  }

  return card;
}

// Load events belonging to the logged-in organizer.
async function loadOrganizerEvents() {
  loadingElement.hidden = false;
  loadingElement.textContent = 'Loading your events...';

  eventsContainer.replaceChildren();
  emptyElement.hidden = true;

  try {
    const result = await listOrganizerEvents();
    const events = result.events ?? [];

    loadingElement.hidden = true;

    if (events.length === 0) {
      emptyElement.hidden = false;
      return;
    }

    for (const item of events) {
      eventsContainer.append(createEventCard(item));
    }
  } catch (error) {
    loadingElement.hidden = true;
    showMessage(error.message);
  }
}

// Create a new event.
createEventForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage();

  const formData = new FormData(createEventForm);

  const eventData = {
    title: formData.get('title').trim(),
    city: formData.get('city').trim(),
    venue: formData.get('venue').trim(),
    startsAt: new Date(formData.get('startsAt')).toISOString()
  };

  const submitButton = createEventForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const result = await createEvent(eventData);

    currentEventId = result.event.id;
    currentEventTierCount = 0;

    tierEventName.textContent = `Add ticket tiers for: ${result.event.title}`;
    tierSection.hidden = false;
    publishButton.disabled = true;

    createEventForm.reset();

    showMessage('Event created successfully. Add at least one ticket tier before publishing.');

    await loadOrganizerEvents();
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

// Add a ticket tier to the newly created event.
tierForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage();

  if (!currentEventId) {
    showMessage('Create an event before adding ticket tiers.');
    return;
  }

  const formData = new FormData(tierForm);

  const priceNaira = Number(formData.get('price'));
  const capacity = Number(formData.get('capacity'));

  if (
    !Number.isSafeInteger(priceNaira) ||
    priceNaira < 0 ||
    !Number.isSafeInteger(capacity) ||
    capacity < 1
  ) {
    showMessage('Enter a valid whole-number ticket price and capacity.');
    return;
  }

  const tierData = {
    name: formData.get('name').trim(),
    priceCents: priceNaira * 100,
    capacity
  };

  if (!tierData.name) {
    showMessage('Enter a ticket name.');
    return;
  }

  const submitButton = tierForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await addTier(currentEventId, tierData);

    currentEventTierCount += 1;
    publishButton.disabled = currentEventTierCount < 1;

    tierForm.reset();

    showMessage('Ticket tier added successfully.');
    await loadOrganizerEvents();
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

// Publish the event after at least one ticket tier has been added.
publishButton.addEventListener('click', async () => {
  if (!currentEventId || currentEventTierCount < 1) {
    showMessage('Add at least one ticket tier before publishing.');
    return;
  }

  publishButton.disabled = true;
  hideMessage();

  try {
    await publishEvent(currentEventId);

    showMessage('Your event has been published successfully!');

    currentEventId = null;
    currentEventTierCount = 0;
    tierSection.hidden = true;

    tierForm.reset();

    await loadOrganizerEvents();
  } catch (error) {
    showMessage(error.message);
    publishButton.disabled = false;
  }
});

// Check that the logged-in user is an organizer.
async function initialisePage() {
  const user = getUser();

  if (!user) {
    window.location.href =
      `login.html?returnTo=${encodeURIComponent('organizer.html')}`;
    return;
  }

  if (user.role !== 'organizer') {
    showMessage('This dashboard is available to organizer accounts only.');
    loadingElement.hidden = true;
    createEventForm.hidden = true;
    return;
  }

  await loadOrganizerEvents();
}

initialisePage();
