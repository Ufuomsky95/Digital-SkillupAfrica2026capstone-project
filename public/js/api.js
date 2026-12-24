import { getToken } from './session.js';

const API_BASE_URL = '/api';

// Send a request to the backend and process its response.
async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;

  const requestHeaders = new Headers(headers);

  requestHeaders.set('Accept', 'application/json');

  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  const token = getToken();

  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error('The server returned an invalid response.');
    }
  }

  if (!response.ok) {
    throw new Error(
      data.error?.message || `Request failed (${response.status}).`
    );
  }

  return data;
}

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

export async function signup({ email, password, role }) {
  return apiRequest('/auth/signup', {
    method: 'POST',
    body: { email, password, ...(role ? { role } : {}) },
  });
}

export async function login({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function getCurrentUser() {
  return apiRequest('/auth/me');
}

// --------------------------------------------------
// PUBLIC EVENTS
// --------------------------------------------------

export async function listEvents(criteria = {}, sortBy = 'date') {
  const params = new URLSearchParams();

  for (const key of ['q', 'city', 'from', 'to', 'maxPriceCents']) {
    const value = criteria[key];

    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  if (criteria.onlyAvailable) {
    params.set('onlyAvailable', 'true');
  }

  params.set('sort', sortBy);

  return apiRequest(`/events?${params.toString()}`);
}

export async function getEvent(eventId) {
  return apiRequest(`/events/${encodeURIComponent(eventId)}`);
}

// --------------------------------------------------
// ATTENDEE BOOKINGS
// --------------------------------------------------

export async function createBooking({ tierId, quantity }) {
  return apiRequest('/bookings', {
    method: 'POST',
    body: { tierId, quantity },
  });
}

export async function listMyBookings() {
  return apiRequest('/bookings');
}

export async function pay(reference, { decline = false } = {}) {
  return apiRequest(
    `/bookings/${encodeURIComponent(reference)}/pay`,
    {
      method: 'POST',
      body: { decline },
    }
  );
}

export async function cancelBooking(reference) {
  return apiRequest(
    `/bookings/${encodeURIComponent(reference)}/cancel`,
    {
      method: 'POST',
      body: {},
    }
  );
}

// --------------------------------------------------
// ORGANIZER EVENTS
// --------------------------------------------------

export async function createEvent(eventData) {
  return apiRequest('/events', {
    method: 'POST',
    body: eventData,
  });
}

export async function addTier(eventId, tierData) {
  return apiRequest(
    `/events/${encodeURIComponent(eventId)}/tiers`,
    {
      method: 'POST',
      body: tierData,
    }
  );
}

export async function publishEvent(eventId) {
  return apiRequest(
    `/events/${encodeURIComponent(eventId)}/publish`,
    {
      method: 'POST',
      body: {},
    }
  );
}

export async function unpublishEvent(eventId) {
  return apiRequest(
    `/events/${encodeURIComponent(eventId)}/unpublish`,
    {
      method: 'POST',
      body: {},
    }
  );
}

export async function listOrganizerEvents() {
  return apiRequest('/organizer/events');
}
