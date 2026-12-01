import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { demoClubs } from '../features/organizations/data/demoClubs.js';
import { createFakeSupabase } from '../test/fakeSupabase.js';

// Pages like Profile and Manage Clubs query Supabase even in demo mode.
const fake = vi.hoisted(() => ({ current: null }));
vi.mock('../lib/supabaseClient.js', () => ({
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

beforeEach(() => {
  vi.stubEnv('VITE_DEMO_MODE', 'true');
  fake.current = createFakeSupabase({ clubs: demoClubs });
});
afterEach(() => vi.unstubAllEnvs());

describe('signing in', () => {
  it('sends logged-out visitors to the login page', () => {
    globalThis.testAuth.isAuthenticated = false;
    globalThis.testAuth.user = null;

    renderApp('/forms');

    expect(screen.getByRole('heading', { name: 'Welcome back to CuseConnect' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });

  it('goes to Home after signing in', async () => {
    globalThis.testAuth.isAuthenticated = false;
    globalThis.testAuth.signIn = vi.fn(async () => {
      globalThis.testAuth.isAuthenticated = true;
    });
    const { user } = renderApp('/login');

    await user.type(screen.getByLabelText('Email address'), 'student@syr.edu');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(globalThis.testAuth.signIn).toHaveBeenCalledWith('student@syr.edu', 'password123');
    expect(await screen.findByRole('heading', { name: 'Explore Clubs' })).toBeInTheDocument();
  });

  it('sends signed-in students away from the login page', async () => {
    renderApp('/login');

    expect(await screen.findByRole('heading', { name: 'Explore Clubs' })).toBeInTheDocument();
  });

  it('logs out from the top bar', async () => {
    const { user } = renderApp('/profile');

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    expect(globalThis.testAuth.signOut).toHaveBeenCalled();
  });
});

describe('getting around', () => {
  it('reaches every built page from the sidebar without dead links', async () => {
    const { user } = renderApp('/');
    const pages = [
      ['Events', 'Upcoming Events'],
      ['Saved Orgs', 'Saved Orgs'],
      ['Quiz', 'What pulls you in?'],
      ['My Matches', 'Take the quiz to see your matches'],
      ['Forms', 'Forms'],
      ['Start a Club', 'Start a Club'],
      ['Manage Clubs', 'Manage Clubs'],
      ['Home', 'Explore Clubs'],
    ];

    for (const [link, heading] of pages) {
      await user.click(screen.getByRole('link', { name: link }));
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument();
    }
  });

  it('opens the profile from the avatar', async () => {
    const { user } = renderApp('/');

    await user.click(screen.getByRole('link', { name: 'My profile' }));

    expect(screen.getByRole('heading', { name: 'My Profile' })).toBeInTheDocument();
    expect(await screen.findByText('student@syr.edu')).toBeInTheDocument();
  });
});
