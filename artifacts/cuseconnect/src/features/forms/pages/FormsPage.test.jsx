import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../../App.jsx';
import { createFakeSupabase } from '../../../test/fakeSupabase.js';
import { demoClubs } from '../../organizations/data/demoClubs.js';

// A fresh in-memory database per test, seeded with the sample clubs.
const fake = vi.hoisted(() => ({ current: null }));
vi.mock('../../../lib/supabaseClient.js', () => ({
  get supabase() {
    return fake.current.client;
  },
}));

function renderApp(route) {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    ),
  };
}

const navLink = (name) => within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { name });

beforeEach(() => {
  vi.stubEnv('VITE_DEMO_MODE', 'false');
  fake.current = createFakeSupabase({ clubs: demoClubs, events: [] });
});
afterEach(() => vi.unstubAllEnvs());

describe('Forms section', () => {
  it('lists Event Request and Funding Request, and filters by search', async () => {
    const { user } = renderApp('/forms');

    expect(screen.getByText('2 available forms')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search available forms'), 'funding');

    expect(screen.getByText('1 available form')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Event Request' })).toBeNull();
  });

  it('opens each form inside Forms, keeping Forms highlighted', async () => {
    const { user } = renderApp('/forms');

    await user.click(screen.getByRole('link', { name: 'Start Event Request' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Event Request' })).toBeInTheDocument();
    expect(navLink('Forms')).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: '← All forms' }));
    await user.click(screen.getByRole('link', { name: 'Start Funding Request' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Funding Request' })).toBeInTheDocument();
    expect(navLink('Forms')).toHaveAttribute('aria-current', 'page');
  });

  it('posts an event to the database and shows it on the Events page', async () => {
    const { user } = renderApp('/forms/event-request');

    await user.type(screen.getByLabelText(/Event name/), 'Chess Night');
    await user.selectOptions(await screen.findByLabelText(/Hosting club/), 'Cuse Hacks');
    await user.type(screen.getByLabelText(/Date/), '2099-05-01');
    await user.type(screen.getByLabelText(/Time/), '18:30');
    await user.type(screen.getByLabelText(/Location/), 'Schine 304');
    await user.click(screen.getByRole('button', { name: 'Post Event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Your event has been posted');
    expect(fake.current.tables.events[0]).toMatchObject({ title: 'Chess Night', club_id: 3 });

    await user.click(screen.getByRole('link', { name: 'See it on the Events page' }));
    const card = (await screen.findByRole('heading', { name: 'Chess Night' })).closest('article');
    expect(card).toHaveTextContent('Cuse Hacks');
  });

  it('totals funding items, requires an SYR email, then lists the request as pending', async () => {
    const { user } = renderApp('/forms/funding-request');

    await user.type(screen.getByLabelText('Item 1 amount in dollars'), '40');
    await user.click(screen.getByRole('button', { name: '+ Add another item' }));
    await user.type(screen.getByLabelText('Item 2 amount in dollars'), '2.50');
    expect(screen.getByText('$42.50')).toBeInTheDocument();

    await user.selectOptions(await screen.findByLabelText(/^Club/), 'Cuse Hacks');
    await user.type(screen.getByLabelText(/Your name/), 'Jane Doe');
    await user.type(screen.getByLabelText(/SYR email/), 'jane@gmail.com');
    await user.type(screen.getByLabelText(/What event/), 'Fall Banquet');
    await user.selectOptions(screen.getByLabelText(/Purpose of request/), 'Event');
    await user.click(screen.getByRole('radio', { name: /fundraising account/ }));
    await user.type(screen.getByLabelText(/Date funds are needed by/), '2099-05-01');
    await user.type(screen.getByLabelText('Item 1 description'), 'Pizza');
    await user.type(screen.getByLabelText('Item 2 description'), 'Cups');
    await user.click(screen.getByRole('button', { name: 'Submit Request' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please use your SYR email address.');

    await user.clear(screen.getByLabelText(/SYR email/));
    await user.type(screen.getByLabelText(/SYR email/), 'jane@syr.edu');
    await user.click(screen.getByRole('button', { name: 'Submit Request' }));
    expect(await screen.findByText(/submitted for Finance Board review/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Your submissions' }));
    const submissions = await screen.findByRole('region', { name: 'Your submissions' });
    expect(await within(submissions).findByText(/Funding: Fall Banquet · Cuse Hacks/)).toBeInTheDocument();
    expect(within(submissions).getByText('Pending')).toBeInTheDocument();
    expect(within(submissions).getByText(/\$42\.50/)).toBeInTheDocument();
  });
});

describe('Start a Club → Manage Clubs → Explore Clubs', () => {
  it('adds an approved club to Explore Clubs', async () => {
    const { user } = renderApp('/start-a-club');

    await user.type(screen.getByLabelText(/Club name/), 'Chess Club');
    await user.type(screen.getByLabelText(/Club mission/), 'Weekly casual chess.');
    for (const n of [1, 2, 3]) {
      await user.type(screen.getByLabelText(`Leader ${n} name`), `Leader ${n}`);
      await user.type(screen.getByLabelText(`Leader ${n} SYR email`), `leader${n}@syr.edu`);
    }
    await user.type(screen.getByLabelText(/Faculty \/ staff advisor/), 'Dr. Smith');
    await user.type(screen.getByLabelText(/Contact email/), 'chess@syr.edu');
    await user.selectOptions(screen.getByLabelText(/Category/), 'culture');
    await user.upload(
      screen.getByLabelText(/Club constitution/),
      new File(['rules'], 'constitution.pdf', { type: 'application/pdf' }),
    );
    await user.click(screen.getByRole('button', { name: 'Submit for Approval' }));

    expect(await screen.findByText(/pending staff approval/)).toBeInTheDocument();
    const mine = screen.getByRole('region', { name: 'Your club requests' });
    expect(await within(mine).findByText('Chess Club')).toBeInTheDocument();
    expect(within(mine).getByText('Pending')).toBeInTheDocument();

    await user.click(navLink('Manage Clubs'));
    await user.click(await screen.findByRole('button', { name: 'Approve Chess Club' }));
    expect(await screen.findByRole('heading', { name: /Club requests \(0 pending\)/ })).toBeInTheDocument();

    await user.click(navLink('Home'));
    expect(await screen.findByRole('heading', { name: 'Chess Club' })).toBeInTheDocument();
  });

  it('keeps Manage Clubs from students who are not staff', async () => {
    globalThis.testAuth.isStaff = false;
    renderApp('/manage-clubs');

    expect(navLink('Manage Clubs')).toBeNull();
    expect(screen.getByText(/This page is for staff/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Approve/ })).toBeNull();
  });
});

describe('Profile', () => {
  it('saves details to the profiles table', async () => {
    const { user } = renderApp('/profile');

    await user.click(await screen.findByRole('button', { name: 'Edit profile' }));
    await user.type(screen.getByLabelText('Name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Major'), 'Computer Science');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
    expect(fake.current.tables.profiles[0]).toMatchObject({
      id: 'test-user',
      full_name: 'Jane Doe',
      major: 'Computer Science',
    });
  });
});
