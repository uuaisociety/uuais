import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  LearningFeedbackCard,
  type LessonFeedback,
} from '@/components/pages/admin/tabs/LearningFeedbackCard';

const page = (ids: number[]): LessonFeedback => ({
  retentionDays: 180,
  models: [
    { model: 'a/one', up: 3, down: 1 },
    { model: null, up: 0, down: 1 },
  ],
  entries: ids.map((id) => ({
    id,
    createdAt: '2026-12',
    model: 'a/one',
    value: id % 2 ? 'down' : 'up',
    note: id === 1 ? 'Too fast' : null,
    excerpt: id === 1 ? { question: 'Q?', answer: 'A', reply: 'R' } : null,
  })),
});

describe('LearningFeedbackCard', () => {
  it('shows thumbs per model, comments and shared excerpts', async () => {
    render(<LearningFeedbackCard load={async () => page([2, 1])} />);
    expect(await screen.findByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Unknown model')).toBeInTheDocument();
    expect(screen.getByText('Too fast')).toBeInTheDocument();
    expect(screen.getAllByText('a/one · 2026-12')).toHaveLength(2);
    expect(screen.getByText('Q?')).toBeInTheDocument();
    expect(screen.queryByText('Show more')).toBeNull();
  });

  it('filters from the first page and loads older entries after the last one', async () => {
    const load = jest.fn(async () =>
      page(Array.from({ length: 20 }, (_, i) => 40 - i)),
    );
    render(<LearningFeedbackCard load={load} />);
    fireEvent.click(await screen.findByText('Show more'));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith(
        'lesson-feedback?limit=20&before=21',
      ),
    );
    fireEvent.change(screen.getByLabelText('Rating'), {
      target: { value: 'down' },
    });
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith(
        'lesson-feedback?limit=20&value=down',
      ),
    );
  });

  it('says so when loading fails', async () => {
    render(
      <LearningFeedbackCard
        load={async () => {
          throw new Error('unreachable');
        }}
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('unreachable');
  });
});
