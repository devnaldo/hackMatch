import 'dotenv/config';
import bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../src/config/db';

export const DEMO_EMAIL_DOMAIN = '@demo.hackmatch.dev';
export const DEMO_PASSWORD_MIN_LENGTH = 12;
export const DEMO_HACKATHON_SOURCE = 'demo-seed';

type DemoEnv = Record<string, string | undefined>;
type DemoLogger = Pick<Console, 'log'>;

interface DemoUserDefinition {
  name: string;
  email: string;
  college: string;
  branch: string;
  city: string;
  bio: string;
  skills: string[];
  experience: 'beginner' | 'intermediate' | 'advanced';
}

interface DemoTeamDefinition {
  teamName: string;
  leaderEmail: string;
  memberEmails: string[];
  description: string;
  requiredSkills: string[];
  maxSize: number;
  status: 'open' | 'full';
  projectIdea: string;
  tags: string[];
}

interface DemoRequestDefinition {
  senderEmail: string;
  teamName: string;
  message: string;
}

interface DemoFollowDefinition {
  followerEmail: string;
  followingEmail: string;
}

interface DemoMessageDefinition {
  teamName: string;
  senderEmail: string;
  content: string;
  minutesAgo: number;
}

interface SampleHackathonDefinition {
  source: string;
  externalId: string;
  title: string;
  organizer: string;
  description: string;
  offsetDays: number;
  mode: 'online' | 'offline' | 'hybrid';
  city: string;
  location: string;
  prizePool: string;
  minTeamSize: number;
  maxTeamSize: number;
  tags: string[];
  rules: string;
}

interface DemoSeedOptions {
  env?: DemoEnv;
  client?: PrismaClient;
  logger?: DemoLogger;
  now?: Date;
}

interface DemoPlan {
  usersToCreate: DemoUserDefinition[];
  hackathonsToCreate: SampleHackathonDefinition[];
  teamsToCreate: DemoTeamDefinition[];
  memberLinks: Array<{ teamName: string; userEmail: string }>;
  pendingRequests: DemoRequestDefinition[];
  acceptedRequests: DemoRequestDefinition[];
  follows: DemoFollowDefinition[];
  messages: DemoMessageDefinition[];
}

export class DemoSeedRefusalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DemoSeedRefusalError';
  }
}

const DEMO_USERS: DemoUserDefinition[] = [
  {
    name: 'Zoe Bennett',
    email: `zoe${DEMO_EMAIL_DOMAIN}`,
    college: 'University of Toronto',
    branch: 'Computer Science',
    city: 'Toronto, Canada',
    bio: 'Frontend engineer who enjoys data-heavy dashboards and fast prototypes.',
    skills: ['React', 'TypeScript', 'Data Visualization', 'Design Systems'],
    experience: 'intermediate',
  },
  {
    name: 'Diego Ramirez',
    email: `diego${DEMO_EMAIL_DOMAIN}`,
    college: 'Tecnológico de Monterrey',
    branch: 'Software Engineering',
    city: 'Mexico City, Mexico',
    bio: 'Backend developer focused on reliable APIs, testing, and developer tooling.',
    skills: ['Node.js', 'PostgreSQL', 'Docker', 'API Design'],
    experience: 'intermediate',
  },
  {
    name: 'Hana Sato',
    email: `hana${DEMO_EMAIL_DOMAIN}`,
    college: 'University of Tokyo',
    branch: 'Information Science',
    city: 'Tokyo, Japan',
    bio: 'Product-minded engineer who likes accessible interfaces and clear empty states.',
    skills: ['React', 'UI Design', 'Accessibility', 'Figma'],
    experience: 'beginner',
  },
  {
    name: "Liam O'Connor",
    email: `liam${DEMO_EMAIL_DOMAIN}`,
    college: 'Trinity College Dublin',
    branch: 'Computer Science',
    city: 'Dublin, Ireland',
    bio: 'Full-stack developer interested in open data and small useful tools.',
    skills: ['Python', 'Express', 'PostgreSQL', 'Open Data'],
    experience: 'intermediate',
  },
  {
    name: 'Nia Johnson',
    email: `nia${DEMO_EMAIL_DOMAIN}`,
    college: 'Georgia Institute of Technology',
    branch: 'Computer Engineering',
    city: 'Atlanta, United States',
    bio: 'Platform engineer who enjoys reliable deployments and calm incident response.',
    skills: ['Go', 'Kubernetes', 'AWS', 'Observability'],
    experience: 'advanced',
  },
  {
    name: 'Omar Haddad',
    email: `omar${DEMO_EMAIL_DOMAIN}`,
    college: 'American University of Sharjah',
    branch: 'Computer Science',
    city: 'Sharjah, United Arab Emirates',
    bio: 'Mobile developer building friendly tools for local communities.',
    skills: ['Flutter', 'Firebase', 'UI Design', 'Mobile Testing'],
    experience: 'intermediate',
  },
  {
    name: 'Lucia Rossi',
    email: `lucia${DEMO_EMAIL_DOMAIN}`,
    college: 'Politecnico di Milano',
    branch: 'Design and Engineering',
    city: 'Milan, Italy',
    bio: 'Designer and frontend developer pairing visual craft with accessible patterns.',
    skills: ['Figma', 'React', 'CSS Architecture', 'Prototyping'],
    experience: 'intermediate',
  },
  {
    name: 'Kwame Mensah',
    email: `kwame${DEMO_EMAIL_DOMAIN}`,
    college: 'University of Ghana',
    branch: 'Computer Science',
    city: 'Accra, Ghana',
    bio: 'Backend developer interested in payments, reliability, and clear documentation.',
    skills: ['Python', 'Django', 'PostgreSQL', 'Fintech'],
    experience: 'beginner',
  },
  {
    name: 'Ines Duarte',
    email: `ines${DEMO_EMAIL_DOMAIN}`,
    college: 'Instituto Superior Técnico',
    branch: 'Information Systems',
    city: 'Lisbon, Portugal',
    bio: 'Data engineer who likes clean pipelines, small dashboards, and good coffee.',
    skills: ['Python', 'SQL', 'Data Pipelines', 'Airflow'],
    experience: 'advanced',
  },
  {
    name: 'Arjun Patel',
    email: `arjun${DEMO_EMAIL_DOMAIN}`,
    college: 'Indian Institute of Science',
    branch: 'Computer Science',
    city: 'Bengaluru, India',
    bio: 'Machine learning engineer working on practical language and vision tools.',
    skills: ['Python', 'PyTorch', 'Machine Learning', 'Model Evaluation'],
    experience: 'advanced',
  },
  {
    name: 'Freya Larsen',
    email: `freya${DEMO_EMAIL_DOMAIN}`,
    college: 'University of Copenhagen',
    branch: 'Software Engineering',
    city: 'Copenhagen, Denmark',
    bio: 'Frontend developer who cares about responsive layouts and thoughtful motion.',
    skills: ['TypeScript', 'React', 'CSS Architecture', 'Testing Library'],
    experience: 'intermediate',
  },
  {
    name: 'Mateo Silva',
    email: `mateo${DEMO_EMAIL_DOMAIN}`,
    college: 'Universidade de São Paulo',
    branch: 'Computer Science',
    city: 'São Paulo, Brazil',
    bio: 'Full-stack developer exploring community platforms and inclusive onboarding.',
    skills: ['Node.js', 'React', 'MongoDB', 'Community Building'],
    experience: 'beginner',
  },
];

const DEMO_TEAMS: DemoTeamDefinition[] = [
  {
    teamName: 'Green Grid',
    leaderEmail: `zoe${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`zoe${DEMO_EMAIL_DOMAIN}`, `diego${DEMO_EMAIL_DOMAIN}`],
    description: 'A neighborhood dashboard that helps residents track local sustainability goals together.',
    requiredSkills: ['React', 'Data Visualization', 'PostgreSQL'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Make local climate progress visible and easy to act on.',
    tags: ['Sustainability', 'Civic Tech', 'Web'],
  },
  {
    teamName: 'Packet Pals',
    leaderEmail: `omar${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`omar${DEMO_EMAIL_DOMAIN}`, `liam${DEMO_EMAIL_DOMAIN}`],
    description: 'A mobile-first event guide for students who are new to hackathons.',
    requiredSkills: ['Flutter', 'Express', 'UI Design'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Help first-time attendees find sessions, teammates, and useful resources.',
    tags: ['Education', 'Mobile', 'Community'],
  },
  {
    teamName: 'Care Circle',
    leaderEmail: `nia${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`nia${DEMO_EMAIL_DOMAIN}`, `kwame${DEMO_EMAIL_DOMAIN}`],
    description: 'A calm care-coordination prototype for small clinics and community health teams.',
    requiredSkills: ['Python', 'PostgreSQL', 'Accessibility'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Reduce missed follow-ups with a simple shared care checklist.',
    tags: ['Healthcare', 'Accessibility', 'Backend'],
  },
  {
    teamName: 'Map Mates',
    leaderEmail: `arjun${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`arjun${DEMO_EMAIL_DOMAIN}`, `freya${DEMO_EMAIL_DOMAIN}`],
    description: 'An accessible route planner that highlights step-free paths and nearby services.',
    requiredSkills: ['TypeScript', 'React', 'Open Data'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Turn public maps into practical accessibility guidance.',
    tags: ['Accessibility', 'Maps', 'Web'],
  },
  {
    teamName: 'Build Bright',
    leaderEmail: `mateo${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`mateo${DEMO_EMAIL_DOMAIN}`, `lucia${DEMO_EMAIL_DOMAIN}`],
    description: 'A friendly onboarding kit that helps new contributors make their first pull request.',
    requiredSkills: ['React', 'Node.js', 'Design Systems'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Make open-source contribution feel welcoming and concrete.',
    tags: ['Open Source', 'Education', 'DevOps'],
  },
  {
    teamName: 'Data Ducks',
    leaderEmail: `hana${DEMO_EMAIL_DOMAIN}`,
    memberEmails: [`hana${DEMO_EMAIL_DOMAIN}`, `ines${DEMO_EMAIL_DOMAIN}`],
    description: 'A small analytics workspace for student clubs to understand event turnout.',
    requiredSkills: ['Python', 'SQL', 'Data Pipelines'],
    maxSize: 4,
    status: 'open',
    projectIdea: 'Give student organizers useful numbers without a heavy setup.',
    tags: ['Data Analysis', 'Education', 'Web'],
  },
];

const PENDING_REQUESTS: DemoRequestDefinition[] = [
  {
    senderEmail: `hana${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Green Grid',
    message: 'I can help with the interface and make the dashboard easy to scan.',
  },
  {
    senderEmail: `ines${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Packet Pals',
    message: 'I can prepare the event data and keep the pipeline reliable.',
  },
  {
    senderEmail: `diego${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Care Circle',
    message: 'I can build the API and add tests for the follow-up flow.',
  },
  {
    senderEmail: `mateo${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Map Mates',
    message: 'I can help with the frontend and contributor onboarding.',
  },
  {
    senderEmail: `freya${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Build Bright',
    message: 'I can polish the responsive layout and add component tests.',
  },
];

const ACCEPTED_REQUESTS: DemoRequestDefinition[] = [
  {
    senderEmail: `diego${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Green Grid',
    message: 'I would like to join and own the data layer.',
  },
  {
    senderEmail: `liam${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Packet Pals',
    message: 'I can build the API and document the setup.',
  },
  {
    senderEmail: `kwame${DEMO_EMAIL_DOMAIN}`,
    teamName: 'Care Circle',
    message: 'I can help with the backend and testing.',
  },
];

const FOLLOWS: DemoFollowDefinition[] = [
  { followerEmail: `zoe${DEMO_EMAIL_DOMAIN}`, followingEmail: `diego${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `zoe${DEMO_EMAIL_DOMAIN}`, followingEmail: `hana${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `diego${DEMO_EMAIL_DOMAIN}`, followingEmail: `zoe${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `diego${DEMO_EMAIL_DOMAIN}`, followingEmail: `nia${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `hana${DEMO_EMAIL_DOMAIN}`, followingEmail: `freya${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `liam${DEMO_EMAIL_DOMAIN}`, followingEmail: `omar${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `nia${DEMO_EMAIL_DOMAIN}`, followingEmail: `kwame${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `nia${DEMO_EMAIL_DOMAIN}`, followingEmail: `zoe${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `omar${DEMO_EMAIL_DOMAIN}`, followingEmail: `lucia${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `lucia${DEMO_EMAIL_DOMAIN}`, followingEmail: `mateo${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `kwame${DEMO_EMAIL_DOMAIN}`, followingEmail: `nia${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `ines${DEMO_EMAIL_DOMAIN}`, followingEmail: `arjun${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `arjun${DEMO_EMAIL_DOMAIN}`, followingEmail: `freya${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `freya${DEMO_EMAIL_DOMAIN}`, followingEmail: `hana${DEMO_EMAIL_DOMAIN}` },
  { followerEmail: `mateo${DEMO_EMAIL_DOMAIN}`, followingEmail: `zoe${DEMO_EMAIL_DOMAIN}` },
];

const MESSAGES: DemoMessageDefinition[] = [
  {
    teamName: 'Green Grid',
    senderEmail: `zoe${DEMO_EMAIL_DOMAIN}`,
    content: 'Morning! I sketched the dashboard layout last night.',
    minutesAgo: 150,
  },
  {
    teamName: 'Green Grid',
    senderEmail: `diego${DEMO_EMAIL_DOMAIN}`,
    content: 'Nice, I can wire the data layer this afternoon.',
    minutesAgo: 135,
  },
  {
    teamName: 'Green Grid',
    senderEmail: `zoe${DEMO_EMAIL_DOMAIN}`,
    content: 'Perfect, let us sync after lunch and review it together.',
    minutesAgo: 120,
  },
  {
    teamName: 'Care Circle',
    senderEmail: `nia${DEMO_EMAIL_DOMAIN}`,
    content: 'The prototype is coming together well.',
    minutesAgo: 95,
  },
  {
    teamName: 'Care Circle',
    senderEmail: `kwame${DEMO_EMAIL_DOMAIN}`,
    content: 'I will test the sign-up flow and share notes.',
    minutesAgo: 80,
  },
  {
    teamName: 'Care Circle',
    senderEmail: `nia${DEMO_EMAIL_DOMAIN}`,
    content: 'Great, I will polish the empty states today.',
    minutesAgo: 65,
  },
];

const SAMPLE_HACKATHONS: SampleHackathonDefinition[] = [
  {
    source: DEMO_HACKATHON_SOURCE,
    externalId: 'summit-city-build-weekend',
    title: 'Summit City Build Weekend',
    organizer: 'Summit City Labs',
    description: 'A two-day sprint for civic tools, local data, and approachable public services. Teams demo a working prototype and a short community impact plan.',
    offsetDays: 90,
    mode: 'offline',
    city: 'Denver, CO',
    location: 'Denver, CO',
    prizePool: '$20,000',
    minTeamSize: 2,
    maxTeamSize: 4,
    tags: ['Civic Tech', 'Web', 'Data Analysis'],
    rules: 'Use public or synthetic data. Projects must be built during the event.',
  },
  {
    source: DEMO_HACKATHON_SOURCE,
    externalId: 'opencloud-ai-sprint',
    title: 'OpenCloud AI Sprint',
    organizer: 'OpenCloud Collective',
    description: 'A focused online build for practical AI assistants, developer tools, and evaluation workflows. Teams ship a small demo and explain their model choices.',
    offsetDays: 150,
    mode: 'online',
    city: 'Online',
    location: 'Online',
    prizePool: '$25,000',
    minTeamSize: 2,
    maxTeamSize: 4,
    tags: ['AI', 'Developer Tools', 'Python'],
    rules: 'All datasets must be public, synthetic, or properly licensed.',
  },
  {
    source: DEMO_HACKATHON_SOURCE,
    externalId: 'harbor-health-hack',
    title: 'Harbor Health Hack',
    organizer: 'Harbor Health Network',
    description: 'A weekend challenge for care coordination, patient education, and accessible health tools. Teams work with mentors from clinical and design backgrounds.',
    offsetDays: 210,
    mode: 'hybrid',
    city: 'Boston, MA',
    location: 'Boston, MA',
    prizePool: '$18,000',
    minTeamSize: 2,
    maxTeamSize: 4,
    tags: ['Healthcare', 'Accessibility', 'Machine Learning'],
    rules: 'Do not use real patient data. Include an accessibility walkthrough in the demo.',
  },
];

export function assertDemoSeedConfirmed(env: DemoEnv = process.env): void {
  if (env.DEMO_SEED_CONFIRM !== 'yes') {
    throw new DemoSeedRefusalError(
      'Refusing to run: set DEMO_SEED_CONFIRM=yes to confirm this demo database change.'
    );
  }
}

export function getDemoSeedPassword(env: DemoEnv = process.env): string {
  assertDemoSeedConfirmed(env);
  const password = env.DEMO_PASSWORD;
  if (!password || password.length < DEMO_PASSWORD_MIN_LENGTH) {
    throw new DemoSeedRefusalError(
      `Refusing to run: DEMO_PASSWORD must be set and at least ${DEMO_PASSWORD_MIN_LENGTH} characters long.`
    );
  }
  return password;
}

export function getDemoDatabaseHost(env: DemoEnv = process.env): string {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    throw new DemoSeedRefusalError('Refusing to run: DATABASE_URL is not set.');
  }
  try {
    return new URL(databaseUrl).hostname;
  } catch {
    throw new DemoSeedRefusalError('Refusing to run: DATABASE_URL is not a valid connection string.');
  }
}

function teamKey(teamName: string, leaderEmail: string): string {
  return `${teamName}\u0000${leaderEmail}`;
}

function userEmailSet(): Set<string> {
  return new Set(DEMO_USERS.map((user) => user.email));
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function sampleHackathonData(definition: SampleHackathonDefinition, now: Date) {
  const date = addDays(now, definition.offsetDays);
  const registrationDeadline = addDays(date, -7);
  return {
    title: definition.title,
    organizer: definition.organizer,
    description: definition.description,
    date: toDateString(date),
    endDate: toDateString(addDays(date, 1)),
    registrationDeadline: toDateString(registrationDeadline),
    location: definition.location,
    mode: definition.mode,
    city: definition.city,
    prizePool: definition.prizePool,
    minTeamSize: definition.minTeamSize,
    maxTeamSize: definition.maxTeamSize,
    tags: JSON.stringify(definition.tags),
    rules: definition.rules,
    isActive: true,
    isExternal: false,
    isEditedByAdmin: true,
    source: definition.source,
    externalId: definition.externalId,
  };
}

async function buildPlan(client: PrismaClient, now: Date): Promise<DemoPlan> {
  const today = toDateString(now);
  const demoEmails = DEMO_USERS.map((user) => user.email);
  const demoEmailSet = userEmailSet();

  const [existingUsers, upcomingHackathons, existingTeams] = await Promise.all([
    client.user.findMany({
      where: { email: { in: demoEmails } },
      select: { id: true, email: true },
    }),
    client.hackathon.findMany({
      where: { isActive: true, date: { gte: today } },
      orderBy: { date: 'asc' },
      select: { id: true },
    }),
    client.team.findMany({
      where: { teamName: { in: DEMO_TEAMS.map((team) => team.teamName) } },
      select: { id: true, teamName: true, leader: { select: { email: true } } },
    }),
  ]);

  const existingUserEmails = new Set(existingUsers.map((user) => user.email));
  const existingTeamMap = new Map(
    existingTeams.map((team) => [teamKey(team.teamName, team.leader.email), team.id])
  );

  const sampleDefinitions = upcomingHackathons.length < 3 ? SAMPLE_HACKATHONS : [];
  const existingSamples = sampleDefinitions.length
    ? await client.hackathon.findMany({
        where: {
          OR: sampleDefinitions.map((sample) => ({
            source: sample.source,
            externalId: sample.externalId,
          })),
        },
        select: { source: true, externalId: true },
      })
    : [];
  const existingSampleKeys = new Set(
    existingSamples.map((sample) => `${sample.source}\u0000${sample.externalId}`)
  );

  const teamsToCreate = DEMO_TEAMS.filter(
    (team) => !existingTeamMap.has(teamKey(team.teamName, team.leaderEmail))
  );
  const existingTeamIds = [...existingTeamMap.values()];
  const existingDemoUserIds = existingUsers.map((user) => user.id);

  const [existingRequests, existingFollows, existingMessages] = await Promise.all([
    existingTeamIds.length
      ? client.teamRequest.findMany({
          where: {
            teamId: { in: existingTeamIds },
            senderId: { in: existingDemoUserIds },
            type: 'join_request',
          },
          select: { teamId: true, senderId: true },
        })
      : [],
    existingDemoUserIds.length
      ? client.follow.findMany({
          where: {
            followerId: { in: existingDemoUserIds },
            followingId: { in: existingDemoUserIds },
          },
          select: { followerId: true, followingId: true },
        })
      : [],
    existingTeamIds.length
      ? client.message.findMany({
          where: {
            teamId: { in: existingTeamIds },
            senderId: { in: existingDemoUserIds },
          },
          select: { teamId: true, senderId: true, content: true },
        })
      : [],
  ]);

  const existingUserIdsByEmail = new Map(existingUsers.map((user) => [user.email, user.id]));
  const existingRequestKeys = new Set(
    existingRequests.map((request) => `${request.teamId}\u0000${request.senderId}`)
  );
  const existingFollowKeys = new Set(
    existingFollows.map((follow) => `${follow.followerId}\u0000${follow.followingId}`)
  );
  const existingMessageKeys = new Set(
    existingMessages.map(
      (message) => `${message.teamId}\u0000${message.senderId}\u0000${message.content}`
    )
  );

  const teamByName = new Map(DEMO_TEAMS.map((team) => [team.teamName, team]));

  function requestNeedsCreate(request: DemoRequestDefinition): boolean {
    const team = teamByName.get(request.teamName);
    if (!team || !demoEmailSet.has(request.senderEmail)) return false;
    const teamId = existingTeamMap.get(teamKey(team.teamName, team.leaderEmail));
    const senderId = existingUserIdsByEmail.get(request.senderEmail);
    if (!teamId || !senderId) return true;
    return !existingRequestKeys.has(`${teamId}\u0000${senderId}`);
  }

  const pendingRequests = PENDING_REQUESTS.filter(requestNeedsCreate);
  const acceptedRequests = ACCEPTED_REQUESTS.filter(requestNeedsCreate);

  const follows = FOLLOWS.filter((follow) => {
    if (!demoEmailSet.has(follow.followerEmail) || !demoEmailSet.has(follow.followingEmail)) {
      return false;
    }
    const followerId = existingUserIdsByEmail.get(follow.followerEmail);
    const followingId = existingUserIdsByEmail.get(follow.followingEmail);
    if (!followerId || !followingId) return true;
    return !existingFollowKeys.has(`${followerId}\u0000${followingId}`);
  });

  const messages = MESSAGES.filter((message) => {
    const team = teamByName.get(message.teamName);
    if (!team || !demoEmailSet.has(message.senderEmail)) return false;
    const teamId = existingTeamMap.get(teamKey(team.teamName, team.leaderEmail));
    const senderId = existingUserIdsByEmail.get(message.senderEmail);
    if (!teamId || !senderId) return true;
    return !existingMessageKeys.has(`${teamId}\u0000${senderId}\u0000${message.content}`);
  });

  return {
    usersToCreate: DEMO_USERS.filter((user) => !existingUserEmails.has(user.email)),
    hackathonsToCreate: sampleDefinitions.filter(
      (sample) => !existingSampleKeys.has(`${sample.source}\u0000${sample.externalId}`)
    ),
    teamsToCreate,
    memberLinks: teamsToCreate.flatMap((team) =>
      team.memberEmails.map((userEmail) => ({ teamName: team.teamName, userEmail }))
    ),
    pendingRequests,
    acceptedRequests,
    follows,
    messages,
  };
}

export async function seedDemoData(options: DemoSeedOptions = {}): Promise<void> {
  const env = options.env ?? process.env;
  const client = options.client ?? defaultPrisma;
  const logger = options.logger ?? console;
  const now = options.now ?? new Date();

  const password = getDemoSeedPassword(env);
  const host = getDemoDatabaseHost(env);
  const plan = await buildPlan(client, now);

  logger.log(`Demo seed database host: ${host}`);
  logger.log(
    `Will create: ${plan.usersToCreate.length} users, ${plan.hackathonsToCreate.length} sample hackathons, ` +
      `${plan.teamsToCreate.length} teams, ${plan.memberLinks.length} team members, ` +
      `${plan.pendingRequests.length} pending requests, ${plan.acceptedRequests.length} accepted requests, ` +
      `${plan.follows.length} follows, ${plan.messages.length} messages.`
  );

  if (plan.usersToCreate.length) {
    const passwordHash = await bcrypt.hash(password, 10);
    for (const user of plan.usersToCreate) {
      await client.user.create({
        data: {
          name: user.name,
          email: user.email,
          password: passwordHash,
          college: user.college,
          branch: user.branch,
          bio: `${user.bio} Based in ${user.city}.`,
          skills: JSON.stringify(user.skills),
          experience: user.experience,
          profilePicture: '',
          avatar: null,
          hasAvatar: false,
          isAvailable: true,
          isBanned: false,
          role: 'user',
        },
      });
    }
  }

  for (const sample of plan.hackathonsToCreate) {
    await client.hackathon.create({ data: sampleHackathonData(sample, now) });
  }

  const allDemoUsers = await client.user.findMany({
    where: { email: { in: DEMO_USERS.map((user) => user.email) } },
    select: { id: true, email: true },
  });
  const userIdByEmail = new Map(allDemoUsers.map((user) => [user.email, user.id]));

  const upcomingHackathons = await client.hackathon.findMany({
    where: { isActive: true, date: { gte: toDateString(now) } },
    orderBy: { date: 'asc' },
    select: { id: true },
  });
  if (!upcomingHackathons.length) {
    throw new DemoSeedRefusalError(
      'Refusing to create demo teams without an upcoming hackathon. Add an upcoming hackathon first.'
    );
  }

  const teamIdByName = new Map<string, string>();

  for (const [index, team] of DEMO_TEAMS.entries()) {
    const leaderId = userIdByEmail.get(team.leaderEmail);
    if (!leaderId) continue;

    let existingTeam = await client.team.findFirst({
      where: { teamName: team.teamName, leaderId },
      select: { id: true },
    });

    if (!existingTeam) {
      const hackathon = upcomingHackathons[Math.floor(index / 2) % upcomingHackathons.length];
      existingTeam = await client.team.create({
        data: {
          teamName: team.teamName,
          description: team.description,
          leaderId,
          requiredSkills: JSON.stringify(team.requiredSkills),
          maxSize: team.maxSize,
          hackathonId: hackathon.id,
          status: team.status,
          projectIdea: team.projectIdea,
          tags: JSON.stringify(team.tags),
        },
        select: { id: true },
      });
    }

    teamIdByName.set(team.teamName, existingTeam.id);
  }

  for (const link of plan.memberLinks) {
    const teamId = teamIdByName.get(link.teamName);
    const userId = userIdByEmail.get(link.userEmail);
    if (!teamId || !userId) continue;
    await client.teamMember.upsert({
      where: { teamId_userId: { teamId, userId } },
      update: {},
      create: { teamId, userId },
    });
  }

  for (const request of [...plan.pendingRequests, ...plan.acceptedRequests]) {
    const team = teamByName(DEMO_TEAMS, request.teamName);
    const teamId = teamIdByName.get(request.teamName);
    const senderId = userIdByEmail.get(request.senderEmail);
    const receiverId = team ? userIdByEmail.get(team.leaderEmail) : undefined;
    if (!teamId || !senderId || !receiverId || senderId === receiverId) continue;

    const status = plan.acceptedRequests.includes(request) ? 'accepted' : 'pending';
    const exists = await client.teamRequest.findFirst({
      where: { senderId, teamId, type: 'join_request' },
      select: { id: true },
    });
    if (exists) continue;

    await client.teamRequest.create({
      data: {
        type: 'join_request',
        senderId,
        receiverId,
        teamId,
        status,
        message: request.message,
      },
    });
  }

  for (const follow of plan.follows) {
    const followerId = userIdByEmail.get(follow.followerEmail);
    const followingId = userIdByEmail.get(follow.followingEmail);
    if (!followerId || !followingId || followerId === followingId) continue;

    await client.follow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      update: {},
      create: { followerId, followingId },
    });
  }

  const nowMs = now.getTime();
  for (const message of plan.messages) {
    const teamId = teamIdByName.get(message.teamName);
    const senderId = userIdByEmail.get(message.senderEmail);
    if (!teamId || !senderId) continue;

    const exists = await client.message.findFirst({
      where: { teamId, senderId, content: message.content },
      select: { id: true },
    });
    if (exists) continue;

    await client.message.create({
      data: {
        teamId,
        senderId,
        content: message.content,
        type: 'text',
        createdAt: new Date(nowMs - message.minutesAgo * 60 * 1000),
      },
    });
  }

  logger.log('Demo seed complete.');
}

function teamByName(teams: DemoTeamDefinition[], teamName: string): DemoTeamDefinition | undefined {
  return teams.find((team) => team.teamName === teamName);
}

if (require.main === module) {
  seedDemoData()
    .then(async () => {
      await defaultPrisma.$disconnect();
    })
    .catch(async (error) => {
      console.error(error instanceof Error ? error.message : 'Demo seeding failed.');
      await defaultPrisma.$disconnect();
      process.exitCode = 1;
    });
}
