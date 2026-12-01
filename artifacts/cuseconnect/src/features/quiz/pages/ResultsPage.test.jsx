import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../../App.jsx';
import { demoClubs } from '../../organizations/data/demoClubs.js';
import { clearRecommendations } from '../data/getRecommendations.js';

// Stands in for Supabase: the Edge Function call and the clubs query.
const fake = vi.hoisted(() => ({
  invoke: vi.fn(),
  clubs: { data: [], error: null },
}));

vi.mock('../../../lib/supabaseClient.js', () => ({
  supabase: {
    functions: { invoke: fake.invoke },
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    },
    from: () => ({ select: () => ({ order: () => Promise.resolve(fake.clubs) }) }),
  },
}));

const aiClubs = [
  { id: 3, name: 'Cuse Hacks', reason: 'You like building side projects with a small team.' },
  { id: 1, name: 'SU Robotics Club', reason: 'Hands-on engineering that meets weekly.' },
  { id: 9, name: 'Clay Collective', reason: 'A relaxed studio to make things with your hands.' },
];

/** Answers all three questions, then lands on Results. */
async function finishQuiz() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/quiz/1']}>
      <App />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('checkbox', { name: /Tech & making/ }));
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await user.click(screen.getByRole('radio', { name: /On a small team/ }));
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await user.click(screen.getByRole('radio', { name: /Weekly meetings/ }));
  await user.click(screen.getByRole('button', { name: 'See my matches' }));
  return user;
}

beforeEach(() => {
  clearRecommendations();
  fake.invoke.mockReset();
  fake.clubs = { data: demoClubs, error: null };
  localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('results page', () => {
  it('shows AI picks with their reasons, sending only the quiz answers', async () => {
    fake.invoke.mockResolvedValue({ data: { source: 'ai', clubs: aiClubs }, error: null });

    await finishQuiz();

    expect(await screen.findByRole('heading', { name: 'Your club matches' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByText('You like building side projects with a small team.')).toBeInTheDocument();
    expect(screen.getByText(/Picked for you by AI/)).toBeInTheDocument();

    expect(fake.invoke).toHaveBeenCalledTimes(1);
    expect(fake.invoke).toHaveBeenCalledWith('recommend-clubs', {
      body: { answers: { interests: ['tech'], workingStyle: 'small-team', commitment: 'weekly' } },
    });
  });

  it('falls back to category matching when the AI call fails', async () => {
    fake.invoke.mockResolvedValue({ data: null, error: new Error('429 rate limited') });

    await finishQuiz();

    expect(await screen.findByRole('heading', { name: 'Your club matches' })).toBeInTheDocument();
    expect(screen.getByText('Matched to the interests you picked.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cuse Hacks' })).toBeInTheDocument();
    expect(screen.getAllByRole('article').length).toBeGreaterThanOrEqual(3);
  });

  it('lets the student save a recommended club', async () => {
    fake.invoke.mockResolvedValue({ data: { source: 'cache', clubs: aiClubs }, error: null });

    const user = await finishQuiz();
    const card = (await screen.findByRole('heading', { name: 'Cuse Hacks' })).closest('article');
    const save = within(card).getByRole('button', { name: 'Save Cuse Hacks' });

    await user.click(save);

    expect(save).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a loading state while waiting', async () => {
    fake.invoke.mockReturnValue(new Promise(() => {}));

    await finishQuiz();

    expect(screen.getByRole('status')).toHaveTextContent('Finding your matches…');
  });

  it('shows the last results again from My Matches, without asking the AI again', async () => {
    fake.invoke.mockResolvedValue({ data: { source: 'ai', clubs: aiClubs }, error: null });

    const user = await finishQuiz();
    await screen.findByRole('heading', { name: 'Your club matches' });
    await user.click(screen.getByRole('link', { name: 'Home' }));
    await user.click(screen.getByRole('link', { name: 'My Matches' }));

    expect(await screen.findByRole('heading', { name: 'Cuse Hacks' })).toBeInTheDocument();
    expect(screen.getByText(/From your quiz on/)).toBeInTheDocument();
    expect(fake.invoke).toHaveBeenCalledTimes(1);
  });

  it('keeps results after the app is reopened', async () => {
    fake.invoke.mockResolvedValue({ data: { source: 'ai', clubs: aiClubs }, error: null });
    await finishQuiz();
    await screen.findByRole('heading', { name: 'Your club matches' });
    cleanup();

    render(
      <MemoryRouter initialEntries={['/results']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'SU Robotics Club' })).toBeInTheDocument();
    expect(fake.invoke).toHaveBeenCalledTimes(1);
  });

  it('asks for the quiz when there are no saved results', () => {
    render(
      <MemoryRouter initialEntries={['/results']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Start the quiz' })).toHaveAttribute('href', '/quiz/1');
    expect(fake.invoke).not.toHaveBeenCalled();
  });
});
