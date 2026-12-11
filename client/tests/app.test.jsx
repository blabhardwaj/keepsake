import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import App from '../src/App.jsx';

it('renders the app name', () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'keepsake' })).toBeTruthy();
});
