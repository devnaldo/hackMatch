import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './config/db';

const DEMO_PASSWORD = 'Demo1234!';

const USER_IDS = {
  aisha: '11111111-1111-4111-8111-111111111111',
  priya: '11111111-1111-4111-8111-111111111112',
  marcus: '11111111-1111-4111-8111-111111111113',
  sofia: '11111111-1111-4111-8111-111111111114',
  daniel: '11111111-1111-4111-8111-111111111115',
  yuki: '11111111-1111-4111-8111-111111111116',
  elena: '11111111-1111-4111-8111-111111111117',
  jordan: '11111111-1111-4111-8111-111111111118',
};

const HACKATHON_IDS = {
  nova: '22222222-2222-4222-8222-222222222221',
  green: '22222222-2222-4222-8222-222222222222',
  fin: '22222222-2222-4222-8222-222222222223',
  health: '22222222-2222-4222-8222-222222222224',
  campus: '22222222-2222-4222-8222-222222222225',
  orbit: '22222222-2222-4222-8222-222222222226',
};

const TEAM_IDS = {
  neural: '33333333-3333-4333-8333-333333333331',
  greenloop: '33333333-3333-4333-8333-333333333332',
  ledger: '33333333-3333-4333-8333-333333333333',
  carebridge: '33333333-3333-4333-8333-333333333334',
  campuscart: '33333333-3333-4333-8333-333333333335',
  orbit: '33333333-3333-4333-8333-333333333336',
};

const REQUEST_IDS = {
  yukiNeural: '88888888-8888-4888-8888-888888888881',
  aishaCare: '88888888-8888-4888-8888-888888888882',
  jordanCare: '88888888-8888-4888-8888-888888888883',
  elenaGreen: '88888888-8888-4888-8888-888888888884',
  danielCampus: '88888888-8888-4888-8888-888888888885',
};

async function seedUsers(passwordHash: string) {
  const users = [
    {
      id: USER_IDS.aisha,
      name: 'Aisha Rahman',
      email: 'aisha.rahman@hackmatch.dev',
      college: 'Georgia Institute of Technology',
      branch: 'Computer Science',
      bio: 'Platform maintainer and hackathon mentor. Happy to review architecture and help teams ship.',
      skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'DevOps'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.priya,
      name: 'Priya Menon',
      email: 'priya.menon@example.com',
      college: 'Massachusetts Institute of Technology',
      branch: 'Electrical Engineering & Computer Science',
      bio: 'Full-stack engineer who likes real-time products and clean APIs. Looking for a backend partner.',
      skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Express'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.marcus,
      name: 'Marcus Lee',
      email: 'marcus.lee@example.com',
      college: 'Stanford University',
      branch: 'Computer Science',
      bio: 'Machine learning engineer focused on applied NLP and healthcare. I can own the model pipeline.',
      skills: ['Python', 'Machine Learning', 'PyTorch', 'Data Analysis'],
      experience: 'intermediate',
    },
    {
      id: USER_IDS.sofia,
      name: 'Sofia Alvarez',
      email: 'sofia.alvarez@example.com',
      college: 'Tecnológico de Monterrey',
      branch: 'Software Engineering',
      bio: 'Mobile developer shipping Flutter apps for climate and civic tech.',
      skills: ['Flutter', 'React Native', 'JavaScript', 'UI/UX Design'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.daniel,
      name: 'Daniel Okafor',
      email: 'daniel.okafor@example.com',
      college: 'University of Lagos',
      branch: 'Systems Engineering',
      bio: 'Backend and infrastructure engineer. I like boring databases and reliable deployments.',
      skills: ['Go', 'Node.js', 'PostgreSQL', 'Docker', 'DevOps'],
      experience: 'intermediate',
    },
    {
      id: USER_IDS.yuki,
      name: 'Yuki Tanaka',
      email: 'yuki.tanaka@example.com',
      college: 'University of Tokyo',
      branch: 'Information Science',
      bio: 'Product designer learning to code. I care about accessible interfaces and clear copy.',
      skills: ['UI/UX Design', 'HTML/CSS', 'JavaScript', 'Graphic Design'],
      experience: 'beginner',
    },
    {
      id: USER_IDS.elena,
      name: 'Elena Petrova',
      email: 'elena.petrova@example.com',
      college: 'ETH Zürich',
      branch: 'Computer Science',
      bio: 'Smart-contract developer exploring decentralized identity and payments.',
      skills: ['Rust', 'Blockchain', 'Node.js', 'Cybersecurity'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.jordan,
      name: 'Jordan Brooks',
      email: 'jordan.brooks@example.com',
      college: 'Georgia Institute of Technology',
      branch: 'Computer Engineering',
      bio: 'Platform engineer who enjoys distributed systems and developer tooling.',
      skills: ['Java', 'Node.js', 'Redis', 'Cloud (AWS/GCP/Azure)', 'DevOps'],
      experience: 'intermediate',
    },
  ];

  for (const user of users) {
    const data = {
      name: user.name,
      email: user.email,
      college: user.college,
      branch: user.branch,
      bio: user.bio,
      skills: JSON.stringify(user.skills),
      experience: user.experience,
      profilePicture: '',
      avatar: null,
      hasAvatar: false,
      isAvailable: true,
      isBanned: false,
      role: 'user',
    };

    await prisma.user.upsert({
      where: { id: user.id },
      update: data,
      create: {
        id: user.id,
        ...data,
        password: passwordHash,
      },
    });
  }
}

async function seedHackathons() {
  const hackathons = [
    {
      id: HACKATHON_IDS.nova,
      title: 'NovaHack 2027',
      organizer: 'Nova Labs',
      description: 'A 48-hour sprint for AI agents, developer tools, and real-time web apps. Teams ship a working demo and a short pitch.',
      date: '2027-02-12',
      registrationDeadline: '2027-02-05',
      location: 'Online',
      mode: 'online',
      prizePool: '$40,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['AI', 'Web', 'React', 'Python'],
      rules: 'Open to students and early-career developers. Repositories must be created during the event.',
    },
    {
      id: HACKATHON_IDS.green,
      title: 'GreenStack Climate Hack',
      organizer: 'GreenStack Foundation',
      description: 'Build tools that help communities measure, reduce, and report their environmental impact.',
      date: '2027-03-05',
      registrationDeadline: '2027-02-26',
      location: 'Berlin, Germany',
      mode: 'hybrid',
      prizePool: '$25,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Sustainability', 'IoT', 'Data Analysis', 'Mobile'],
      rules: 'Projects must include a measurable sustainability metric.',
    },
    {
      id: HACKATHON_IDS.fin,
      title: 'FinPulse Fintech Sprint',
      organizer: 'FinPulse',
      description: 'A focused weekend on payments, fraud detection, and accessible personal finance tooling.',
      date: '2027-04-09',
      registrationDeadline: '2027-04-02',
      location: 'New York, NY',
      mode: 'offline',
      prizePool: '$30,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Finance', 'Blockchain', 'Cybersecurity', 'Node.js'],
      rules: 'Teams must use the provided sandbox APIs. No real customer data.',
    },
    {
      id: HACKATHON_IDS.health,
      title: 'HealthByte AI Challenge',
      organizer: 'HealthByte',
      description: 'Apply machine learning to clinical triage, patient education, and care coordination.',
      date: '2027-05-21',
      registrationDeadline: '2027-05-14',
      location: 'Online',
      mode: 'online',
      prizePool: '$20,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Healthcare', 'AI', 'Machine Learning', 'Python'],
      rules: 'All datasets must be synthetic or properly licensed.',
    },
    {
      id: HACKATHON_IDS.campus,
      title: 'CampusBuild Spring Jam',
      organizer: 'CampusBuild Collective',
      description: 'Student teams ship small, useful tools for campus life in a single weekend.',
      date: '2027-06-06',
      registrationDeadline: '2027-05-30',
      location: 'Austin, TX',
      mode: 'hybrid',
      prizePool: '$10,000',
      minTeamSize: 1,
      maxTeamSize: 3,
      tags: ['Education', 'Web', 'Mobile', 'UI/UX Design'],
      rules: 'Projects must solve a problem faced by students on campus.',
    },
    {
      id: HACKATHON_IDS.orbit,
      title: 'Orbit Web3 Summit',
      organizer: 'OrbitDAO',
      description: 'A buildathon for decentralized identity, on-chain payments, and developer infrastructure.',
      date: '2027-07-17',
      registrationDeadline: '2027-07-10',
      location: 'Online',
      mode: 'online',
      prizePool: '$50,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Web3', 'Blockchain', 'Solidity', 'Node.js'],
      rules: 'Contracts must be deployed to a public testnet and verified.',
    },
  ];

  for (const hackathon of hackathons) {
    const data = { ...hackathon, tags: JSON.stringify(hackathon.tags) };
    await prisma.hackathon.upsert({
      where: { id: hackathon.id },
      update: data,
      create: data,
    });
  }
}

async function seedTeams() {
  const teams = [
    {
      id: TEAM_IDS.neural,
      teamName: 'Neural Sync',
      description: 'Building a real-time AI pair-programming assistant with a clean collaborative editor.',
      leaderId: USER_IDS.priya,
      requiredSkills: ['Node.js', 'PostgreSQL', 'Python'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.nova,
      status: 'open',
      members: [USER_IDS.priya, USER_IDS.marcus, USER_IDS.daniel],
    },
    {
      id: TEAM_IDS.greenloop,
      teamName: 'GreenLoop',
      description: 'A mobile app that tracks campus waste and rewards recycling with community points.',
      leaderId: USER_IDS.sofia,
      requiredSkills: ['Flutter', 'IoT', 'Data Analysis'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.green,
      status: 'open',
      members: [USER_IDS.sofia, USER_IDS.yuki],
    },
    {
      id: TEAM_IDS.ledger,
      teamName: 'LedgerWorks',
      description: 'A privacy-first expense splitter that settles balances on-chain.',
      leaderId: USER_IDS.elena,
      requiredSkills: ['Rust', 'Solidity', 'Node.js'],
      maxSize: 2,
      hackathonId: HACKATHON_IDS.fin,
      status: 'full',
      members: [USER_IDS.elena, USER_IDS.jordan],
    },
    {
      id: TEAM_IDS.carebridge,
      teamName: 'CareBridge AI',
      description: 'A symptom triage assistant that routes patients to the right level of care.',
      leaderId: USER_IDS.marcus,
      requiredSkills: ['Python', 'Machine Learning', 'React'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.health,
      status: 'open',
      members: [USER_IDS.marcus, USER_IDS.priya],
    },
    {
      id: TEAM_IDS.campuscart,
      teamName: 'CampusCart',
      description: 'A shared marketplace for students to buy, sell, and donate dorm supplies.',
      leaderId: USER_IDS.yuki,
      requiredSkills: ['React', 'UI/UX Design', 'Node.js'],
      maxSize: 3,
      hackathonId: HACKATHON_IDS.campus,
      status: 'open',
      members: [USER_IDS.yuki],
    },
    {
      id: TEAM_IDS.orbit,
      teamName: 'Orbit Builders',
      description: 'Developer tooling for verifying and monitoring smart contracts after deployment.',
      leaderId: USER_IDS.jordan,
      requiredSkills: ['Node.js', 'Solidity', 'DevOps'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.orbit,
      status: 'open',
      members: [USER_IDS.jordan, USER_IDS.elena, USER_IDS.sofia, USER_IDS.daniel],
    },
  ];

  for (const team of teams) {
    const { members, ...teamData } = team;
    const data = { ...teamData, requiredSkills: JSON.stringify(team.requiredSkills), tags: '[]' };
    await prisma.team.upsert({
      where: { id: team.id },
      update: data,
      create: data,
    });

    for (const userId of members) {
      await prisma.teamMember.upsert({
        where: { teamId_userId: { teamId: team.id, userId } },
        update: {},
        create: { teamId: team.id, userId },
      });
    }
  }
}

async function seedRegistrations() {
  const registrations = [
    { hackathonId: HACKATHON_IDS.nova, userId: USER_IDS.priya },
    { hackathonId: HACKATHON_IDS.nova, userId: USER_IDS.marcus },
    { hackathonId: HACKATHON_IDS.green, userId: USER_IDS.sofia },
    { hackathonId: HACKATHON_IDS.fin, userId: USER_IDS.elena },
    { hackathonId: HACKATHON_IDS.health, userId: USER_IDS.marcus },
    { hackathonId: HACKATHON_IDS.campus, userId: USER_IDS.yuki },
    { hackathonId: HACKATHON_IDS.orbit, userId: USER_IDS.jordan },
  ];

  for (const registration of registrations) {
    await prisma.hackathonParticipant.upsert({
      where: { hackathonId_userId: registration },
      update: {},
      create: registration,
    });
  }
}

async function seedRequests() {
  const requests = [
    {
      id: REQUEST_IDS.yukiNeural,
      senderId: USER_IDS.yuki,
      receiverId: USER_IDS.priya,
      teamId: TEAM_IDS.neural,
      message: 'I can handle the design system and accessibility pass.',
    },
    {
      id: REQUEST_IDS.aishaCare,
      senderId: USER_IDS.aisha,
      receiverId: USER_IDS.marcus,
      teamId: TEAM_IDS.carebridge,
      message: 'I can help with the API and deployment.',
    },
    {
      id: REQUEST_IDS.jordanCare,
      senderId: USER_IDS.jordan,
      receiverId: USER_IDS.marcus,
      teamId: TEAM_IDS.carebridge,
      message: 'I have experience with clinical data pipelines.',
    },
    {
      id: REQUEST_IDS.elenaGreen,
      senderId: USER_IDS.elena,
      receiverId: USER_IDS.sofia,
      teamId: TEAM_IDS.greenloop,
      message: 'I can build the verification layer for recycling rewards.',
    },
    {
      id: REQUEST_IDS.danielCampus,
      senderId: USER_IDS.daniel,
      receiverId: USER_IDS.yuki,
      teamId: TEAM_IDS.campuscart,
      message: 'I can own the backend and database work.',
    },
  ];

  for (const request of requests) {
    await prisma.teamRequest.upsert({
      where: { id: request.id },
      update: { status: 'pending' },
      create: {
        ...request,
        type: 'join_request',
        status: 'pending',
      },
    });
  }
}

export async function seedDatabase() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await seedUsers(passwordHash);
  await seedHackathons();
  await seedTeams();
  await seedRegistrations();
  await seedRequests();

  console.log('Seed data ensured (idempotent).');
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Seeding failed:', error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
