const SESSION_KEY = 'eventhub_session';

// Retrieve the saved login session.
export function getSession() {
  try {
    const savedSession = localStorage.getItem(SESSION_KEY);

    if (!savedSession) {
      return null;
    }

    const session = JSON.parse(savedSession);

    if (!session.token || !session.user) {
      clearSession();
      return null;
    }

    return session;
  } catch {
    clearSession();
    return null;
  }
}

// Save the token and user information after login.
export function setSession({ token, user }) {
  if (!token || !user) {
    throw new Error('A valid token and user are required.');
  }

  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token, user })
  );
}

// Retrieve the authentication token.
export function getToken() {
  return getSession()?.token ?? null;
}

// Retrieve the logged-in user.
export function getUser() {
  return getSession()?.user ?? null;
}

// Remove the session when the user logs out.
export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// Check whether a session exists.
export function isAuthenticated() {
  return Boolean(getToken());
}
