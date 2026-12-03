import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { HackathonSummary } from '../types';
import { errorMessage } from '../utils/format';
import { toast } from '../store/toastStore';
import SkillSelector from '../components/SkillSelector';

const CreateTeamPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');
  const [maxSize, setMaxSize] = useState(4);
  const [hackathonId, setHackathonId] = useState(searchParams.get('hackathonId') || '');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await api.get('/hackathons', {
          params: { upcoming: 'true', limit: 100 },
          cacheTtl: 60000,
        });
        if (!cancelled) setHackathons(response.data.data.hackathons);
      } catch {
        if (!cancelled) setHackathons([]);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (teamName.trim().length < 3) errors.teamName = 'Team name must be at least 3 characters.';
    if (description.trim().length < 10) errors.description = 'Description must be at least 10 characters.';
    if (maxSize < 2 || maxSize > 8) errors.maxSize = 'Team size must be between 2 and 8.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await api.post('/teams', {
        teamName: teamName.trim(),
        description: description.trim(),
        maxSize,
        hackathonId: hackathonId || null,
        requiredSkills,
      });
      toast('Team created.', 'success');
      navigate(`/teams/${response.data.data._id}`);
    } catch (submitError) {
      setError(errorMessage(submitError, 'Could not create that team.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/teams" className="text-sm text-muted hover:text-fg">
        Back to teams
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-fg">Host a team</h1>
      <p className="mt-1 text-sm text-muted">Set the roster size and the skills you still need.</p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="team-name" className="label">
            Team name
          </label>
          <input
            id="team-name"
            aria-invalid={Boolean(fieldErrors.teamName)}
            aria-describedby={fieldErrors.teamName ? 'team-name-error' : undefined}
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            className="input"
            placeholder="Neural Sync"
          />
          {fieldErrors.teamName && <p id="team-name-error" className="mt-1 text-sm text-danger">{fieldErrors.teamName}</p>}
        </div>

        <div>
          <label htmlFor="team-description" className="label">
            Description
          </label>
          <textarea
            id="team-description"
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={fieldErrors.description ? 'team-description-error' : undefined}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={600}
            className="input"
            placeholder="What are you building, and who do you need?"
          />
          {fieldErrors.description && <p id="team-description-error" className="mt-1 text-sm text-danger">{fieldErrors.description}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="team-size" className="label">
              Team size
            </label>
            <input
              id="team-size"
              aria-invalid={Boolean(fieldErrors.maxSize)}
              aria-describedby={fieldErrors.maxSize ? 'team-size-error' : undefined}
              type="number"
              min={2}
              max={8}
              value={maxSize}
              onChange={(event) => setMaxSize(Number(event.target.value))}
              className="input"
            />
            {fieldErrors.maxSize && <p id="team-size-error" className="mt-1 text-sm text-danger">{fieldErrors.maxSize}</p>}
          </div>

          <div>
            <label htmlFor="team-hackathon" className="label">
              Hackathon (optional)
            </label>
            <select
              id="team-hackathon"
              value={hackathonId}
              onChange={(event) => setHackathonId(event.target.value)}
              className="input"
            >
              <option value="">No hackathon yet</option>
              {hackathons.map((hackathon) => (
                <option key={hackathon._id} value={hackathon._id}>
                  {hackathon.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <p className="label">Skills wanted</p>
          <SkillSelector selectedSkills={requiredSkills} onChange={setRequiredSkills} />
        </div>

        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? 'Creating team…' : 'Create team'}
        </button>
      </form>
    </div>
  );
};

export default CreateTeamPage;
