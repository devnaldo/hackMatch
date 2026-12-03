import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './config/db';

const DEMO_PASSWORD = 'Demo1234!';

const USER_IDS = {
  admin: '11111111-1111-4111-8111-111111111111',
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

const IDEA_IDS = {
  study: '44444444-4444-4444-8444-444444444441',
  lost: '44444444-4444-4444-8444-444444444442',
  carbon: '44444444-4444-4444-8444-444444444443',
  scholar: '44444444-4444-4444-8444-444444444444',
  budget: '44444444-4444-4444-8444-444444444445',
  notes: '44444444-4444-4444-8444-444444444446',
  triage: '44444444-4444-4444-8444-444444444447',
};

function avatar(seed: string) {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=11161D&textColor=34D399`;
}

async function seedUsers(passwordHash: string) {
  const users = [
    {
      id: USER_IDS.admin,
      name: 'Aisha Rahman',
      email: 'aisha.rahman@hackmatch.dev',
      college: 'Georgia Institute of Technology',
      branch: 'Computer Science',
      bio: 'Platform maintainer and hackathon mentor. I keep HackMatch running and help teams ship.',
      skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'DevOps'],
      experience: 'advanced',
      role: 'admin',
    },
    {
      id: USER_IDS.priya,
      name: 'Priya Menon',
      email: 'priya.menon@example.com',
      college: 'Massachusetts Institute of Technology',
      branch: 'Electrical Engineering & Computer Science',
      bio: 'Full-stack engineer who loves real-time products and clean APIs. Looking for a backend partner.',
      skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Express'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.marcus,
      name: 'Marcus Lee',
      email: 'marcus.lee@example.com',
      college: 'Stanford University',
      branch: 'Computer Science',
      bio: 'ML engineer focused on applied NLP and healthcare. Happy to own the model pipeline.',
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
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        name: user.name,
        email: user.email,
        college: user.college,
        branch: user.branch,
        bio: user.bio,
        skills: JSON.stringify(user.skills),
        experience: user.experience,
        role: user.role || 'user',
        profilePicture: avatar(user.name),
        isAvailable: true,
        isBanned: false,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        password: passwordHash,
        college: user.college,
        branch: user.branch,
        bio: user.bio,
        skills: JSON.stringify(user.skills),
        experience: user.experience,
        role: user.role || 'user',
        profilePicture: avatar(user.name),
        isAvailable: true,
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
      location: 'Virtual / Online',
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
      location: 'Berlin, Germany & Hybrid',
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
      location: 'Virtual / Online',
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
      location: 'Austin, TX & Hybrid',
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
      location: 'Virtual / Online',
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
      projectIdea: 'AI pair-programming workspace with live suggestions and shared sessions.',
      tags: ['AI', 'Web', 'Fullstack'],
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
      projectIdea: 'Campus recycling tracker with IoT bin sensors and a rewards leaderboard.',
      tags: ['Sustainability', 'Mobile', 'IoT'],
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
      projectIdea: 'Group expense splitting with on-chain settlement and private balances.',
      tags: ['Finance', 'Blockchain', 'Security'],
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
      projectIdea: 'Multilingual symptom triage with safety guardrails and clinician review.',
      tags: ['Healthcare', 'AI', 'ML'],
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
      projectIdea: 'Hyper-local student marketplace with pickup scheduling and verified campus emails.',
      tags: ['Education', 'Web', 'UI/UX Design'],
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
      projectIdea: 'One-click contract verification and alerting for small Web3 teams.',
      tags: ['Web3', 'DevOps', 'Security'],
      members: [USER_IDS.jordan, USER_IDS.elena, USER_IDS.sofia, USER_IDS.daniel],
    },
  ];

  for (const team of teams) {
    const { members, ...teamData } = team;
    await prisma.team.upsert({
      where: { id: team.id },
      update: { ...teamData, requiredSkills: JSON.stringify(team.requiredSkills), tags: JSON.stringify(team.tags) },
      create: { ...teamData, requiredSkills: JSON.stringify(team.requiredSkills), tags: JSON.stringify(team.tags) },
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

async function seedIdeas() {
  const ideas = [
    {
      id: IDEA_IDS.study,
      title: 'AI Study Group Matcher',
      domain: 'AI',
      description: 'Matches students into study groups by course, availability, and complementary strengths, then schedules recurring sessions.',
      submittedById: USER_IDS.priya,
      tags: ['React', 'Node.js', 'Machine Learning'],
      upvotes: [USER_IDS.marcus, USER_IDS.sofia, USER_IDS.daniel],
    },
    {
      id: IDEA_IDS.lost,
      title: 'Campus Lost & Found Map',
      domain: 'Web',
      description: 'A map-first lost and found board where students post items and get notified when a match appears nearby.',
      submittedById: USER_IDS.yuki,
      tags: ['React', 'Mapbox', 'Node.js'],
      upvotes: [USER_IDS.priya, USER_IDS.jordan],
    },
    {
      id: IDEA_IDS.carbon,
      title: 'Personal Carbon Budget',
      domain: 'Other',
      description: 'Turns everyday spending and commuting data into a simple weekly carbon budget with actionable suggestions.',
      submittedById: USER_IDS.sofia,
      tags: ['Flutter', 'Data Analysis', 'Sustainability'],
      upvotes: [USER_IDS.elena, USER_IDS.marcus],
    },
    {
      id: IDEA_IDS.scholar,
      title: 'Micro-Scholarship DAO',
      domain: 'Blockchain',
      description: 'Community-funded micro-scholarships with transparent, on-chain selection and disbursement records.',
      submittedById: USER_IDS.elena,
      tags: ['Solidity', 'Web3', 'Node.js'],
      upvotes: [USER_IDS.jordan, USER_IDS.daniel, USER_IDS.priya],
    },
    {
      id: IDEA_IDS.budget,
      title: 'Shared Budget Buddy',
      domain: 'Finance',
      description: 'A privacy-first group budget tracker for roommates with automatic settlement suggestions.',
      submittedById: USER_IDS.jordan,
      tags: ['Java', 'PostgreSQL', 'React'],
      upvotes: [USER_IDS.priya],
    },
    {
      id: IDEA_IDS.notes,
      title: 'Accessible Lecture Notes',
      domain: 'Education',
      description: 'Collaborative note-taking with live captions, screen-reader friendly exports, and shared study decks.',
      submittedById: USER_IDS.sofia,
      tags: ['React', 'UI/UX Design', 'Node.js'],
      upvotes: [USER_IDS.yuki, USER_IDS.priya, USER_IDS.marcus],
    },
    {
      id: IDEA_IDS.triage,
      title: 'Symptom Triage Chatbot',
      domain: 'Healthcare',
      description: 'A guided symptom checker that recommends the right care setting and flags emergency red flags.',
      submittedById: USER_IDS.marcus,
      tags: ['Python', 'Machine Learning', 'FastAPI'],
      upvotes: [USER_IDS.priya, USER_IDS.elena],
    },
  ];

  for (const idea of ideas) {
    const data = { ...idea, tags: JSON.stringify(idea.tags), upvotes: JSON.stringify(idea.upvotes) };
    await prisma.projectIdea.upsert({
      where: { id: idea.id },
      update: data,
      create: data,
    });
  }
}

async function seedBadges() {
  const badges = [
    { id: '55555555-5555-4555-8555-555555555551', userId: USER_IDS.priya, skill: 'React Champion', level: 'Gold' },
    { id: '55555555-5555-4555-8555-555555555552', userId: USER_IDS.priya, skill: 'API Architect', level: 'Silver' },
    { id: '55555555-5555-4555-8555-555555555553', userId: USER_IDS.marcus, skill: 'ML Practitioner', level: 'Gold' },
    { id: '55555555-5555-4555-8555-555555555554', userId: USER_IDS.elena, skill: 'Smart Contracts', level: 'Platinum' },
    { id: '55555555-5555-4555-8555-555555555555', userId: USER_IDS.yuki, skill: 'Design Systems', level: 'Silver' },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({ where: { id: badge.id }, update: badge, create: badge });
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

async function seedNotifications() {
  const notifications = [
    {
      id: '66666666-6666-4666-8666-666666666661',
      userId: USER_IDS.priya,
      text: 'Marcus Lee joined your team Neural Sync.',
      type: 'acceptance',
      isRead: false,
    },
    {
      id: '66666666-6666-4666-8666-666666666662',
      userId: USER_IDS.priya,
      text: 'NovaHack 2027 registration closes on Feb 5.',
      type: 'deadline',
      isRead: false,
    },
    {
      id: '66666666-6666-4666-8666-666666666663',
      userId: USER_IDS.marcus,
      text: 'CareBridge AI has an open slot for a frontend engineer.',
      type: 'custom',
      isRead: true,
    },
    {
      id: '66666666-6666-4666-8666-666666666664',
      userId: USER_IDS.admin,
      text: 'New project idea submitted: Accessible Lecture Notes.',
      type: 'custom',
      isRead: false,
    },
  ];

  for (const notification of notifications) {
    await prisma.notification.upsert({ where: { id: notification.id }, update: notification, create: notification });
  }
}

async function seedMessages() {
  const messages = [
    {
      id: '77777777-7777-4777-8777-777777777771',
      teamId: TEAM_IDS.neural,
      senderId: USER_IDS.priya,
      content: 'Welcome to Neural Sync. I set up the repository and the API skeleton.',
    },
    {
      id: '77777777-7777-4777-8777-777777777772',
      teamId: TEAM_IDS.neural,
      senderId: USER_IDS.marcus,
      content: 'Great. I will draft the model evaluation plan and share it tonight.',
    },
    {
      id: '77777777-7777-4777-8777-777777777773',
      teamId: TEAM_IDS.neural,
      senderId: USER_IDS.daniel,
      content: 'I can take the database schema and the deployment pipeline.',
    },
  ];

  for (const message of messages) {
    await prisma.message.upsert({ where: { id: message.id }, update: message, create: message });
  }
}

export async function seedDatabase() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await seedUsers(passwordHash);
  await seedHackathons();
  await seedTeams();
  await seedIdeas();
  await seedBadges();
  await seedRegistrations();
  await seedNotifications();
  await seedMessages();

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
