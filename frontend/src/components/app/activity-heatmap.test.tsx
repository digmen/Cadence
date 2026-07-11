import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/test-utils';
import { ActivityHeatmap } from './activity-heatmap';

/** Build `days` consecutive daily buckets starting at an ISO date, with a given count each. */
function buildDays(startIso: string, days: number, count = 0) {
  const out: { date: string; count: number }[] = [];
  const start = new Date(`${startIso}T00:00:00Z`);
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * 86_400_000);
    out.push({ date: d.toISOString().slice(0, 10), count });
  }
  return out;
}

describe('ActivityHeatmap', () => {
  it('renders GitHub-style month + weekday labels across a multi-month range', () => {
    // 2026-01-01 → spans January and February.
    renderWithProviders(<ActivityHeatmap data={buildDays('2026-01-01', 45, 1)} />);

    expect(screen.getByText('Posting activity')).toBeInTheDocument();
    // Month labels on top.
    expect(screen.getByText('Jan')).toBeInTheDocument();
    expect(screen.getByText('Feb')).toBeInTheDocument();
    // Weekday labels on the left (Mon/Wed/Fri are labelled).
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('Wed')).toBeInTheDocument();
    expect(screen.getByText('Fri')).toBeInTheDocument();
  });

  it('renders one titled cell per day (density tooltip)', () => {
    const data = buildDays('2026-03-01', 10, 2);
    const { container } = renderWithProviders(<ActivityHeatmap data={data} />);
    const titled = container.querySelectorAll('span[title]');
    expect(titled.length).toBe(10);
  });

  it('returns null for empty data', () => {
    const { container } = renderWithProviders(<ActivityHeatmap data={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
