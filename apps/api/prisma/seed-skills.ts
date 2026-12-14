import path from 'node:path';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { SKILL_CATEGORIES_SEED, SKILL_DESCRIPTIONS_SEED } from './seed-data.js';

config({ path: path.resolve(process.cwd(), '../../.env') });

const prisma = new PrismaClient();

async function main() {
  const seededSlugs = SKILL_CATEGORIES_SEED.flatMap((category) =>
    category.skills.map((skill) => skill.slug),
  );
  if (seededSlugs.some((slug) => !SKILL_DESCRIPTIONS_SEED[slug])) {
    throw new Error('Every seeded skill must have a description.');
  }

  await prisma.$transaction(
    async (tx) => {
      for (const categoryData of SKILL_CATEGORIES_SEED) {
        const category = await tx.skillCategory.upsert({
          where: { slug: categoryData.slug },
          update: {
            name: categoryData.name,
            description: categoryData.description,
            displayOrder: categoryData.displayOrder,
          },
          create: {
            name: categoryData.name,
            slug: categoryData.slug,
            description: categoryData.description,
            displayOrder: categoryData.displayOrder,
            isVisible: true,
          },
        });

        for (const skillData of categoryData.skills) {
          await tx.skill.upsert({
            where: { slug: skillData.slug },
            update: {
              categoryId: category.id,
              name: skillData.name,
              description: SKILL_DESCRIPTIONS_SEED[skillData.slug],
              iconKey: skillData.iconKey,
              displayOrder: skillData.displayOrder,
            },
            create: {
              categoryId: category.id,
              name: skillData.name,
              slug: skillData.slug,
              description: SKILL_DESCRIPTIONS_SEED[skillData.slug],
              iconKey: skillData.iconKey,
              displayOrder: skillData.displayOrder,
              isVisible: true,
            },
          });
        }
      }

      const expectedCategories = new Map(
        SKILL_CATEGORIES_SEED.flatMap((category) =>
          category.skills.map((skill) => [skill.slug, category.slug] as const),
        ),
      );
      const savedSkills = await tx.skill.findMany({
        where: { slug: { in: [...expectedCategories.keys()] } },
        select: { slug: true, category: { select: { slug: true } } },
      });
      if (
        savedSkills.length !== expectedCategories.size ||
        savedSkills.some((skill) => expectedCategories.get(skill.slug) !== skill.category.slug)
      ) {
        throw new Error('Skill seed verification failed; the transaction was rolled back.');
      }
    },
    { timeout: 60_000 },
  );

  const [categories, skills] = await Promise.all([
    prisma.skillCategory.count(),
    prisma.skill.count(),
  ]);
  console.log(`Skills synchronized: ${categories} categories, ${skills} skills.`);
}

main()
  .catch((error) => {
    console.error('Skill synchronization failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
