import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../server/src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding CareerLens SQLite database...');

  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
  const demoPasswordHash = await bcrypt.hash('DemoUser123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@careerlens.local' },
    create: {
      email: 'admin@careerlens.local',
      fullName: 'CareerLens Admin',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      emailVerified: true,
      profile: {
        create: {
          headline: 'Platform Administrator',
          currentTitle: 'System Admin',
          location: 'Remote',
        },
      },
    },
    update: {},
  });

  const demo = await prisma.user.upsert({
    where: { email: 'demo@careerlens.local' },
    create: {
      email: 'demo@careerlens.local',
      fullName: 'Alex Rivera',
      passwordHash: demoPasswordHash,
      role: 'JOB_SEEKER',
      emailVerified: true,
      profile: {
        create: {
          headline: 'Full-Stack TypeScript & React Engineer',
          bio: 'Computer science graduate building clean, scalable web applications with React, Node.js, and SQL databases.',
          location: 'Bengaluru, India',
          currentTitle: 'Software Developer',
          targetRole: 'Senior Full-Stack Engineer',
          experienceYears: 2,
          githubUrl: 'https://github.com/example',
          linkedinUrl: 'https://linkedin.com/in/example',
        },
      },
    },
    update: {},
  });

  const catalogSkills = [
    { name: 'TypeScript', category: 'TECHNICAL' },
    { name: 'React', category: 'TECHNICAL' },
    { name: 'Node.js', category: 'TECHNICAL' },
    { name: 'SQLite', category: 'TECHNICAL' },
    { name: 'Prisma', category: 'TOOL' },
    { name: 'Docker', category: 'TOOL' },
    { name: 'System Design', category: 'DOMAIN' },
    { name: 'AWS', category: 'TOOL' },
    { name: 'Communication', category: 'SOFT' },
    { name: 'Testing', category: 'TECHNICAL' },
  ];

  const skillRecords = [];
  for (const s of catalogSkills) {
    const rec = await prisma.skill.upsert({
      where: { name: s.name },
      create: s,
      update: {},
    });
    skillRecords.push(rec);
  }

  for (const [idx, s] of skillRecords.slice(0, 6).entries()) {
    await prisma.userSkill.upsert({
      where: { userId_skillId: { userId: demo.id, skillId: s.id } },
      create: {
        userId: demo.id,
        skillId: s.id,
        status: idx < 3 ? 'PROFICIENT' : idx < 5 ? 'FAMILIAR' : 'LEARNING',
        proficiency: idx < 3 ? 88 : idx < 5 ? 65 : 35,
        priority: idx >= 4 ? 'HIGH' : 'MEDIUM',
        source: 'MANUAL',
      },
      update: {},
    });
  }

  const catalogJobsCount = await prisma.jobDescription.count({ where: { isCatalog: true } });
  if (catalogJobsCount === 0) {
    await prisma.jobDescription.createMany({
      data: [
        {
          title: 'Full-Stack TypeScript Engineer',
          company: 'Northstar Cloud',
          location: 'Remote',
          workMode: 'REMOTE',
          experienceLevel: 'MID',
          salaryRange: '$95k - $125k',
          description: 'Build reliable SaaS dashboards using React, TypeScript, Node.js, Express, REST APIs, Prisma ORM, and SQL databases. Experience with Docker, automated testing, and CI/CD is a strong plus.',
          requiredSkills: JSON.stringify(['TypeScript', 'React', 'Node.js', 'REST API', 'SQL']),
          preferredSkills: JSON.stringify(['Docker', 'Prisma', 'CI/CD', 'Testing']),
          isCatalog: true,
        },
        {
          title: 'Frontend React Developer',
          company: 'Horizon Analytics',
          location: 'Bengaluru, India',
          workMode: 'HYBRID',
          experienceLevel: 'ENTRY',
          salaryRange: '₹10L - ₹16L',
          description: 'Create accessible, responsive data visualization interfaces with React, TypeScript, Tailwind CSS, TanStack Query, and Recharts. Collaborate with backend teams on REST integrations.',
          requiredSkills: JSON.stringify(['React', 'TypeScript', 'Tailwind CSS', 'HTML', 'CSS']),
          preferredSkills: JSON.stringify(['Vitest', 'Playwright', 'Git']),
          isCatalog: true,
        },
        {
          title: 'Backend Node.js Engineer',
          company: 'PulsePay Systems',
          location: 'Hyderabad, India',
          workMode: 'ONSITE',
          experienceLevel: 'MID',
          salaryRange: '₹16L - ₹24L',
          description: 'Design secure APIs and services in Node.js, TypeScript, and SQL. Focus on authentication, rate limiting, observability, Docker containers, and AWS deployments.',
          requiredSkills: JSON.stringify(['Node.js', 'TypeScript', 'SQL', 'REST API', 'Docker']),
          preferredSkills: JSON.stringify(['AWS', 'System Design', 'Redis']),
          isCatalog: true,
        },
      ],
    });
  }

  const appCount = await prisma.jobApplication.count({ where: { userId: demo.id } });
  if (appCount === 0) {
    const sampleApps = [
      { company: 'Northstar Cloud', role: 'Full-Stack TypeScript Engineer', status: 'INTERVIEW', location: 'Remote', workMode: 'REMOTE', priority: 'HIGH' },
      { company: 'Horizon Analytics', role: 'Frontend React Developer', status: 'APPLIED', location: 'Bengaluru', workMode: 'HYBRID', priority: 'MEDIUM' },
      { company: 'PulsePay Systems', role: 'Backend Node.js Engineer', status: 'ASSESSMENT', location: 'Hyderabad', workMode: 'ONSITE', priority: 'HIGH' },
      { company: 'Acme FinTech', role: 'Software Engineer', status: 'WISHLIST', location: 'Remote', workMode: 'REMOTE', priority: 'LOW' },
    ];
    for (const a of sampleApps) {
      const created = await prisma.jobApplication.create({
        data: { ...a, userId: demo.id, appliedDate: a.status === 'WISHLIST' ? null : new Date() },
      });
      await prisma.applicationStatusHistory.create({
        data: { applicationId: created.id, fromStatus: null, toStatus: a.status, note: 'Seeded sample record.' },
      });
    }
  }

  const goalCount = await prisma.learningGoal.count({ where: { userId: demo.id } });
  if (goalCount === 0) {
    await prisma.learningGoal.create({
      data: {
        userId: demo.id,
        title: 'Master Docker & Production CI/CD',
        description: 'Build containerized full-stack apps and automated GitHub Actions workflows.',
        skillName: 'Docker',
        priority: 'HIGH',
        progress: 50,
        status: 'IN_PROGRESS',
        resources: JSON.stringify([{ title: 'Docker Official Docs', url: 'https://docs.docker.com', type: 'DOCS' }]),
        milestones: {
          create: [
            { title: 'Write multi-stage Dockerfile', isCompleted: true, completedAt: new Date(), orderIndex: 0 },
            { title: 'Configure Docker Compose with persistent volume', isCompleted: false, orderIndex: 1 },
          ],
        },
      },
    });
  }

  const notifCount = await prisma.notification.count({ where: { userId: demo.id } });
  if (notifCount === 0) {
    await prisma.notification.create({
      data: {
        userId: demo.id,
        type: 'SYSTEM',
        title: 'Sample Workspace Ready',
        message: 'Explore your dashboard, upload a real PDF/DOCX resume, or test Job Matching right away.',
        link: '/dashboard',
      },
    });
  }

  console.log(`Seed complete! Admin: ${admin.email} | Demo: ${demo.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
