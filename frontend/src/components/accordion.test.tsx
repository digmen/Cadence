import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { Accordion } from './accordion';

const items = [
  { q: 'First question', a: 'First answer' },
  { q: 'Second question', a: 'Second answer' },
];

describe('Accordion', () => {
  it('opens an item on click and closes it on second click', async () => {
    renderWithProviders(<Accordion items={items} />);
    expect(screen.queryByText('First answer')).not.toBeInTheDocument();

    const q1 = screen.getByRole('button', { name: /First question/ });
    await userEvent.click(q1);
    expect(screen.getByText('First answer')).toBeInTheDocument();
    expect(q1).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(q1);
    expect(q1).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps only one item open at a time', async () => {
    renderWithProviders(<Accordion items={items} />);
    await userEvent.click(screen.getByRole('button', { name: /First question/ }));
    await userEvent.click(screen.getByRole('button', { name: /Second question/ }));
    expect(screen.getByText('Second answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /First question/ })).toHaveAttribute('aria-expanded', 'false');
  });
});
