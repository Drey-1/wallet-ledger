import { db } from './prisma/db';
import { seedSystem } from './seedSystem';

seedSystem()
  .catch((error) => {
    console.error('Error seeding the database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
