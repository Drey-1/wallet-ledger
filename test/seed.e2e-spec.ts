import { resetDatabase } from "./helpers/resetDatabase.js"
import { db } from "../src/prisma/db.js"
import { seedSystem } from "../src/seedSystem.js"
import { argon2id } from "hash-wasm"
import { hashOptions } from "../src/hashOptions.js"
import { generateStrongPassword } from "./helpers/strongPassword.js"
import { register } from "./helpers/register.js"
import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./helpers/createTestApp.js"


describe("Seed (e2e)", () => {
    let app: INestApplication;

    beforeAll(async () => {
        app = await createTestApp()
    })

    afterAll(async () => {
        await resetDatabase()
        await app.close()
        await db.close()
    })

    beforeEach(async () => {
        await resetDatabase()
    })

    it("must seed one system user and account", async () => {

        for (let i = 0; i < 3; i++) {
            await seedSystem()
        }

        const systemUser = await db.orm.public.User.where({ role: "SYSTEM" }).all()
        const systemAccounts = await db.orm.public.Account.where({ isSystem: true }).all()

        expect(systemUser.length).toBe(1)
        expect(systemAccounts.length).toBe(1)
    })

    it("must replace system account without duplicating the system user", async () => {
        await db.orm.public.Account.where({
            isSystem: true
        }).delete()

        await seedSystem()

        const systemUser = await db.orm.public.User.where({ role: "SYSTEM" }).all()
        const systemAccounts = await db.orm.public.Account.where({ isSystem: true }).all()

        expect(systemUser.length).toBe(1)
        expect(systemAccounts.length).toBe(1)
    })

    it("must throw fatal error and don't create a system account if the reserved domain is not a system user", async () => {
        await db.orm.public.Account.where({
            isSystem: true
        }).delete()
        await db.orm.public.User.where({
            role: "SYSTEM"
        }).delete()

        await db.orm.public.User.create({
            email: "system@internal.ledger",
            passwordHash: await argon2id(hashOptions(generateStrongPassword())),
            role: "USER"
        })

        await expect(seedSystem()).rejects.toThrow("reserved email")

        const systemAccounts = await db.orm.public.Account.where({ isSystem: true }).all()
        expect(systemAccounts.length).toBe(0)
    })

    it("must remain only one system user and one system account after the restart(clean and seed)", async () => {
        for(let i = 0; i < 3 ; i++) {
            const {response} = await register(app)
            expect(response.status).toBe(201)
        }
        await resetDatabase()

        const allUsers = await db.orm.public.User.where({}).all()
        const allAccounts = await db.orm.public.Account.where({}).all()
        const allTransfers = await db.orm.public.Transfer.where({}).all()
        const allLedgerEntries = await db.orm.public.LedgerEntry.where({}).all()

        expect(allUsers.length).toBe(1)
        expect(allAccounts.length).toBe(1)
        expect(allTransfers.length).toBe(0)
        expect(allLedgerEntries.length).toBe(0)

        expect(allUsers[0].role).toBe("SYSTEM")
        expect(allAccounts[0].isSystem).toBe(true)
    })
})