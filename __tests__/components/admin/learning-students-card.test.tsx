import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  LearningStudentsCard,
  type StudentUsage,
} from '@/components/pages/admin/tabs/LearningStudentsCard';

const data: StudentUsage = {
  weekStart: '2026-12-21T00:00:00.000Z',
  days: 30,
  drawing: true,
  tutors: [
    { key: 'luna', name: 'GPT-6 Luna', id: 'openai/gpt-6-luna' },
    { key: 'haiku', name: 'Claude Haiku 5.5', id: 'anthropic/x' },
  ],
  students: [
    {
      uid: 'u1',
      name: 'Ada L',
      email: 'ada@example.org',
      ownKey: false,
      tutor: null,
      weekUsd: 0.25,
      limitUsd: 0.25,
      monthUsd: 0.61,
      models: [
        { model: 'openai/gpt-6-luna', share: 0.75 },
        { model: 'old/model', share: 0.25 },
      ],
    },
    {
      uid: 'u2',
      name: null,
      email: 'bo@example.org',
      ownKey: true,
      tutor: 'haiku',
      weekUsd: null,
      limitUsd: null,
      monthUsd: null,
      models: null,
    },
    {
      uid: 'u3',
      name: null,
      email: null,
      ownKey: false,
      tutor: null,
      weekUsd: 0,
      limitUsd: null,
      monthUsd: 0,
      models: [],
    },
  ],
};
const setup = (over: Partial<StudentUsage> = {}) => {
  const props = {
    load: jest.fn(async () => ({ ...data, ...over })),
    onReset: jest.fn(async () => true),
    onTutor: jest.fn(async () => true),
  };
  render(<LearningStudentsCard {...props} />);
  return props;
};
const row = (name: RegExp) => screen.findByRole('row', { name });

describe('LearningStudentsCard', () => {
  beforeEach(() => {
    window.confirm = jest.fn(() => true);
  });

  it('shows use, models and tutor, and no figures for a personal key', async () => {
    setup();
    const ada = await row(/Ada L/);
    expect(ada).toHaveTextContent('ada@example.org');
    expect(ada).toHaveTextContent('$0.25 of $0.25');
    expect(ada).toHaveTextContent('$0.61');
    expect(ada).toHaveTextContent('GPT-6 Luna 75%');
    expect(ada).toHaveTextContent('old/model 25%');
    expect(screen.getByLabelText('Tutor for Ada L')).toHaveDisplayValue(
      'Random',
    );
    const bo = await row(/bo@example.org/);
    expect(bo).toHaveTextContent('Uses their own key');
    expect(bo).not.toHaveTextContent('$');
    expect(within(bo).queryByRole('button')).toBeNull();
    expect(within(bo).getByRole('combobox')).toHaveDisplayValue(
      'Claude Haiku 5.5',
    );
    // Nothing to reset before the first message.
    expect(
      screen.getByRole('button', { name: 'Reset week for Account u3' }),
    ).toBeDisabled();
  });

  it('calls it the default tutor when no experiment draws one', async () => {
    setup({ drawing: false });
    expect(await screen.findByLabelText('Tutor for Ada L')).toHaveDisplayValue(
      'Default',
    );
  });

  it('searches by name and email', async () => {
    setup();
    await row(/Ada L/);
    const search = screen.getByLabelText('Search students');
    fireEvent.change(search, { target: { value: ' BO@ ' } });
    expect(screen.queryByText('Ada L')).toBeNull();
    expect(screen.getByText('bo@example.org')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(
      screen.getByText('No student matches the search.'),
    ).toBeInTheDocument();
  });

  it('resets and switches only after a confirmation, then reloads', async () => {
    const { load, onReset, onTutor } = setup();
    const button = await screen.findByRole('button', {
      name: 'Reset week for Ada L',
    });
    const tutor = screen.getByLabelText('Tutor for Ada L');
    jest.mocked(window.confirm).mockReturnValue(false);
    fireEvent.click(button);
    fireEvent.change(tutor, { target: { value: 'haiku' } });
    expect(onReset).not.toHaveBeenCalled();
    expect(onTutor).not.toHaveBeenCalled();

    jest.mocked(window.confirm).mockReturnValue(true);
    fireEvent.click(button);
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Ada L starts again from $0',
    );
    expect(onReset).toHaveBeenCalledWith('u1');
    await waitFor(() => expect(tutor).toBeEnabled());
    fireEvent.change(tutor, { target: { value: 'haiku' } });
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Ada L now has: Claude Haiku 5.5.',
      ),
    );
    expect(onTutor).toHaveBeenCalledWith('u1', 'haiku');
    await waitFor(() => expect(load).toHaveBeenCalledTimes(3));

    const bo = screen.getByLabelText('Tutor for bo@example.org');
    await waitFor(() => expect(bo).toBeEnabled());
    fireEvent.change(bo, { target: { value: '' } });
    await waitFor(() => expect(onTutor).toHaveBeenLastCalledWith('u2', null));
  });

  it('claims nothing when a change is refused or fails', async () => {
    const { load, onReset } = setup();
    const button = await screen.findByRole('button', {
      name: 'Reset week for Ada L',
    });
    onReset.mockResolvedValueOnce(false);
    fireEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    expect(screen.queryByRole('status')).toBeNull();
    onReset.mockRejectedValueOnce(new Error('not_found'));
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('not_found');
    expect(load).toHaveBeenCalledTimes(1);
  });
});
