import readline from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import '../config/env.js';
import { prisma } from '../lib/prisma.js';

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const email = (process.env.ADMIN_EMAIL || (await rl.question('Admin email: '))).toLowerCase();
    const newPassword =
      process.env.ADMIN_NEW_PASSWORD || (await rl.question('New password (min 12 chars): '));

    if (!email || newPassword.length < 12) {
      console.error('Email and new password (min 12 chars) are required.');
      process.exit(1);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.error(`No administrator found for ${email}`);
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const now = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, passwordChangedAt: now },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    console.log(`Password updated and all sessions revoked for ${email}`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
