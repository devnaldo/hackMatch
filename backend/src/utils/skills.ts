const SKILL_PATTERN = /^[\p{L}\p{N} +#.-]+$/u;

export const MAX_SKILLS = 15;
export const MAX_SKILL_LENGTH = 30;

export interface NormalizedSkills {
  skills: string[];
  error?: string;
}

/**
 * Trim, collapse whitespace, enforce the shared character set, and merge
 * case-insensitive duplicates while keeping the first spelling.
 */
export function normalizeSkills(input: unknown): NormalizedSkills {
  if (input === undefined || input === null) return { skills: [] };
  if (!Array.isArray(input)) return { skills: [], error: 'Skills must be a list.' };

  const skills: string[] = [];
  const seen = new Set<string>();

  for (const raw of input) {
    if (typeof raw !== 'string') return { skills: [], error: 'Each skill must be text.' };
    const skill = raw.trim().replace(/\s+/g, ' ');
    if (!skill) continue;
    if (skill.length > MAX_SKILL_LENGTH) {
      return { skills: [], error: `Each skill must be ${MAX_SKILL_LENGTH} characters or fewer.` };
    }
    if (!SKILL_PATTERN.test(skill)) {
      return { skills: [], error: 'Skills can use letters, numbers, spaces, and + # . - only.' };
    }
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
  }

  if (skills.length > MAX_SKILLS) {
    return { skills: [], error: `Add up to ${MAX_SKILLS} skills.` };
  }

  return { skills };
}

export function normalizeSkillList(input: unknown): string[] {
  return normalizeSkills(input).skills;
}
