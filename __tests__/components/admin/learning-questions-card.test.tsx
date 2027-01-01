import { render, screen } from '@testing-library/react';
import LearningQuestionsCard from '@/components/pages/admin/tabs/LearningQuestionsCard';

it('lists types by use and names hidden ones without a figure', () => {
  render(
    <LearningQuestionsCard
      kAnonymity={5}
      questions={[
        { format: 'choice', count: 25 },
        { format: 'debate', count: 75 },
        { format: 'code', count: null },
      ]}
    />,
  );
  const rows = screen.getAllByRole('listitem').map((row) => row.textContent);
  expect(rows).toEqual(['Debate75 75%', 'Multiple choice25 25%']);
  expect(screen.getByText(/fewer than 5 students/)).toHaveTextContent(
    'Coding.',
  );
});
