import React from 'react';
import { X } from 'lucide-react';

interface SkillSelectorProps {
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
}

const SKILL_GROUPS = [
  {
    name: 'Frontend',
    skills: ['React', 'Vue', 'Angular', 'HTML/CSS', 'TypeScript', 'JavaScript'],
  },
  {
    name: 'Backend',
    skills: ['Node.js', 'Python', 'Java', 'Go', 'Django', 'Express'],
  },
  {
    name: 'Mobile',
    skills: ['React Native', 'Flutter', 'Android', 'iOS/Swift'],
  },
  {
    name: 'Data and AI',
    skills: ['Machine Learning', 'Deep Learning', 'Data Analysis', 'TensorFlow', 'PyTorch'],
  },
  {
    name: 'Other',
    skills: ['Blockchain', 'Cloud (AWS/GCP/Azure)', 'DevOps', 'Cybersecurity', 'UI/UX Design'],
  },
  {
    name: 'Product',
    skills: ['Product Management', 'Marketing', 'Presentation', 'Graphic Design', 'Video Editing'],
  },
];

const SkillSelector: React.FC<SkillSelectorProps> = ({ selectedSkills, onChange }) => {
  const toggleSkill = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      onChange(selectedSkills.filter((item) => item !== skill));
    } else {
      onChange([...selectedSkills, skill]);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Selected skills</p>
        {selectedSkills.length === 0 ? (
          <p className="text-sm text-muted">Pick a few skills teammates can search for.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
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
