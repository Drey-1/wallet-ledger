import { db } from "../../src/prisma/db.js";
import { seedSystem } from "../../src/seedSystem.js";
import { assertTestDatabase } from "./assertTestDatabase.js";

export async function resetDatabase() {
    assertTestDatabase()

    await db.orm.public.LedgerEntry.where({}).deleteAll()
    await db.orm.public.Transfer.where({}).deleteAll()
    await db.orm.public.Account.where({}).deleteAll() 
    await db.orm.public.User.where({}).deleteAll()

    await seedSystem()
}