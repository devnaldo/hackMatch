export function parseJsonArray(jsonString: string | null | undefined): string[] {
  if (!jsonString) return [];
  try {
    const parsed = JSON.parse(jsonString);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface UserSummary {
  _id: string;
  id: string;
  name: string;
  college: string;
  branch: string;
  bio: string;
  skills: string[];
  experience: string;
  isAvailable: boolean;
  hasAvatar: boolean;
  role: string;
  updatedAt?: string;
}

export function formatUserSummary(user: any): UserSummary | null {
  if (!user) return null;
  return {
    _id: user.id,
    id: user.id,
    name: user.name,
    college: user.college,
    branch: user.branch || '',
    bio: user.bio || '',
    skills: parseJsonArray(user.skills),
    experience: user.experience,
    isAvailable: user.isAvailable,
    hasAvatar: Boolean(user.hasAvatar),
    role: user.role || 'user',
    updatedAt: user.updatedAt?.toISOString(),
  };
}

export function formatUserDetail(user: any, self = false, isFollowing = false) {
  const summary = formatUserSummary(user);
  if (!summary) return null;
  return {
    ...summary,
    email: self ? user.email : undefined,
    githubUrl: user.githubUrl || '',
    linkedinUrl: user.linkedinUrl || '',
    portfolioUrl: user.portfolioUrl || '',
    followerCount: user._count?.followers ?? 0,
    followingCount: user._count?.following ?? 0,
    isFollowing,
    createdAt: user.createdAt?.toISOString(),
  };
}

export function formatHackathonSummary(hackathon: any) {
  if (!hackathon) return null;
  return {
    _id: hackathon.id,
    id: hackathon.id,
    title: hackathon.title,
    organizer: hackathon.organizer,
    description: hackathon.description,
    date: hackathon.date,
    endDate: hackathon.endDate || '',
    registrationDeadline: hackathon.registrationDeadline,
    location: hackathon.location,
    city: hackathon.city || '',
    mode: hackathon.mode,
    prizePool: hackathon.prizePool,
    websiteUrl: hackathon.websiteUrl || '',
    registrationLink: hackathon.registrationLink || '',
    teamSize: {
      min: hackathon.minTeamSize,
      max: hackathon.maxTeamSize,
    },
    tags: parseJsonArray(hackathon.tags),
    isActive: hackathon.isActive,
    source: hackathon.source || '',
    sourceUrl: hackathon.sourceUrl || '',
    isExternal: Boolean(hackathon.isExternal),
    isEditedByAdmin: Boolean(hackathon.isEditedByAdmin),
  };
}

export function formatHackathonDetail(hackathon: any) {
  const summary = formatHackathonSummary(hackathon);
  if (!summary) return null;
  return {
    ...summary,
    rules: hackathon.rules || '',
    createdAt: hackathon.createdAt?.toISOString(),
    updatedAt: hackathon.updatedAt?.toISOString(),
  };
}

export function formatNotification(notification: any) {
  if (!notification) return null;
  return {
    _id: notification.id,
    id: notification.id,
    text: notification.text,
    type: notification.type,
    link: notification.link || '',
    groupKey: notification.groupKey || '',
    count: notification.count ?? 1,
    isRead: notification.isRead,
    createdAt: notification.createdAt?.toISOString(),
    updatedAt: notification.updatedAt?.toISOString(),
  };
}

export function formatChatMessage(message: any) {
  if (!message) return null;
  return {
    _id: message.id,
    id: message.id,
    teamId: message.teamId,
    sender: message.sender ? formatUserSummary(message.sender) : null,
    content: message.content,
    type: message.type,
    createdAt: message.createdAt?.toISOString(),
  };
}

export function formatTeamSummary(team: any) {
  if (!team) return null;
  return {
    _id: team.id,
    id: team.id,
    teamName: team.teamName,
    description: team.description,
    leader: team.leader ? formatUserSummary(team.leader) : null,
    memberCount: team.members ? team.members.length : team._count?.members ?? 0,
    maxSize: team.maxSize,
    requiredSkills: parseJsonArray(team.requiredSkills),
    hackathon: team.hackathon
      ? {
          _id: team.hackathon.id,
          id: team.hackathon.id,
          title: team.hackathon.title,
          date: team.hackathon.date,
        }
      : null,
    status: team.status,
    tags: parseJsonArray(team.tags),
    createdAt: team.createdAt?.toISOString(),
    updatedAt: team.updatedAt?.toISOString(),
  };
}

export function formatTeamDetail(team: any) {
  const summary = formatTeamSummary(team);
  if (!summary) return null;
  return {
    ...summary,
    members: team.members ? team.members.map((member: any) => formatUserSummary(member.user)) : [],
  };
}

export function formatTeamRequest(request: any) {
  if (!request) return null;
  return {
    _id: request.id,
    id: request.id,
    type: request.type,
    sender: request.sender ? formatUserSummary(request.sender) : null,
    receiverId: request.receiverId,
    team: request.team ? formatTeamSummary(request.team) : null,
    status: request.status,
    message: request.message || '',
    createdAt: request.createdAt?.toISOString(),
  };
}
