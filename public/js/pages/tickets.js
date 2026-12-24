import { listMyBookings, pay, cancelBooking } from '../api.js';
import { getUser } from '../session.js';
import { formatMoney, formatDate } from '../ui.js';

const listElement = document.querySelector('#tickets-list');
const loadingElement = document.querySelector('#tickets-loading');
const emptyElement = document.querySelector('#tickets-empty');
const messageElement = document.querySelector('#tickets-message');

function showMessage(message) {
  messageElement.textContent = message;
  messageElement.hidden = false;
}

function hideMessage() {
  messageElement.textContent = '';
  messageElement.hidden = true;
}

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

function createBookingCard(booking) {
  const card = createElement('article', 'dashboard-card');

  const title = createElement('h2', '', booking.eventTitle);
  const tier = createElement('p', 'booking-detail', `Ticket: ${booking.tierName}`);
  const venue = createElement('p', 'booking-detail', `Venue: ${booking.venue}, ${booking.city}`);
  const date = createElement('p', 'booking-detail', `Date: ${formatDate(booking.startsAt)}`);
  const quantity = createElement('p', 'booking-detail', `Quantity: ${booking.quantity}`);
  const amount = createElement('p', 'booking-detail', `Amount: ${formatMoney(booking.amountCents)}`);
  const reference = createElement('p', 'booking-reference', `Reference: ${booking.reference}`);

  const status = createElement(
    'span',
    `booking-status status-${booking.status}`,
    booking.status.toUpperCase()
  );

  card.append(title, status, tier, venue, date, quantity, amount, reference);

  if (booking.status === 'pending') {
    const actions = createElement('div', 'booking-actions');

    const payButton = createElement('button', 'btn btn-primary', 'Pay (Mock)');
    payButton.type = 'button';
    payButton.addEventListener('click', async () => {
      payButton.disabled = true;
      payButton.textContent = 'Processing...';
      hideMessage();

      try {
        await pay(booking.reference);
        await loadBookings();
      } catch (error) {
        showMessage(error.message);
        payButton.disabled = false;
        payButton.textContent = 'Pay (Mock)';
      }
    });

    const cancelButton = createElement('button', 'btn btn-secondary', 'Cancel Booking');
    cancelButton.type = 'button';
    cancelButton.addEventListener('click', async () => {
      const confirmed = window.confirm(
        'Are you sure you want to cancel this booking?'
      );

      if (!confirmed) return;

      cancelButton.disabled = true;
      hideMessage();

      try {
        await cancelBooking(booking.reference);
        await loadBookings();
      } catch (error) {
        showMessage(error.message);
        cancelButton.disabled = false;
      }
    });

    actions.append(payButton, cancelButton);
    card.append(actions);
  }

  return card;
}

async function loadBookings() {
  loadingElement.hidden = false;
  loadingElement.textContent = 'Loading your bookings...';
  listElement.replaceChildren();
  emptyElement.hidden = true;
  hideMessage();

  try {
    const result = await listMyBookings();
    const bookings = result.bookings ?? [];

    loadingElement.hidden = true;

    if (bookings.length === 0) {
      emptyElement.hidden = false;
      return;
    }

    for (const booking of bookings) {
      listElement.append(createBookingCard(booking));
    }
  } catch (error) {
    loadingElement.hidden = true;
    showMessage(error.message);
  }
}

async function initialisePage() {
  const user = getUser();

  if (!user) {
    const returnTo = `tickets.html${window.location.search}`;
    window.location.href = `login.html?returnTo=${encodeURIComponent(returnTo)}`;
    return;
  }

  if (user.role !== 'attendee') {
    showMessage('This page is available to attendee accounts only.');
    loadingElement.hidden = true;
    return;
  }

  await loadBookings();
}

initialisePage();
