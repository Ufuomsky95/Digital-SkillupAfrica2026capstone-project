import { signup, login } from '../api.js';
import { setSession, getUser } from '../session.js';

const loginForm = document.querySelector('#login-form');
const signupForm = document.querySelector('#signup-form');
const authMessage = document.querySelector('#auth-message');

// Only allow redirects to pages within this application.
function getReturnDestination() {
  const returnTo = new URLSearchParams(
    window.location.search
  ).get('returnTo');

  if (!returnTo || returnTo.startsWith('//')) {
    return null;
  }

  try {
    const destination = new URL(returnTo, window.location.href);

    const allowedPages = [
      'index.html',
      'event.html',
      'tickets.html',
      'organizer.html'
    ];

    const pageName = destination.pathname.split('/').pop();

    if (
      destination.origin !== window.location.origin ||
      !allowedPages.includes(pageName)
    ) {
      return null;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}

function getRoleDestination(user) {
  if (user.role === 'organizer') {
    return 'organizer.html';
  }

  if (user.role === 'staff') {
    return 'index.html';
  }

  return 'tickets.html';
}

function showMessage(message) {
  authMessage.textContent = message;
  authMessage.hidden = false;
}

function clearMessage() {
  authMessage.textContent = '';
  authMessage.hidden = true;
}

function redirectAfterAuthentication(user) {
  const destination =
    getReturnDestination() || getRoleDestination(user);

  window.location.href = destination;
}

// Log in an existing user.
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearMessage();

  const email = document.querySelector('#login-email').value.trim();
  const password = document.querySelector('#login-password').value;

  const submitButton = loginForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;
  submitButton.textContent = 'Logging in...';

  try {
    const result = await login({ email, password });

    setSession({
      token: result.token,
      user: result.user
    });

    redirectAfterAuthentication(result.user);
  } catch (error) {
    showMessage(error.message || 'Unable to log in. Please try again.');

    submitButton.disabled = false;
    submitButton.textContent = 'Log in';
  }
});

// Register a new attendee or organizer.
signupForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearMessage();

  const email = document.querySelector('#signup-email').value.trim();
  const password = document.querySelector('#signup-password').value;
  const role = document.querySelector('#signup-role').value;

  const submitButton = signupForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;
  submitButton.textContent = 'Creating account...';

  try {
    const result = await signup({
      email,
      password,
      role
    });

    setSession({
      token: result.token,
      user: result.user
    });

    redirectAfterAuthentication(result.user);
  } catch (error) {
    showMessage(
      error.message || 'Unable to create your account. Please try again.'
    );

    submitButton.disabled = false;
    submitButton.textContent = 'Create account';
  }
});

// If the user is already logged in, send them to their dashboard.
const existingUser = getUser();

if (existingUser) {
  redirectAfterAuthentication(existingUser);
}