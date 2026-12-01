/** Every form listed on the Forms page. Add a form here and give it a route in App.jsx. */
export const formsCatalog = [
  {
    id: 'event-request',
    title: 'Event Request',
    description: 'Post a meeting, social, or fundraiser so it shows up on the Events page.',
    owner: 'Student Organizations',
    category: 'events',
    to: '/forms/event-request',
  },
  {
    id: 'funding-request',
    title: 'Funding Request',
    description: 'Request funding from Student Association for a club event, trip, or purchase.',
    owner: 'Student Association — Finance Board',
    category: 'funding',
    to: '/forms/funding-request',
  },
];

export const formCategories = [
  { value: 'events', label: 'Events' },
  { value: 'funding', label: 'Funding' },
];
