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
  amara: '11111111-1111-4111-8111-111111111119',
  theo: '11111111-1111-4111-8111-111111111120',
  mina: '11111111-1111-4111-8111-111111111121',
  ravi: '11111111-1111-4111-8111-111111111122',
  admin: '11111111-1111-4111-8111-111111111123',
};

const HACKATHON_IDS = {
  nova: '22222222-2222-4222-8222-222222222221',
  green: '22222222-2222-4222-8222-222222222222',
  fin: '22222222-2222-4222-8222-222222222223',
  health: '22222222-2222-4222-8222-222222222224',
  campus: '22222222-2222-4222-8222-222222222225',
  orbit: '22222222-2222-4222-8222-222222222226',
  civic: '22222222-2222-4222-8222-222222222227',
  atlas: '22222222-2222-4222-8222-222222222228',
  design: '22222222-2222-4222-8222-222222222229',
  open: '22222222-2222-4222-8222-222222222230',
  signal: '22222222-2222-4222-8222-222222222231',
  maker: '22222222-2222-4222-8222-222222222232',
};

const TEAM_IDS = {
  neural: '33333333-3333-4333-8333-333333333331',
  greenloop: '33333333-3333-4333-8333-333333333332',
  ledger: '33333333-3333-4333-8333-333333333333',
  carebridge: '33333333-3333-4333-8333-333333333334',
  campuscart: '33333333-3333-4333-8333-333333333335',
  orbit: '33333333-3333-4333-8333-333333333336',
  civic: '33333333-3333-4333-8333-333333333337',
  atlas: '33333333-3333-4333-8333-333333333338',
  design: '33333333-3333-4333-8333-333333333339',
  open: '33333333-3333-4333-8333-333333333340',
  signal: '33333333-3333-4333-8333-333333333341',
  maker: '33333333-3333-4333-8333-333333333342',
};

const REQUEST_IDS = {
  yukiNeural: '88888888-8888-4888-8888-888888888881',
  aishaCare: '88888888-8888-4888-8888-888888888882',
  jordanCare: '88888888-8888-4888-8888-888888888883',
  elenaGreen: '88888888-8888-4888-8888-888888888884',
  danielCampus: '88888888-8888-4888-8888-888888888885',
  theoCivic: '88888888-8888-4888-8888-888888888886',
  minaAtlas: '88888888-8888-4888-8888-888888888887',
  raviDesign: '88888888-8888-4888-8888-888888888888',
  amaraOpen: '88888888-8888-4888-8888-888888888889',
  sofiaSignal: '88888888-8888-4888-8888-888888888890',
  yukiMaker: '88888888-8888-4888-8888-888888888891',
  theoCare: '88888888-8888-4888-8888-888888888892',
};

const FOLLOW_IDS = {
  aishaPriya: '44444444-4444-4444-8444-444444444441',
  marcusPriya: '44444444-4444-4444-8444-444444444442',
  yukiSofia: '44444444-4444-4444-8444-444444444443',
  raviTheo: '44444444-4444-4444-8444-444444444444',
  amaraAisha: '44444444-4444-4444-8444-444444444445',
  minaPriya: '44444444-4444-4444-8444-444444444446',
  danielAisha: '44444444-4444-4444-8444-444444444447',
};

const MESSAGE_IDS = {
  neural1: '55555555-5555-4555-8555-555555555551',
  neural2: '55555555-5555-4555-8555-555555555552',
  neural3: '55555555-5555-4555-8555-555555555553',
  neural4: '55555555-5555-4555-8555-555555555554',
  care1: '55555555-5555-4555-8555-555555555555',
  care2: '55555555-5555-4555-8555-555555555556',
  care3: '55555555-5555-4555-8555-555555555557',
  green1: '55555555-5555-4555-8555-555555555558',
  green2: '55555555-5555-4555-8555-555555555559',
  green3: '55555555-5555-4555-8555-555555555560',
};

const NOTIFICATION_IDS = {
  yukiRequest: '66666666-6666-4666-8666-666666666661',
  aishaCareRequest: '66666666-6666-4666-8666-666666666662',
  priyaFollow: '66666666-6666-4666-8666-666666666663',
  chatNeural: '66666666-6666-4666-8666-666666666664',
  raviFollow: '66666666-6666-4666-8666-666666666665',
  chatGreen: '66666666-6666-4666-8666-666666666666',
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
      skills: ['Flutter', 'React Native', 'JavaScript', 'UI Design'],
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
      skills: ['UI Design', 'HTML CSS', 'JavaScript', 'Graphic Design', 'Figma'],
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
      skills: ['Java', 'Node.js', 'Redis', 'AWS', 'DevOps'],
      experience: 'intermediate',
    },
    {
      id: USER_IDS.amara,
      name: 'Amara Nwosu',
      email: 'amara.nwosu@example.com',
      college: 'University of Toronto',
      branch: 'Human-Computer Interaction',
      bio: 'I turn complex public services into clear, accessible experiences. Interested in civic tech and community data.',
      skills: ['UI Design', 'React', 'Accessibility', 'Data Analysis'],
      experience: 'intermediate',
    },
    {
      id: USER_IDS.theo,
      name: 'Theo Martin',
      email: 'theo.martin@example.com',
      college: 'University of Edinburgh',
      branch: 'Informatics',
      bio: 'Backend developer who enjoys open data, maps, and reliable APIs.',
      skills: ['Python', 'PostgreSQL', 'Node.js', 'Docker'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.mina,
      name: 'Mina Park',
      email: 'mina.park@example.com',
      college: 'University of British Columbia',
      branch: 'Computer Science',
      bio: 'Frontend engineer building thoughtful tools for makers and educators.',
      skills: ['TypeScript', 'React', 'HTML CSS', 'UI Design'],
      experience: 'intermediate',
    },
    {
      id: USER_IDS.ravi,
      name: 'Ravi Shah',
      email: 'ravi.shah@example.com',
      college: 'National University of Singapore',
      branch: 'Information Systems',
      bio: 'I work on streaming data, developer tooling, and small practical prototypes.',
      skills: ['Go', 'Python', 'AWS', 'Data Analysis'],
      experience: 'advanced',
    },
    {
      id: USER_IDS.admin,
      name: 'HackMatch Admin',
      email: 'admin@hackmatch.dev',
      college: 'HackMatch',
      branch: 'Operations',
      bio: 'Demo administrator for local moderation, imports, and audit workflows.',
      skills: ['Community', 'Operations', 'Data Analysis'],
      experience: 'advanced',
      role: 'admin',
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
      role: (user as { role?: string }).role || 'user',
    };

    await prisma.user.upsert({
      where: { id: user.id },
      // Never overwrite a profile, avatar, or role that changed after seeding.
      update: {},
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
      tags: ['Education', 'Web', 'Mobile', 'UI Design'],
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
    {
      id: HACKATHON_IDS.civic,
      title: 'CivicGrid Open Data Jam',
      organizer: 'CivicGrid Lab',
      description: 'Build practical tools around transit, housing, and local public data. Teams present a working prototype and research notes.',
      date: '2027-08-14',
      registrationDeadline: '2027-08-07',
      location: 'Toronto, Canada',
      mode: 'hybrid',
      prizePool: '$18,000',
      minTeamSize: 2,
      maxTeamSize: 5,
      tags: ['Civic Tech', 'Data Analysis', 'Web', 'Accessibility'],
      rules: 'Use public or synthetic datasets and credit their sources.',
    },
    {
      id: HACKATHON_IDS.atlas,
      title: 'Atlas Maps Weekend',
      organizer: 'Atlas Open Source',
      description: 'Turn geospatial information into useful neighborhood tools, from accessible routes to community resource maps.',
      date: '2027-09-18',
      registrationDeadline: '2027-09-11',
      location: 'London, UK',
      mode: 'offline',
      prizePool: '$15,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Maps', 'Open Source', 'Python', 'Web'],
      rules: 'Final projects must include a public repository and a short demo.',
    },
    {
      id: HACKATHON_IDS.design,
      title: 'Design for Everyone',
      organizer: 'Inclusive Interfaces',
      description: 'Prototype accessible services with real usability goals, clear content, and inclusive design decisions.',
      date: '2027-10-09',
      registrationDeadline: '2027-10-02',
      location: 'Online',
      mode: 'online',
      prizePool: '$12,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Accessibility', 'UI Design', 'Education', 'Web'],
      rules: 'Include a keyboard walkthrough and explain your accessibility choices.',
    },
    {
      id: HACKATHON_IDS.open,
      title: 'Open Source Autumn',
      organizer: 'Commons Collective',
      description: 'Improve open-source developer tools, documentation, and contributor onboarding over one focused weekend.',
      date: '2027-11-13',
      registrationDeadline: '2027-11-06',
      location: 'Berlin, Germany',
      mode: 'hybrid',
      prizePool: '$22,000',
      minTeamSize: 2,
      maxTeamSize: 5,
      tags: ['Open Source', 'DevOps', 'TypeScript', 'Web'],
      rules: 'Work must be published under an open-source license.',
    },
    {
      id: HACKATHON_IDS.signal,
      title: 'Signal & Sense Buildathon',
      organizer: 'SignalWorks',
      description: 'Explore better ways to understand live information, with projects spanning sensors, dashboards, and data storytelling.',
      date: '2027-12-11',
      registrationDeadline: '2027-12-04',
      location: 'Singapore',
      mode: 'hybrid',
      prizePool: '$28,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['IoT', 'Data Analysis', 'Mobile', 'Web'],
      rules: 'Demonstrate your project using simulated or consented data.',
    },
    {
      id: HACKATHON_IDS.maker,
      title: 'MakerSpace Winter Lab',
      organizer: 'MakerSpace Network',
      description: 'Build small, useful learning and collaboration tools for creative communities.',
      date: '2028-01-22',
      registrationDeadline: '2028-01-15',
      location: 'Online',
      mode: 'online',
      prizePool: '$16,000',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: ['Education', 'Web', 'React', 'UI Design'],
      rules: 'Teams must show a working prototype and describe how it helps learners.',
    },
  ];

  for (const hackathon of hackathons) {
    const raw = hackathon as typeof hackathon & { city?: string; endDate?: string };
    const data = {
      ...hackathon,
      city: raw.city || (hackathon.mode === 'online' ? 'Online' : hackathon.location),
      endDate: raw.endDate || hackathon.date,
      tags: JSON.stringify(hackathon.tags),
    };
    await prisma.hackathon.upsert({
      where: { id: hackathon.id },
      // Admin edits and imports always win over the seed snapshot.
      update: {},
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
      requiredSkills: ['React', 'UI Design', 'Node.js'],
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
    {
      id: TEAM_IDS.civic,
      teamName: 'Streetlight Studio',
      description: 'Making a neighborhood dashboard that helps residents find transit, services, and accessible routes.',
      leaderId: USER_IDS.amara,
      requiredSkills: ['Python', 'PostgreSQL', 'Data Analysis'],
      maxSize: 5,
      hackathonId: HACKATHON_IDS.civic,
      status: 'open',
      members: [USER_IDS.amara, USER_IDS.aisha],
    },
    {
      id: TEAM_IDS.atlas,
      teamName: 'Pathfinders',
      description: 'An open map of step-free routes and community spaces, built with public geospatial data.',
      leaderId: USER_IDS.theo,
      requiredSkills: ['React', 'UI Design', 'Maps'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.atlas,
      status: 'open',
      members: [USER_IDS.theo, USER_IDS.ravi],
    },
    {
      id: TEAM_IDS.design,
      teamName: 'Clear Patterns',
      description: 'A simple, keyboard-first appointment experience for people navigating public services.',
      leaderId: USER_IDS.mina,
      requiredSkills: ['Accessibility', 'Node.js', 'UI Design'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.design,
      status: 'open',
      members: [USER_IDS.mina, USER_IDS.amara],
    },
    {
      id: TEAM_IDS.open,
      teamName: 'Good First Build',
      description: 'Contributor-friendly tooling that helps maintainers turn rough ideas into actionable issues.',
      leaderId: USER_IDS.aisha,
      requiredSkills: ['TypeScript', 'DevOps', 'UI Design'],
      maxSize: 5,
      hackathonId: HACKATHON_IDS.open,
      status: 'open',
      members: [USER_IDS.aisha, USER_IDS.daniel, USER_IDS.mina],
    },
    {
      id: TEAM_IDS.signal,
      teamName: 'Field Notes',
      description: 'A live dashboard for understanding sensor readings without hiding the story behind the numbers.',
      leaderId: USER_IDS.ravi,
      requiredSkills: ['Flutter', 'Data Analysis', 'React'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.signal,
      status: 'open',
      members: [USER_IDS.ravi, USER_IDS.theo],
    },
    {
      id: TEAM_IDS.maker,
      teamName: 'Workshop Commons',
      description: 'A welcoming place for makers to share short tutorials and organize collaborative learning sessions.',
      leaderId: USER_IDS.sofia,
      requiredSkills: ['React', 'Node.js', 'UI Design'],
      maxSize: 4,
      hackathonId: HACKATHON_IDS.maker,
      status: 'open',
      members: [USER_IDS.sofia, USER_IDS.mina],
    },
  ];

  for (const team of teams) {
    const { members, ...teamData } = team;
    const data = { ...teamData, requiredSkills: JSON.stringify(team.requiredSkills), tags: '[]' };
    await prisma.team.upsert({
      where: { id: team.id },
      // Keep changes made by leaders after the initial seed.
      update: {},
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
    { hackathonId: HACKATHON_IDS.civic, userId: USER_IDS.amara },
    { hackathonId: HACKATHON_IDS.atlas, userId: USER_IDS.theo },
    { hackathonId: HACKATHON_IDS.design, userId: USER_IDS.mina },
    { hackathonId: HACKATHON_IDS.open, userId: USER_IDS.aisha },
    { hackathonId: HACKATHON_IDS.signal, userId: USER_IDS.ravi },
    { hackathonId: HACKATHON_IDS.maker, userId: USER_IDS.sofia },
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
    {
      id: REQUEST_IDS.theoCivic,
      senderId: USER_IDS.theo,
      receiverId: USER_IDS.amara,
      teamId: TEAM_IDS.civic,
      message: 'I can put together the open-data API and map queries.',
    },
    {
      id: REQUEST_IDS.minaAtlas,
      senderId: USER_IDS.mina,
      receiverId: USER_IDS.theo,
      teamId: TEAM_IDS.atlas,
      message: 'I would love to design a legible, mobile-first map experience.',
    },
    {
      id: REQUEST_IDS.raviDesign,
      senderId: USER_IDS.ravi,
      receiverId: USER_IDS.mina,
      teamId: TEAM_IDS.design,
      message: 'I can build the API and help test the prototype.',
    },
    {
      id: REQUEST_IDS.amaraOpen,
      senderId: USER_IDS.amara,
      receiverId: USER_IDS.aisha,
      teamId: TEAM_IDS.open,
      message: 'I can design a contributor-friendly onboarding flow.',
    },
    {
      id: REQUEST_IDS.sofiaSignal,
      senderId: USER_IDS.sofia,
      receiverId: USER_IDS.ravi,
      teamId: TEAM_IDS.signal,
      message: 'I can help turn these readings into a useful mobile view.',
    },
    {
      id: REQUEST_IDS.yukiMaker,
      senderId: USER_IDS.yuki,
      receiverId: USER_IDS.sofia,
      teamId: TEAM_IDS.maker,
      message: 'I can sketch the workshop experience and polish the UI.',
    },
    {
      id: REQUEST_IDS.theoCare,
      senderId: USER_IDS.theo,
      receiverId: USER_IDS.marcus,
      teamId: TEAM_IDS.carebridge,
      message: 'I can implement a reliable API for the care pathways.',
    },
  ];

  for (const request of requests) {
    await prisma.teamRequest.upsert({
      where: { id: request.id },
      update: {},
      create: {
        ...request,
        type: 'join_request',
        status: 'pending',
      },
    });
  }
}

async function seedFollows() {
  const follows = [
    { id: FOLLOW_IDS.aishaPriya, followerId: USER_IDS.aisha, followingId: USER_IDS.priya },
    { id: FOLLOW_IDS.marcusPriya, followerId: USER_IDS.marcus, followingId: USER_IDS.priya },
    { id: FOLLOW_IDS.yukiSofia, followerId: USER_IDS.yuki, followingId: USER_IDS.sofia },
    { id: FOLLOW_IDS.raviTheo, followerId: USER_IDS.ravi, followingId: USER_IDS.theo },
    { id: FOLLOW_IDS.amaraAisha, followerId: USER_IDS.amara, followingId: USER_IDS.aisha },
    { id: FOLLOW_IDS.minaPriya, followerId: USER_IDS.mina, followingId: USER_IDS.priya },
    { id: FOLLOW_IDS.danielAisha, followerId: USER_IDS.daniel, followingId: USER_IDS.aisha },
  ];

  for (const follow of follows) {
    await prisma.follow.upsert({
      where: { followerId_followingId: { followerId: follow.followerId, followingId: follow.followingId } },
      update: {},
      create: follow,
    });
  }
}

async function seedMessages() {
  const now = Date.now();
  const minutesAgo = (minutes: number) => new Date(now - minutes * 60 * 1000);

  const messages = [
    { id: MESSAGE_IDS.neural1, teamId: TEAM_IDS.neural, senderId: USER_IDS.priya, content: 'I set up the repo and the shared editor shell. The socket connection is next.', createdAt: minutesAgo(95) },
    { id: MESSAGE_IDS.neural2, teamId: TEAM_IDS.neural, senderId: USER_IDS.marcus, content: 'The model endpoint is ready. I will add a small latency test after lunch.', createdAt: minutesAgo(80) },
    { id: MESSAGE_IDS.neural3, teamId: TEAM_IDS.neural, senderId: USER_IDS.daniel, content: 'I can wire the Postgres session store tonight. Do we need a migration?', createdAt: minutesAgo(64) },
    { id: MESSAGE_IDS.neural4, teamId: TEAM_IDS.neural, senderId: USER_IDS.priya, content: 'Yes, please keep it additive. Let us review before we deploy anything.', createdAt: minutesAgo(52) },
    { id: MESSAGE_IDS.care1, teamId: TEAM_IDS.carebridge, senderId: USER_IDS.marcus, content: 'The triage flow works with the synthetic dataset. I am cleaning up the prompts now.', createdAt: minutesAgo(120) },
    { id: MESSAGE_IDS.care2, teamId: TEAM_IDS.carebridge, senderId: USER_IDS.priya, content: 'I added the request status screen so the demo has a clear end-to-end story.', createdAt: minutesAgo(105) },
    { id: MESSAGE_IDS.care3, teamId: TEAM_IDS.carebridge, senderId: USER_IDS.marcus, content: 'Great. Let us keep the interface calm and accessible for the judging round.', createdAt: minutesAgo(90) },
    { id: MESSAGE_IDS.green1, teamId: TEAM_IDS.greenloop, senderId: USER_IDS.sofia, content: 'The recycling tracker is on my phone. I will share a short screen recording.', createdAt: minutesAgo(150) },
    { id: MESSAGE_IDS.green2, teamId: TEAM_IDS.greenloop, senderId: USER_IDS.yuki, content: 'The empty state needs one line of encouragement. I will polish that next.', createdAt: minutesAgo(135) },
    { id: MESSAGE_IDS.green3, teamId: TEAM_IDS.greenloop, senderId: USER_IDS.sofia, content: 'Perfect. Also test the layout at 360px before we call it done.', createdAt: minutesAgo(121) },
  ];

  for (const message of messages) {
    await prisma.message.upsert({
      where: { id: message.id },
      update: {},
      create: message,
    });
  }
}

async function seedNotifications() {
  const now = Date.now();
  const minutesAgo = (minutes: number) => new Date(now - minutes * 60 * 1000);

  const notifications = [
    { id: NOTIFICATION_IDS.yukiRequest, userId: USER_IDS.priya, type: 'join_request', text: 'Yuki Tanaka asked to join Neural Sync.', link: `/teams/${TEAM_IDS.neural}`, createdAt: minutesAgo(75) },
    { id: NOTIFICATION_IDS.aishaCareRequest, userId: USER_IDS.marcus, type: 'join_request', text: 'Aisha Rahman asked to join CareBridge AI.', link: `/teams/${TEAM_IDS.carebridge}`, createdAt: minutesAgo(90) },
    { id: NOTIFICATION_IDS.priyaFollow, userId: USER_IDS.priya, type: 'follow', text: 'Aisha Rahman started following you.', link: `/profile/${USER_IDS.aisha}`, createdAt: minutesAgo(40) },
    { id: NOTIFICATION_IDS.chatNeural, userId: USER_IDS.daniel, type: 'team_chat', groupKey: `team_chat:${TEAM_IDS.neural}`, count: 3, text: '3 new messages in Neural Sync', link: `/teams/${TEAM_IDS.neural}?tab=chat`, createdAt: minutesAgo(64) },
    { id: NOTIFICATION_IDS.raviFollow, userId: USER_IDS.theo, type: 'follow', text: 'Ravi Shah started following you.', link: `/profile/${USER_IDS.ravi}`, createdAt: minutesAgo(30) },
    { id: NOTIFICATION_IDS.chatGreen, userId: USER_IDS.yuki, type: 'team_chat', groupKey: `team_chat:${TEAM_IDS.greenloop}`, count: 2, text: '2 new messages in GreenLoop', link: `/teams/${TEAM_IDS.greenloop}?tab=chat`, createdAt: minutesAgo(121) },
  ];

  for (const notification of notifications) {
    await prisma.notification.upsert({
      where: { id: notification.id },
      update: {},
      create: notification,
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
  await seedFollows();
  await seedMessages();
  await seedNotifications();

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
