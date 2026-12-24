import {
  getEvent,
  createBooking,
  pay,
  cancelBooking
} from '../api.js';

import { getUser } from '../session.js';
import { el, formatMoney, formatDate } from '../ui.js';

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

const eventError = document.querySelector('#event-error');
const eventDetails = document.querySelector('#event-details');
const ticketSection = document.querySelector('#ticket-section');
const checkoutSection = document.querySelector('#checkout-section');

const ticketTier = document.querySelector('#ticket-tier');
const ticketQuantity = document.querySelector('#ticket-quantity');
const ticketPrice = document.querySelector('#ticket-price');
const bookingTotal = document.querySelector('#booking-total');
const bookingForm = document.querySelector('#booking-form');
const bookingError = document.querySelector('#booking-error');

const paymentForm = document.querySelector('#payment-form');
const paymentError = document.querySelector('#payment-error');
const paymentSuccess = document.querySelector('#payment-success');

const payButton = document.querySelector('#pay-button');
const cancelButton = document.querySelector('#cancel-booking');
const checkoutButton = document.querySelector('#checkout-button');

let currentEvent = null;
let currentBooking = null;

function showMessage(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function clearMessage(element) {
  element.textContent = '';
  element.hidden = true;
}

// Only attendees can create and manage bookings.
function requireAttendee() {
  const user = getUser();

  if (!user) {
    const returnTo = `event.html?id=${encodeURIComponent(eventId)}`;

    window.location.href =
      `login.html?returnTo=${encodeURIComponent(returnTo)}`;

    return false;
  }

  if (user.role !== 'attendee') {
    showMessage(
      bookingError,
      'Only attendee accounts can book tickets. Please log in with an attendee account.'
    );

    return false;
  }

  return true;
}

function getSeatsLeft(tier) {
  return Math.max(0, tier.capacity - tier.sold);
}

function getSelectedTier() {
  return currentEvent?.tiers.find(
    tier => tier.id === ticketTier.value
  );
}

function updateTotal() {
  const tier = getSelectedTier();

  if (!tier) {
    ticketPrice.textContent = '';
    bookingTotal.textContent = 'Total: ₦0';
    return;
  }

  const quantity = Number(ticketQuantity.value);
  const seatsLeft = getSeatsLeft(tier);
  const maximum = Math.min(10, seatsLeft);

  ticketQuantity.max = String(maximum);

  if (quantity < 1 || quantity > maximum) {
    bookingTotal.textContent = 'Total: Please enter a valid quantity.';
    return;
  }

  ticketPrice.textContent =
    `Price per ticket: ${formatMoney(tier.priceCents)}`;

  bookingTotal.textContent =
    `Total: ${formatMoney(tier.priceCents * quantity)}`;
}

function populateTicketOptions(tiers) {
  const availableTiers = tiers.filter(
    tier => getSeatsLeft(tier) > 0
  );

  ticketTier.replaceChildren(
    el('option', {
      value: '',
      text: 'Select a ticket category'
    })
  );

  for (const tier of tiers) {
    const seatsLeft = getSeatsLeft(tier);
    const soldOut = seatsLeft === 0;

    ticketTier.append(
      el('option', {
        value: tier.id,
        disabled: soldOut,
        text: `${tier.name} - ${formatMoney(tier.priceCents)} - ${
          soldOut ? 'Sold out' : `${seatsLeft} available`
        }`
      })
    );
  }

  ticketQuantity.value = '1';
  ticketQuantity.max = '10';

  if (availableTiers.length === 0) {
    ticketTier.disabled = true;
    ticketQuantity.disabled = true;
    checkoutButton.disabled = true;

    showMessage(
      bookingError,
      'All ticket categories for this event are sold out.'
    );
  } else {
    ticketTier.disabled = false;
    ticketQuantity.disabled = false;
    checkoutButton.disabled = false;
  }
}

async function loadEvent() {
  if (!eventId) {
    showMessage(
      eventError,
      'No event was selected. Please return to the events page.'
    );
    return;
  }

  try {
    const result = await getEvent(eventId);

    currentEvent = result.event
      ? { ...result.event, tiers: result.tiers }
      : null;

    if (!currentEvent) {
      showMessage(eventError, 'This event could not be found.');
      return;
    }

    document.querySelector('#event-city').textContent =
      currentEvent.city;

    document.querySelector('#event-title').textContent =
      currentEvent.title;

    document.querySelector('#event-description').textContent =
      currentEvent.description ||
      'Choose your tickets and book your place at this event.';

    document.querySelector('#event-date').textContent =
      formatDate(currentEvent.startsAt);

    document.querySelector('#event-venue').textContent =
      currentEvent.venue;

    document.title = `${currentEvent.title} | EventHub`;

    eventDetails.hidden = false;
    ticketSection.hidden = false;

    populateTicketOptions(currentEvent.tiers);
  } catch (error) {
    showMessage(
      eventError,
      error.message || 'Unable to load this event.'
    );
  }
}

async function handleBooking(event) {
  event.preventDefault();
  clearMessage(bookingError);

  if (!requireAttendee()) {
    return;
  }

  const tier = getSelectedTier();
  const quantity = Number(ticketQuantity.value);

  if (!tier) {
    showMessage(bookingError, 'Please select a ticket category.');
    return;
  }

  const seatsLeft = getSeatsLeft(tier);
  const maximum = Math.min(10, seatsLeft);

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > maximum
  ) {
    showMessage(
      bookingError,
      `Please select between 1 and ${maximum} available tickets.`
    );
    return;
  }

  checkoutButton.disabled = true;

  try {
    const result = await createBooking({
      tierId: tier.id,
      quantity
    });

    currentBooking = result.booking;

    document.querySelector('#booking-reference').textContent =
      currentBooking.reference;

    document.querySelector('#checkout-quantity').textContent =
      quantity;

    document.querySelector('#checkout-total').textContent =
      formatMoney(currentBooking.amountCents);

    checkoutSection.hidden = false;
    ticketSection.hidden = true;

    checkoutSection.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  } catch (error) {
    showMessage(
      bookingError,
      error.message || 'Unable to create your booking.'
    );

    checkoutButton.disabled = false;
  }
}

async function handlePayment(event) {
  event.preventDefault();

  clearMessage(paymentError);
  clearMessage(paymentSuccess);

  if (!requireAttendee()) {
    return;
  }

  if (!currentBooking) {
    showMessage(
      paymentError,
      'There is no booking available to pay for.'
    );
    return;
  }

  const cardNumber =
    document.querySelector('#card-number').value.trim();

  const cardName =
    document.querySelector('#card-name').value.trim();

  if (!cardNumber || !cardName) {
    showMessage(paymentError, 'Please complete the mock card details.');
    return;
  }

  payButton.disabled = true;
  payButton.textContent = 'Processing payment...';

  // The card number is used only to simulate a declined payment.
  // It is never sent to the backend.
  const shouldDecline = cardNumber === '4000000000000002';

  try {
    const result = await pay(currentBooking.reference, {
      decline: shouldDecline
    });

    showMessage(
      paymentSuccess,
      `Payment successful! Your booking reference is ${result.booking.reference}.`
    );

    payButton.textContent = 'Payment successful';
    cancelButton.disabled = true;

    for (const control of paymentForm.elements) {
      control.disabled = true;
    }
  } catch (error) {
    showMessage(
      paymentError,
      error.message ||
        'Payment declined. Please check your details and try again.'
    );

    payButton.disabled = false;
    payButton.textContent = 'Pay now';
  }
}

async function handleCancellation() {
  if (!requireAttendee()) {
    return;
  }

  if (!currentBooking) {
    return;
  }

  cancelButton.disabled = true;

  try {
    await cancelBooking(currentBooking.reference);

    showMessage(
      paymentError,
      'Your booking has been cancelled.'
    );

    payButton.disabled = true;
    cancelButton.textContent = 'Booking cancelled';
  } catch (error) {
    showMessage(
      paymentError,
      error.message || 'Unable to cancel this booking.'
    );

    cancelButton.disabled = false;
  }
}

ticketTier.addEventListener('change', updateTotal);
ticketQuantity.addEventListener('input', updateTotal);
bookingForm.addEventListener('submit', handleBooking);
paymentForm.addEventListener('submit', handlePayment);
cancelButton.addEventListener('click', handleCancellation);

loadEvent();