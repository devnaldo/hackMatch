import React, { useState } from 'react';
import { X } from 'lucide-react';
import { isDuplicateSkill, MAX_SKILLS, MAX_SKILL_LENGTH, normalizeSkill } from '../utils/skills';

interface SkillSelectorProps {
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
}

const SKILL_GROUPS = [
  {
    name: 'Frontend',
    skills: ['React', 'Vue', 'Angular', 'HTML CSS', 'TypeScript', 'JavaScript'],
  },
  {
    name: 'Backend',
    skills: ['Node.js', 'Python', 'Java', 'Go', 'Django', 'Express'],
  },
  {
    name: 'Mobile',
    skills: ['React Native', 'Flutter', 'Android', 'iOS Swift'],
  },
  {
    name: 'Data and AI',
    skills: ['Machine Learning', 'Deep Learning', 'Data Analysis', 'TensorFlow', 'PyTorch'],
  },
  {
    name: 'Other',
    skills: ['Blockchain', 'AWS', 'DevOps', 'Cybersecurity', 'UI Design'],
  },
  {
    name: 'Product',
    skills: ['Product Management', 'Marketing', 'Presentation', 'Graphic Design', 'Video Editing'],
  },
];

const SkillSelector: React.FC<SkillSelectorProps> = ({ selectedSkills, onChange }) => {
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  const toggleSkill = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      onChange(selectedSkills.filter((item) => item !== skill));
    } else if (selectedSkills.length >= MAX_SKILLS) {
      setError(`You can add up to ${MAX_SKILLS} skills.`);
    } else {
      onChange([...selectedSkills, skill]);
      setError('');
    }
  };

  const addCustom = () => {
    const result = normalizeSkill(custom);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (isDuplicateSkill(selectedSkills, result.skill)) {
      setError('That skill is already selected.');
      return;
    }
    if (selectedSkills.length >= MAX_SKILLS) {
      setError(`You can add up to ${MAX_SKILLS} skills.`);
      return;
    }
    onChange([...selectedSkills, result.skill]);
    setCustom('');
    setError('');
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="label mb-0">Selected skills</p>
          <span className="font-mono text-xs text-muted">
            {selectedSkills.length}/{MAX_SKILLS}
          </span>
        </div>
        {selectedSkills.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Pick a few skills teammates can search for.</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedSkills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent-soft px-2.5 py-1 text-sm text-accent-text"
              >
                {skill}
                <X size={12} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-line p-3">
        <label htmlFor="custom-skill" className="label">
          Add your own
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="custom-skill"
            value={custom}
            onChange={(event) => {
              setCustom(event.target.value);
              if (error) setError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addCustom();
              }
            }}
            maxLength={MAX_SKILL_LENGTH}
            className="input flex-1"
            placeholder="e.g. Rust, Figma, Public Speaking"
          />
          <button type="button" onClick={addCustom} className="btn btn-secondary">
            Add skill
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
        <p className="mt-2 text-xs text-muted">
          Up to {MAX_SKILLS} skills, {MAX_SKILL_LENGTH} characters each. Letters, numbers, spaces, and + # . - only.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {SKILL_GROUPS.map((group) => (
          <div key={group.name} className="rounded-lg border border-line p-3">
            <p className="label">{group.name}</p>
            <div className="flex flex-wrap gap-1.5">
              {group.skills.map((skill) => {
                const selected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkill(skill)}
                    className={`rounded-lg border px-2.5 py-1 text-sm transition-colors ${
                      selected
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line text-muted hover:bg-subtle hover:text-fg'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkillSelector;
