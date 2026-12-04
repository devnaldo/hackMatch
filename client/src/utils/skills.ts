export const MAX_SKILLS = 15;
export const MAX_SKILL_LENGTH = 30;
const SKILL_PATTERN = /^[\p{L}\p{N} +#.-]+$/u;

export interface NormalizedSkill {
  skill: string;
  error?: string;
}

/**
 * Trim, collapse whitespace, and enforce the same rules as the API so custom
 * skills behave identically in the profile editor and team forms.
 */
export function normalizeSkill(raw: string): NormalizedSkill {
  const skill = raw.trim().replace(/\s+/g, ' ');
  if (!skill) return { skill: '', error: 'Type a skill first.' };
  if (skill.length > MAX_SKILL_LENGTH) {
    return { skill: '', error: `Skills can be at most ${MAX_SKILL_LENGTH} characters.` };
  }
  if (!SKILL_PATTERN.test(skill)) {
    return { skill: '', error: 'Use letters, numbers, spaces, and + # . - only.' };
  }
  return { skill };
}

export function normalizeSkillList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const skills: string[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const { skill, error } = normalizeSkill(raw);
    if (error || !skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
    if (skills.length >= MAX_SKILLS) break;
  }
  return skills;
}

export function isDuplicateSkill(selected: string[], candidate: string): boolean {
  const key = candidate.toLowerCase();
  return selected.some((skill) => skill.toLowerCase() === key);
}
