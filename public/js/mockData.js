export const mockEvents = [
  {
    id: 'event-001',
    title: 'Lagos Tech Conference 2027',
    city: 'Lagos',
    venue: 'Eko Hotel and Suites',
    startsAt: '2027-02-15T10:00:00Z',
    status: 'published',
    tiers: [
      { id: 'tier-001', name: 'Regular', priceCents: 250000, capacity: 100, sold: 65 },
      { id: 'tier-002', name: 'VIP', priceCents: 500000, capacity: 30, sold: 30 },
      { id: 'tier-003', name: 'VVIP', priceCents: 1000000, capacity: 20, sold: 5 }
    ]
  },
  {
    id: 'event-002',
    title: 'Abuja Jazz Night',
    city: 'Abuja',
    venue: 'Transcorp Hilton',
    startsAt: '2027-03-20T18:00:00Z',
    status: 'published',
    tiers: [
      { id: 'tier-004', name: 'Standard', priceCents: 150000, capacity: 80, sold: 20 },
      { id: 'tier-005', name: 'Premium', priceCents: 350000, capacity: 20, sold: 8 }
    ]
  },
  {
    id: 'event-003',
    title: 'Ibadan Business and Innovation Summit',
    city: 'Ibadan',
    venue: 'International Conference Centre',
    startsAt: '2027-04-10T09:00:00Z',
    status: 'published',
    tiers: [
      { id: 'tier-006', name: 'General', priceCents: 100000, capacity: 100, sold: 45 },
      { id: 'tier-007', name: 'Executive', priceCents: 300000, capacity: 25, sold: 10 }
    ]
  },
  {
    id: 'event-004',
    title: 'Lagos Music and Culture Festival',
    city: 'Lagos',
    venue: 'Tafawa Balewa Square',
    startsAt: '2027-05-01T14:00:00Z',
    status: 'published',
    tiers: [
      { id: 'tier-008', name: 'Regular', priceCents: 200000, capacity: 200, sold: 200 },
      { id: 'tier-009', name: 'VIP', priceCents: 750000, capacity: 50, sold: 35 }
    ]
  }
];

export const mockBookings = [];
