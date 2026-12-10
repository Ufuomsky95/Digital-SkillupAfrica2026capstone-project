import { listEvents } from '../api.js';
import { el, formatMoney, formatDate } from '../ui.js';

const searchInput = document.querySelector('#search-input');
const cityFilter = document.querySelector('#city-filter');
const maxPriceInput = document.querySelector('#max-price');
const sortSelect = document.querySelector('#sort-by');
const eventsGrid = document.querySelector('#events-grid');
const resultsCount = document.querySelector('#results-count');
const emptyState = document.querySelector('#empty-state');
const errorMessage = document.querySelector('#error-message');
const clearFiltersButton = document.querySelector('#clear-filters');

let allEvents = [];

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = '';
  errorMessage.hidden = true;
}

function populateCityFilter(events) {
  const cities = [...new Set(events.map(event => event.city))]
    .sort((a, b) => a.localeCompare(b));

  cityFilter.replaceChildren(
    el('option', { value: '', text: 'All cities' }),
    ...cities.map(city => el('option', {
      value: city,
      text: city
    }))
  );
}

function createEventCard(event) {
  const isSoldOut = event.seatsLeft <= 0;

  const availability = el('p', {
    className: isSoldOut ? 'event-sold-out' : 'event-availability',
    text: isSoldOut ? 'Sold out' : `${event.seatsLeft} seats available`
  });

  const detailsLink = el('a', {
    href: `event.html?id=${encodeURIComponent(event.id)}`,
    className: 'button button-primary',
    text: 'View event'
  });

  return el('article', { className: 'event-card' }, [
    el('div', { className: 'event-card-content' }, [
      el('p', { className: 'event-city', text: event.city }),
      el('h2', { className: 'event-title', text: event.title }),
      el('p', { className: 'event-venue', text: event.venue }),
      el('p', { className: 'event-date', text: formatDate(event.startsAt) }),
      el('p', {
        className: 'event-price',
        text: `From ${formatMoney(event.minPriceCents)}`
      }),
      availability,
      detailsLink
    ])
  ]);
}

async function loadEvents() {
  clearError();

  try {
    const result = await listEvents();
    allEvents = result.events;
    populateCityFilter(allEvents);
    await applyFilters();
  } catch (error) {
    showError(error.message || 'Unable to load events. Please try again.');
  }
}

async function applyFilters() {
  clearError();

  const criteria = {
    q: searchInput.value.trim(),
    city: cityFilter.value
  };

  const maxPrice = maxPriceInput.value.trim();

  if (maxPrice !== '') {
    const nairaAmount = Number(maxPrice);

    if (!Number.isFinite(nairaAmount) || nairaAmount < 0) {
      showError('Enter a valid maximum ticket price.');
      return;
    }

    criteria.maxPriceCents = Math.round(nairaAmount * 100);
  }

  try {
    const result = await listEvents(criteria, sortSelect.value);
    const events = result.events;

    eventsGrid.replaceChildren(...events.map(createEventCard));

    resultsCount.textContent = `${events.length} event${events.length === 1 ? '' : 's'} found`;
    emptyState.hidden = events.length !== 0;
  } catch (error) {
    showError(error.message || 'Unable to filter events. Please try again.');
  }
}

function clearFilters() {
  searchInput.value = '';
  cityFilter.value = '';
  maxPriceInput.value = '';
  sortSelect.value = 'date';
  applyFilters();
}

searchInput.addEventListener('input', applyFilters);
cityFilter.addEventListener('change', applyFilters);
maxPriceInput.addEventListener('input', applyFilters);
sortSelect.addEventListener('change', applyFilters);
clearFiltersButton.addEventListener('click', clearFilters);

loadEvents();
