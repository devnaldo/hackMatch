import React, { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { processAvatarFile } from '../utils/avatarUtils';
import { toast } from '../store/toastStore';
import Avatar from '../components/Avatar';
import SkillSelector from '../components/SkillSelector';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

const ProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [bio, setBio] = useState('');
  const [experience, setExperience] = useState<(typeof LEVELS)[number]>('beginner');
  const [isAvailable, setIsAvailable] = useState(true);
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [pendingAvatar, setPendingAvatar] = useState<string | null | undefined>(undefined);
  const [avatarError, setAvatarError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setCollege(user.college);
    setBranch(user.branch || '');
    setBio(user.bio || '');
    setExperience(user.experience);
    setIsAvailable(user.isAvailable);
    setGithubUrl(user.githubUrl || '');
    setLinkedinUrl(user.linkedinUrl || '');
    setPortfolioUrl(user.portfolioUrl || '');
    setSkills(user.skills);
    setPendingAvatar(undefined);
  }, [user]);

  if (!user) return null;

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAvatarError('');
    try {
      const dataUrl = await processAvatarFile(file);
      setPendingAvatar(dataUrl);
    } catch (uploadError) {
      setAvatarError(uploadError instanceof Error ? uploadError.message : 'Could not process that image.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (college.trim().length < 2) {
      setError('College is required.');
      return;
    }

    setSaving(true);
    const payload: Parameters<typeof updateProfile>[0] = {
      name: name.trim(),
      college: college.trim(),
      branch: branch.trim(),
      bio: bio.trim(),
      experience,
      isAvailable,
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      portfolioUrl: portfolioUrl.trim(),
      skills,
    };

    if (pendingAvatar !== undefined) {
      payload.avatar = pendingAvatar;
    }

    const updated = await updateProfile(payload);
    setSaving(false);

    if (updated) {
      setPendingAvatar(undefined);
      toast('Profile saved.', 'success');
    } else {
      setError(useAuthStore.getState().error || 'Could not save your profile.');
    }
  };

  const previewUser = pendingAvatar !== undefined ? { ...user, hasAvatar: false } : user;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">Your profile</h1>
      <p className="mt-1 text-sm text-muted">This is what teammates see when they search for you.</p>

      {error && (
        <p id="profile-error" role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate>
        <section className="card p-6" aria-labelledby="profile-picture">
          <h2 id="profile-picture" className="text-sm font-semibold text-fg">
            Profile picture
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {pendingAvatar ? (
              <img
                src={pendingAvatar}
                alt="Avatar preview"
                width={96}
                height={96}
                className="h-24 w-24 rounded-full object-cover"
              />
            ) : (
              <Avatar user={previewUser} size={96} />
            )}
            <div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary">
                  Upload picture
                </button>
                {(pendingAvatar !== null && pendingAvatar !== undefined) || user.hasAvatar ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAvatar(null);
                      setAvatarError('');
                    }}
                    className="text-sm font-medium text-danger hover:underline"
                  >
                    Remove picture
                  </button>
                ) : null}
              </div>
              <p className="mt-2 text-xs text-muted">PNG, JPG, or WEBP. Resized to 256×256 and stored under 150 KB.</p>
              {avatarError && (
                <p role="alert" className="mt-1 text-sm text-danger">
                  {avatarError}
                </p>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFile}
              className="hidden"
            />
          </div>
        </section>

        <section className="card space-y-5 p-6" aria-labelledby="profile-details">
          <h2 id="profile-details" className="text-sm font-semibold text-fg">
            Details
          </h2>

          <div>
            <label htmlFor="profile-name" className="label">
              Full name
            </label>
            <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} className="input" aria-invalid={error.includes('Name')} aria-describedby={error.includes('Name') ? 'profile-error' : undefined} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-college" className="label">
                College
              </label>
              <input
                id="profile-college"
                aria-invalid={error.includes('College')}
                aria-describedby={error.includes('College') ? 'profile-error' : undefined}
                value={college}
                onChange={(event) => setCollege(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="profile-branch" className="label">
                Branch or field
              </label>
              <input
                id="profile-branch"
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="label">
              Bio
            </label>
            <textarea
              id="profile-bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={500}
              className="input"
              placeholder="What do you like building?"
            />
          </div>

          <div>
            <p className="label">Experience</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-line p-1">
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setExperience(level)}
                  className={`rounded-lg py-1.5 text-sm capitalize ${
                    experience === level ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-subtle hover:text-fg'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-fg">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(event) => setIsAvailable(event.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Available to join a team
          </label>
        </section>

        <section className="card space-y-5 p-6" aria-labelledby="profile-skills">
          <h2 id="profile-skills" className="text-sm font-semibold text-fg">
            Skills
          </h2>
          <SkillSelector selectedSkills={skills} onChange={setSkills} />
        </section>

        <section className="card space-y-4 p-6" aria-labelledby="profile-links">
          <h2 id="profile-links" className="text-sm font-semibold text-fg">
            Links
          </h2>
          <div>
            <label htmlFor="profile-github" className="label">
              GitHub
            </label>
            <input
              id="profile-github"
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              className="input"
              placeholder="https://github.com/you"
            />
          </div>
          <div>
            <label htmlFor="profile-linkedin" className="label">
              LinkedIn
            </label>
            <input
              id="profile-linkedin"
              value={linkedinUrl}
              onChange={(event) => setLinkedinUrl(event.target.value)}
              className="input"
              placeholder="https://linkedin.com/in/you"
            />
          </div>
          <div>
            <label htmlFor="profile-portfolio" className="label">
              Portfolio
            </label>
            <input
              id="profile-portfolio"
              value={portfolioUrl}
              onChange={(event) => setPortfolioUrl(event.target.value)}
              className="input"
              placeholder="https://your-site.dev"
            />
          </div>
        </section>

        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;
