
import { newId } from '../domain/ids.js';
import { DomainError } from '../domain/errors.js';
import { summarizeEvent, searchEvents } from '../domain/eventSearch.js';

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new DomainError('VALIDATION', `${field} is required`);
  }
  return value.trim();
}

function requireWholeNumber(value, field, minimum) {
  if (!Number.isInteger(value) || value < minimum) {
    throw new DomainError(
      'VALIDATION',
      `${field} must be a whole number of at least ${minimum}`
    );
  }
  return value;
}

export function createEventService(repository) {
  return {
    async createEvent(data, organizerId) {
      const date = new Date(data.startsAt);

      if (Number.isNaN(date.getTime())) {
        throw new DomainError('VALIDATION', 'startsAt must be a valid date');
      }

      const event = {
        id: newId(),
        organizerId,
        title: requireText(data.title, 'Title'),
        city: requireText(data.city, 'City'),
        venue: String(data.venue ?? '').trim(),
        startsAt: date.toISOString(),
        status: 'draft',
      };

      return repository.saveEvent(event);
    },

    async addTier(eventId, data, organizerId) {
      const event = await repository.findEvent(eventId);

      if (!event) {
        throw new DomainError('NOT_FOUND', 'Event not found');
      }

      if (event.organizerId !== organizerId) {
        throw new DomainError('FORBIDDEN', 'You do not own this event');
      }

      const tier = {
        id: newId(),
        eventId,
        name: requireText(data.name, 'Tier name'),
        priceCents: requireWholeNumber(data.priceCents, 'priceCents', 0),
        capacity: requireWholeNumber(data.capacity, 'capacity', 1),
        sold: 0,
      };

      return repository.saveTier(tier);
    },

    async publishEvent(eventId, organizerId) {
      const event = await repository.findEvent(eventId);

      if (!event) {
        throw new DomainError('NOT_FOUND', 'Event not found');
      }

      if (event.organizerId !== organizerId) {
        throw new DomainError('FORBIDDEN', 'You do not own this event');
      }

      const tiers = await repository.listTiersForEvent(eventId);

      if (tiers.length === 0) {
        throw new DomainError(
          'INVALID_STATE',
          'Add at least one ticket tier before publishing'
        );
      }

      event.status = 'published';
      return repository.saveEvent(event);
    },

        async unpublishEvent(eventId, organizerId) {
      const event = await repository.findEvent(eventId);

      if (!event) {
        throw new DomainError('NOT_FOUND', 'Event not found');
      }

      if (event.organizerId !== organizerId) {
        throw new DomainError('FORBIDDEN', 'You do not own this event');
      }

      event.status = 'draft';
      return repository.saveEvent(event);
    },

    async listOrganizerEvents(organizerId) {
      const events = await repository.listEvents();

      const organizerEvents = events.filter(
        (event) => event.organizerId === organizerId
      );

      return Promise.all(
        organizerEvents.map(async (event) => {
          const tiers = await repository.listTiersForEvent(event.id);

          return {
            event,
            tiers,
            summary: summarizeEvent(event, tiers),
          };
        })
      );
    },

    async getPublishedEvent(eventId) {
  const event = await repository.findEvent(eventId);

  if (!event || event.status !== 'published') {
    throw new DomainError('NOT_FOUND', 'Event not found');
  }

  const tiers = await repository.listTiersForEvent(eventId);

  return {
    event,
    tiers,
  };
},
    async listEvents(criteria = {}, sortBy = 'date') {
      const events = await repository.listEvents();

      const summaries = await Promise.all(
        events
          .filter((event) => event.status === 'published')
          .map(async (event) => {
            const tiers = await repository.listTiersForEvent(event.id);
            return summarizeEvent(event, tiers);
          })
      );

      return searchEvents(summaries, criteria, sortBy);
    },
  };
}
