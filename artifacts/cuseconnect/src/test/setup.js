// Adds the DOM matchers used across the suite (toBeInTheDocument, toBeChecked,
// and so on) and clears the rendered tree between tests.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Every page sits behind login, so tests run as a signed-in staff member by
// default — no Supabase auth calls. A test can change `globalThis.testAuth`
// (e.g. isAuthenticated: false, isStaff: false) before rendering.
vi.mock('../features/auth/context/AuthContext.jsx', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => globalThis.testAuth,
}));

beforeEach(() => {
  // Tests must never reach the shared Supabase project. Any real request
  // fails loudly instead; mock supabaseClient.js (see test/fakeSupabase.js).
  vi.spyOn(globalThis, 'fetch').mockImplementation((url) =>
    Promise.reject(new Error(`Tests can't make network requests (tried ${url})`)),
  );

  globalThis.testAuth = {
    user: { id: 'test-user', email: 'student@syr.edu' },
    session: {},
    loading: false,
    isAuthenticated: true,
    isStaff: true,
    signIn: vi.fn(async () => {}),
    signUp: vi.fn(async () => ({ session: {} })),
    signOut: vi.fn(async () => {}),
  };
});

afterEach(cleanup);
