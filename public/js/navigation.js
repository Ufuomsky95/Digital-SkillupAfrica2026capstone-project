
import { getUser, clearSession } from './session.js';

// Find the navigation element on the current page.
const navigation = document.querySelector('.site-header nav');

if (navigation) {
  const user = getUser();

  // Create a navigation link safely.
  function createLink(label, href, className = '') {
    const link = document.createElement('a');

    link.textContent = label;
    link.href = href;

    if (className) {
      link.className = className;
    }

    if (window.location.pathname.endsWith(href)) {
      link.setAttribute('aria-current', 'page');
    }

    return link;
  }

  // Start with the public events page.
  navigation.replaceChildren(
    createLink('Discover Events', 'index.html')
  );

  if (!user) {
    // Navigation for visitors who are not signed in.
    navigation.append(
      createLink('Log In', 'login.html', 'nav-login')
    );
  } else {
    // Navigation for authenticated users.
    if (user.role === 'attendee') {
      navigation.append(
        createLink('My Tickets', 'tickets.html')
      );
    }

    if (user.role === 'organizer') {
      navigation.append(
        createLink('Organizer Dashboard', 'organizer.html')
      );
    }

    // Logout action.
    const logoutButton = document.createElement('button');

    logoutButton.type = 'button';
    logoutButton.textContent = 'Log Out';
    logoutButton.className = 'nav-logout';

    logoutButton.addEventListener('click', () => {
      clearSession();
      window.location.href = 'index.html';
    });

    navigation.append(logoutButton);
  }
}
