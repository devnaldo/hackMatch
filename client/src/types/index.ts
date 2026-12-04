export type UserRole = 'user' | 'admin';

export interface User {
  _id: string;
  id: string;
  name: string;
  email?: string;
  college: string;
  branch: string;
  bio: string;
  skills: string[];
  experience: 'beginner' | 'intermediate' | 'advanced';
  isAvailable: boolean;
  hasAvatar: boolean;
  role?: UserRole;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  followerCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
  updatedAt?: string;
  createdAt?: string;
}

export interface HackathonSummary {
  _id: string;
  id: string;
  title: string;
  organizer: string;
  description: string;
  date: string;
  endDate?: string;
  registrationDeadline: string;
  location: string;
  city?: string;
  mode: 'online' | 'offline' | 'hybrid';
  prizePool: string;
  teamSize: { min: number; max: number };
  websiteUrl?: string;
  registrationLink?: string;
  tags: string[];
  isActive: boolean;
  source?: string;
  sourceUrl?: string;
  isExternal?: boolean;
  isEditedByAdmin?: boolean;
}

export type PublicHackathon = Pick<
  HackathonSummary,
  '_id' | 'title' | 'date' | 'registrationDeadline' | 'location' | 'tags'
>;

export interface Hackathon extends HackathonSummary {
  rules?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationItem {
  _id: string;
  id: string;
  text: string;
  type: string;
  link: string;
  groupKey: string;
  count: number;
  isRead: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  _id: string;
  id: string;
  teamId: string;
  sender: User | null;
  content: string;
  type: string;
  createdAt?: string;
}

export interface HackathonNewsItem {
  title: string;
  url: string;
  publishedAt: string;
  source: string;
}

export interface AuditLogEntry {
  _id: string;
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: string | null;
  actor?: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface TeamSummary {
  _id: string;
  id: string;
  teamName: string;
  description: string;
  leader: User | null;
  memberCount: number;
  maxSize: number;
  requiredSkills: string[];
  hackathon: { _id: string; id: string; title: string; date: string } | null;
  status: 'open' | 'full' | 'closed';
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Team extends TeamSummary {
  members: User[];
}

export interface TeamRequest {
  _id: string;
  id: string;
  type: 'join_request';
  sender: User | null;
  receiverId: string;
  team: TeamSummary | null;
  status: 'pending' | 'accepted' | 'rejected';
  message: string;
  createdAt?: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
}
