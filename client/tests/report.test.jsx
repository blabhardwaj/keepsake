import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { analyzeLog, saveIncident } from '../src/api/api.js';
import ReportIncident from '../src/pages/ReportIncident.jsx';

vi.mock('../src/api/api.js');

const listUrl = '/incidents?q=cache';
const detailUrl = '/incidents/saved';
const log = 'Error: cache disconnected unexpectedly';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetAllMocks();
});

async function openReport() {
  analyzeLog.mockResolvedValue({
    analysis: {
      title: 'Cache disconnected',
      service: 'cache',
      severity: 'high',
      aiStatus: 'fallback',
    },
    matches: { exact: null, similar: [] },
  });
  const router = createMemoryRouter(
    [
      { path: '/incidents', element: <Link to="/report">Report</Link> },
      { path: '/report', element: <ReportIncident /> },
      { path: '/incidents/:id', element: <h1>Saved incident</h1> },
    ],
    { initialEntries: [listUrl] },
  );
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByRole('link', { name: 'Report' }));
  fireEvent.change(screen.getByLabelText('Error, alert or stack trace'), {
    target: { value: log },
  });
  fireEvent.change(screen.getByLabelText('Reported by'), {
    target: { value: 'Sam' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Analyze' }));
  const save = await screen.findByRole('button', {
    name: 'Save as new incident',
  });
  return { router, save };
}

const expectList = (router) =>
  expect(router.state.location).toMatchObject({
    pathname: '/incidents',
    search: '?q=cache',
  });

it('goes back to the filtered list after saving a report', async () => {
  saveIncident.mockResolvedValue({ _id: 'saved' });
  const { router, save } = await openReport();

  fireEvent.click(save);
  await screen.findByRole('heading', { name: 'Saved incident' });
  expect(router.state.location.pathname).toBe(detailUrl);

  await act(() => router.navigate(-1));
  expectList(router);
});

it('stays on the list when a save completes after leaving the report', async () => {
  const pending = Promise.withResolvers();
  saveIncident.mockReturnValue(pending.promise);
  const { router, save } = await openReport();

  fireEvent.click(save);
  expect(saveIncident).toHaveBeenCalledOnce();
  await act(() => router.navigate(-1));
  expectList(router);

  await act(() => pending.resolve({ _id: 'saved' }));
  expectList(router);
});
