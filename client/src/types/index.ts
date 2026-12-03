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
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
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
  registrationDeadline: string;
  location: string;
  mode: 'online' | 'offline' | 'hybrid';
  prizePool: string;
  teamSize: { min: number; max: number };
  tags: string[];
  isActive: boolean;
}

export type PublicHackathon = Pick<
  HackathonSummary,
  '_id' | 'title' | 'date' | 'registrationDeadline' | 'location' | 'tags'
>;

export interface Hackathon extends HackathonSummary {
  registrationLink?: string;
  rules?: string;
  createdAt?: string;
  updatedAt?: string;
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
