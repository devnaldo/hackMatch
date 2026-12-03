import { z } from 'zod';

const urlOrEmpty = z
  .string()
  .max(300)
  .refine((value) => value === '' || /^https?:\/\/.+/i.test(value), 'Must be a valid http(s) URL.')
  .optional();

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

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(72),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  college: z.string().trim().min(2).max(120).optional(),
  branch: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  profilePicture: z.string().max(400).optional(),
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
  experience: z.string().max(20).optional(),
  available: z.string().optional(),
  mode: z.string().max(20).optional(),
  tag: z.string().max(40).optional(),
  upcoming: z.string().optional(),
  hackathonId: z.string().uuid().optional(),
  status: z.enum(['open', 'full', 'closed']).optional(),
});

export const createTeamSchema = z.object({
  teamName: z.string().trim().min(3, 'Team name must be at least 3 characters.').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(1000),
  requiredSkills: z.array(z.string().max(40)).max(20).optional(),
  maxSize: z.coerce.number().int().min(2).max(8).optional(),
  hackathonId: z.string().uuid().nullable().optional(),
  projectIdea: z.string().max(1000).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
});

export const updateTeamSchema = z.object({
  teamName: z.string().trim().min(3).max(60).optional(),
  description: z.string().trim().min(10).max(1000).optional(),
  requiredSkills: z.array(z.string().max(40)).max(20).optional(),
  maxSize: z.coerce.number().int().min(2).max(8).optional(),
  status: z.enum(['open', 'full', 'closed']).optional(),
  projectIdea: z.string().max(1000).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
});

export const createRequestSchema = z.object({
  type: z.enum(['join_request', 'invitation']),
  receiverId: z.string().uuid('A valid receiver is required.'),
  teamId: z.string().uuid('A valid team is required.'),
  message: z.string().max(500).optional(),
});

export const respondRequestSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

export const sendMessageSchema = z.object({
  teamId: z.string().uuid(),
  content: z.string().trim().min(1, 'Message cannot be empty.').max(2000),
  type: z.enum(['text', 'link', 'system']).optional(),
});

export const createIdeaSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  domain: z.enum(['AI', 'Web', 'Blockchain', 'Healthcare', 'Education', 'Finance', 'Other']),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  tags: z.array(z.string().max(40)).max(20).optional(),
});

export const adminUsersQuery = z.object({
  search: z.string().max(120).optional(),
  role: z.enum(['user', 'admin']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const idParam = z.object({ id: z.string().uuid('Invalid id.') });
export const teamIdParam = z.object({ id: z.string().uuid('Invalid team id.') });
export const teamMemberParams = z.object({
  id: z.string().uuid('Invalid team id.'),
  userId: z.string().uuid('Invalid user id.'),
});
export const teamIdOnlyParam = z.object({ teamId: z.string().uuid('Invalid team id.') });
export const sinceQuery = z.object({
  since: z.string().datetime().optional(),
});
