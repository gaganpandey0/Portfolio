import readline from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import '../config/env.js';
import { prisma } from '../lib/prisma.js';

async function promptHidden(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(question);
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function main() {
  const email = (process.env.ADMIN_EMAIL || (await promptHidden('Admin email: '))).toLowerCase();
  const displayName = process.env.ADMIN_NAME || 'Gagan Pandey';
  const password =
    process.env.ADMIN_INITIAL_PASSWORD || (await promptHidden('Admin password (min 12 chars): '));

  if (!email || !password || password.length < 12) {
    console.error('Valid email and password (min 12 chars) are required.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, displayName, passwordHash, isActive: true },
    update: { displayName, passwordHash, isActive: true, passwordChangedAt: new Date() },
  });

  console.log(`Administrator account ready for ${user.email} (${user.id})`);
}

main()
  .catch((err) => {
    console.error('Failed to create admin user:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
