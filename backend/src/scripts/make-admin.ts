import 'dotenv/config';
import { prisma } from '../config/db';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error('Usage: npm run make-admin -- <email>');
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, role: true } });
  if (!user) {
    throw new Error(`No user exists with the email ${email}.`);
  }

  if (user.role === 'admin') {
    console.log(`${user.email} is already an admin.`);
    return;
  }

  await prisma.user.update({ where: { id: user.id }, data: { role: 'admin' } });
  console.log(`${user.email} is now an admin.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
