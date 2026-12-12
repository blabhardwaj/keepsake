import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getMe, hasToken, logIn, signUp } from '../src/api/api.js';
import Gate from '../src/components/Gate.jsx';
import { setAccount } from '../src/hooks/useAccount.js';

vi.mock('../src/api/api.js', () => ({
  LOCKED: 'keepsake-locked',
  hasToken: vi.fn(() => false),
  getMe: vi.fn(),
  logIn: vi.fn(),
  logOut: vi.fn(),
  signUp: vi.fn(),
  changePassword: vi.fn(),
}));

const ann = { name: 'Ann', mustChange: false, workspace: { name: 'Payments' } };

afterEach(() => {
  cleanup();
  act(() => setAccount(null));
  vi.clearAllMocks();
});

const fill = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const show = () =>
  render(
    <Gate>
      <h1>Inside</h1>
    </Gate>,
  );

it('logs in and then shows the app', async () => {
  logIn.mockResolvedValue(ann);
  show();
  fill('Email', 'ann@example.com');
  fill('Password', 'longpassword');
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

  expect(await screen.findByText('Inside')).toBeTruthy();
  expect(logIn).toHaveBeenCalledWith({
    email: 'ann@example.com',
    password: 'longpassword',
  });
});

it('joins a team with an invite code', async () => {
  signUp.mockResolvedValue(ann);
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fill('Email', 'bob@example.com');
  fill('Password', 'longpassword');
  fill('Your name', 'Bob');
  fill('Invite code', 'abc123');
  expect(screen.queryByLabelText('Team name')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

  await screen.findByText('Inside');
  expect(signUp).toHaveBeenCalledWith({
    email: 'bob@example.com',
    password: 'longpassword',
    name: 'Bob',
    invite: 'abc123',
  });
});

it('asks for a new password after a reset', async () => {
  hasToken.mockReturnValue(true);
  getMe.mockResolvedValue({ ...ann, mustChange: true });
  show();

  expect(await screen.findByText('Choose a new password')).toBeTruthy();
  expect(screen.queryByText('Inside')).toBeNull();
});
