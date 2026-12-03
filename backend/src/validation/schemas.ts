import { z } from 'zod';
import { isValidAvatarDataUrl } from '../utils/avatar';

const urlOrEmpty = z
  .string()
  .max(300)
  .refine((value) => value === '' || /^https?:\/\/.+/i.test(value), 'Must be a valid http(s) URL.')
  .optional();

const avatarValue = z
  .union([z.string(), z.null()])
  .refine((value) => value === null || value === '' || isValidAvatarDataUrl(value), {
    message: 'Avatar must be a WEBP image under 150 KB.',
  });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().toLowerCase().email('A valid email is required.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
  college: z.string().trim().min(2, 'College is required.').max(120),
  branch: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  skills: z.array(z.string().max(40)).max(30).optional(),
  experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  githubUrl: urlOrEmpty,
  linkedinUrl: urlOrEmpty,
  portfolioUrl: urlOrEmpty,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  college: z.string().trim().min(2).max(120).optional(),
  branch: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  avatar: avatarValue.optional(),
  skills: z.array(z.string().max(40)).max(30).optional(),
  experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  githubUrl: urlOrEmpty,
  linkedinUrl: urlOrEmpty,
  portfolioUrl: urlOrEmpty,
  isAvailable: z.boolean().optional(),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().max(120).optional(),
  skill: z.string().max(40).optional(),
  experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  available: z.string().optional(),
  mode: z.enum(['online', 'offline', 'hybrid']).optional(),
  tag: z.string().max(40).optional(),
  upcoming: z.string().optional(),
  hackathonId: z.string().uuid().optional(),
  memberId: z.string().uuid().optional(),
  status: z.enum(['open', 'full', 'closed']).optional(),
});

export const publicHackathonQuery = z.object({
  limit: z.coerce.number().int().min(1).max(6).default(3),
});

export const createTeamSchema = z.object({
  teamName: z.string().trim().min(3, 'Team name must be at least 3 characters.').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(600),
  requiredSkills: z.array(z.string().max(40)).max(20).optional(),
  maxSize: z.coerce.number().int().min(2).max(8).optional(),
  hackathonId: z.string().uuid().nullable().optional(),
});

export const updateTeamSchema = z.object({
  teamName: z.string().trim().min(3).max(60).optional(),
  description: z.string().trim().min(10).max(600).optional(),
  requiredSkills: z.array(z.string().max(40)).max(20).optional(),
  maxSize: z.coerce.number().int().min(2).max(8).optional(),
  status: z.enum(['open', 'full', 'closed']).optional(),
  hackathonId: z.string().uuid().nullable().optional(),
});

export const createRequestSchema = z.object({
  teamId: z.string().uuid('A valid team is required.'),
  message: z.string().max(300).optional(),
});

export const listRequestsQuery = z.object({
  direction: z.enum(['received', 'sent', 'all']).default('all'),
  status: z.enum(['pending', 'accepted', 'rejected']).optional(),
});

export const respondRequestSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

export const idParam = z.object({ id: z.string().uuid('Invalid id.') });
export const teamIdOnlyParam = z.object({ teamId: z.string().uuid('Invalid team id.') });
