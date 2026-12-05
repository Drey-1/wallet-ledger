import { db } from './prisma/db.js';
import { seedSystem } from './seedSystem.js';

seedSystem()
  .catch((error) => {
    console.error('Error seeding the database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
