import { argon2id } from 'hash-wasm';
import { db } from './prisma/db.js';
import { randomBytes } from 'node:crypto';
import { hashOptions } from './hashOptions.js';

async function seedSystem() {
  const emailSystem = 'system@internal.ledger';

  const existingUser = await db.orm.public.User.whereUnique({
    email: emailSystem,
  }).first();

  if (existingUser) {
    if (existingUser.role !== 'SYSTEM') {
      throw new Error(
        `CRITICAL: The reserved email ${emailSystem} is already in use by a regular user! Stopping the deploy to avoid privilege tampering.`,
      );
    }
    console.log('System user is already created. Skipping the creation');

    const existingAccount = await db.orm.public.Account.first({
      userId: existingUser.id,
      isSystem: true,
    });

    if (!existingAccount) {
      await db.orm.public.Account.create({
        userId: existingUser.id,
        isSystem: true,
        balance: 0n,
      });
      console.log('System Account created successfully.');
    } else {
      console.log('System Account is already created. Skipping the creation');
    }
    return;
  }

  const hashedPassword = await argon2id(
    hashOptions(randomBytes(64).toString('hex')),
  );

  await db.transaction(async (tx) => {
    const systemUser = await tx.orm.public.User.create({
      email: emailSystem,
      passwordHash: hashedPassword,
      role: 'SYSTEM',
    });

    await tx.orm.public.Account.create({
      userId: systemUser.id,
      isSystem: true,
      balance: 0n,
    });

    console.log('System Account created successfully.');
    console.log('System User created:', systemUser.email);
  });
}

seedSystem()
  .catch((error) => {
    console.error('Error seeding the database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
