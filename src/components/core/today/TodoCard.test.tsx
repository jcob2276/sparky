import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import TodoCard from './TodoCard';

const createTodoItem = vi.fn(async () => ({}));
vi.mock('../../../lib/todo/todo', () => ({
  createTodoItem: (...args: unknown[]) => createTodoItem(...(args as [])),
  listTodoItems: async () => [
    { id: 'a', title: 'Zaległa', status: 'open', due_date: '2020-01-01' },
    { id: 'b', title: 'Już w piątce', status: 'open', due_date: null },
    { id: 'c', title: 'Zrobiona', status: 'done', due_date: null },
  ],
}));

it('pokazuje otwarte sprawy spoza piątki i pozwala dopisać nową', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><TodoCard userId="u1" skipIds={['b']} /></MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Zaległa')).toBeInTheDocument();
  expect(screen.queryByText('Już w piątce')).toBeNull();
  expect(screen.queryByText('Zrobiona')).toBeNull();
  fireEvent.change(screen.getByRole('textbox', { name: 'Nowa sprawa do To-do' }), { target: { value: '  Kupić białko ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Dodaj do To-do' }));
  await waitFor(() => expect(createTodoItem).toHaveBeenCalledWith('u1', { title: 'Kupić białko' }));
});
