export const userSummarySelect = {
  id: true,
  name: true,
  college: true,
  branch: true,
  bio: true,
  skills: true,
  experience: true,
  isAvailable: true,
  hasAvatar: true,
  role: true,
  updatedAt: true,
} as const;

export const userDetailSelect = {
  ...userSummarySelect,
  email: true,
  githubUrl: true,
  linkedinUrl: true,
  portfolioUrl: true,
  createdAt: true,
} as const;

export const hackathonSummarySelect = {
  id: true,
  title: true,
  organizer: true,
  description: true,
  date: true,
  endDate: true,
  registrationDeadline: true,
  location: true,
  city: true,
  mode: true,
  prizePool: true,
  minTeamSize: true,
  maxTeamSize: true,
  websiteUrl: true,
  registrationLink: true,
  tags: true,
  isActive: true,
  source: true,
  sourceUrl: true,
  isExternal: true,
  isEditedByAdmin: true,
} as const;

export const publicHackathonSelect = {
  id: true,
  title: true,
  date: true,
  registrationDeadline: true,
  location: true,
  tags: true,
} as const;

export const teamInclude = {
  leader: { select: userSummarySelect },
  members: { select: { user: { select: userSummarySelect } } },
  hackathon: { select: { id: true, title: true, date: true } },
} as const;

export const teamSummaryInclude = {
  leader: { select: userSummarySelect },
  members: { select: { userId: true } },
  hackathon: { select: { id: true, title: true, date: true } },
} as const;

export const requestInclude = {
  sender: { select: userSummarySelect },
  team: { select: teamSummaryInclude },
} as const;

export const chatMessageInclude = {
  sender: { select: userSummarySelect },
} as const;
