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

const skillValue = z
  .string()
  .trim()
  .max(30, 'Each skill must be 30 characters or fewer.')
  .regex(/^[\p{L}\p{N} +#.-]+$/u, 'Skills can use letters, numbers, spaces, and + # . - only.');

const skillList = z.array(skillValue).max(15, 'Add up to 15 skills.');

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD date format.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().toLowerCase().email('A valid email is required.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
  college: z.string().trim().min(2, 'College is required.').max(120),
  branch: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  skills: skillList.optional(),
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
  skills: skillList.optional(),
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
  following: z.string().optional(),
  mode: z.enum(['online', 'offline', 'hybrid']).optional(),
  city: z.string().max(80).optional(),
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
  requiredSkills: skillList.optional(),
  maxSize: z.coerce.number().int().min(2).max(8).optional(),
  hackathonId: z.string().uuid().nullable().optional(),
});

export const updateTeamSchema = z.object({
  teamName: z.string().trim().min(3).max(60).optional(),
  description: z.string().trim().min(10).max(600).optional(),
  requiredSkills: skillList.optional(),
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

export const notificationListQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const chatHistoryQuery = z.object({
  before: z.string().uuid('Invalid message id.').optional(),
  limit: z.coerce.number().int().min(1).max(50).default(50),
});

export const followListQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const adminHackathonBase = z.object({
  title: z.string().trim().min(2, 'Name is required.').max(140),
  description: z.string().trim().min(10, 'Description is required.').max(2000),
  date: isoDate,
  endDate: z.string().trim().optional().or(z.literal('')),
  registrationDeadline: isoDate,
  mode: z.enum(['online', 'offline', 'hybrid']),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  websiteUrl: z.string().trim().url('Use a valid website URL.').max(300).optional().or(z.literal('')),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).optional(),
  prizePool: z.string().trim().max(80).optional(),
  organizer: z.string().trim().max(120).optional(),
  location: z.string().trim().max(160).optional(),
  registrationLink: urlOrEmpty,
  rules: z.string().max(1000).optional(),
  minTeamSize: z.coerce.number().int().min(1).max(20).optional(),
  maxTeamSize: z.coerce.number().int().min(1).max(20).optional(),
  isActive: z.boolean().optional(),
});

const teamSizeOrder = (value: { minTeamSize?: number; maxTeamSize?: number }) =>
  !value.minTeamSize || !value.maxTeamSize || value.maxTeamSize >= value.minTeamSize;

export const adminHackathonSchema = adminHackathonBase.refine(teamSizeOrder, {
  message: 'Maximum team size must be at least the minimum.',
  path: ['maxTeamSize'],
});

export const adminHackathonUpdateSchema = adminHackathonBase.partial().refine(teamSizeOrder, {
  message: 'Maximum team size must be at least the minimum.',
  path: ['maxTeamSize'],
});
