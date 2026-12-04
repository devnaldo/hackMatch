import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SkillSelector from '../components/SkillSelector';
import { MAX_SKILLS } from '../utils/skills';

function Harness({ initial = [] }: { initial?: string[] }) {
  const [skills, setSkills] = useState(initial);
  return (
    <div>
      <SkillSelector selectedSkills={skills} onChange={setSkills} />
      <p data-testid="selected">{skills.join('|')}</p>
    </div>
  );
}

describe('SkillSelector', () => {
  it('adds a normalized custom skill', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByLabelText('Add your own'), '  Rust  ');
    await user.click(screen.getByRole('button', { name: 'Add skill' }));

    expect(screen.getByTestId('selected')).toHaveTextContent('Rust');
    expect(screen.getByRole('button', { name: 'Rust' })).toBeInTheDocument();
  });

  it('rejects case-insensitive duplicates', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['React']} />);

    await user.type(screen.getByLabelText('Add your own'), 'react');
    await user.click(screen.getByRole('button', { name: 'Add skill' }));

    expect(screen.getByRole('alert')).toHaveTextContent('That skill is already selected.');
    expect(screen.getByTestId('selected')).toHaveTextContent('React');
  });

  it('rejects unsupported characters', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByLabelText('Add your own'), 'React!');
    await user.click(screen.getByRole('button', { name: 'Add skill' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Use letters, numbers, spaces, and + # . - only.');
  });

  it('enforces the 15 skill limit and still supports suggestions', async () => {
    const user = userEvent.setup();
    const initial = Array.from({ length: MAX_SKILLS }, (_, index) => `Skill ${index}`);
    render(<Harness initial={initial} />);

    await user.type(screen.getByLabelText('Add your own'), 'One more');
    await user.click(screen.getByRole('button', { name: 'Add skill' }));
    expect(screen.getByRole('alert')).toHaveTextContent('You can add up to 15 skills.');

    await user.click(screen.getByRole('button', { name: 'Skill 0' }));
    expect(screen.getByTestId('selected')).not.toHaveTextContent('Skill 0');
  });

  it('toggles a suggested skill on and off', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const suggestion = screen.getByRole('button', { name: 'HTML CSS' });
    await user.click(suggestion);
    expect(screen.getByTestId('selected')).toHaveTextContent('HTML CSS');

    await user.click(screen.getAllByRole('button', { name: 'HTML CSS' })[0]);
    expect(screen.getByTestId('selected')).not.toHaveTextContent('HTML CSS');
  });

  it('does not submit a surrounding form when adding a custom skill', async () => {
    const submit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={submit}>
        <Harness />
        <button type="submit">Save profile</button>
      </form>
    );

    await user.type(screen.getByLabelText('Add your own'), 'Rust');
    await user.click(screen.getByRole('button', { name: 'Add skill' }));
    expect(submit).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(submit).toHaveBeenCalledTimes(1);
  });
});
