import request from "supertest"
import { createTestApp } from "./helpers/createTestApp.js"
import { db } from "../src/prisma/db.js"
import { generateEmail } from "./helpers/uniqueEmail.js"
import { INestApplication } from "@nestjs/common"
import { generateStrongPassword } from "./helpers/strongPassword.js"
import { resetDatabase } from "./helpers/resetDatabase.js"
import { register } from "./helpers/register.js"
import { expectNoSecrets } from "./helpers/expectNoSecrets.js"

describe("Register (e2e)", () => {
    let app: INestApplication
    beforeAll(async () => {
        await resetDatabase()
        app = await createTestApp()
    })
    afterAll(async () => {
        await app.close()
        await resetDatabase()
        await db.close()
    })

    it("must return 201 when the correct pattern is done", async () => {
        const {response, usedUserData} = await register(app)
        expect(response.status).toBe(201)

        const createdUser = await db.orm.public.User.whereUnique({
            email: usedUserData.email
        }).first()

        expect(createdUser).toBeTruthy()
        expect(createdUser?.role).toBe("USER")
        expect(createdUser?.passwordHash).toContain("$argon2id$")
    })

    it("must create different hash for the same password", async () => {
        const password = generateStrongPassword()

        const {response: res1, usedUserData: data1} = await register(app,{
            password,
        })
        const {response: res2, usedUserData: data2 } = await register(app,{
            password,
        })

        expect(res1.status).toBe(201)
        expect(res2.status).toBe(201)

        const createdUser1 = await db.orm.public.User.whereUnique({ email: data1.email }).first()
        const createdUser2 = await db.orm.public.User.whereUnique({ email: data2.email }).first()

        expect(typeof createdUser1?.passwordHash).toBe("string")
        expect(typeof createdUser2?.passwordHash).toBe("string")
        expect(createdUser1?.passwordHash).not.toBe(createdUser2?.passwordHash)
    })

    it("must standardize the input emails", async () => {
        const builtIn = generateEmail()
        const email = `  A${builtIn} `
        const normalizedEmail = email.trim().toLowerCase()

        const {response} = await register(app,{email})

        expect(response.status).toBe(201)

        const createdUser = await db.orm.public.User.whereUnique({ email: normalizedEmail }).first()

        expect(createdUser).toBeTruthy()
        expect(createdUser?.email).toBe(`a${builtIn}`)
    })

    it("must return 409 when trying to register with an existent email with different case", async () => {
        const builtInEmail = generateEmail()
        const email = "A" + builtInEmail

        const {response: res1} = await register(app,{email})

        expect(res1.status).toBe(201)

        const {response: res2} = await register(app,{email: "a" + builtInEmail})

        expect(res2.status).toBe(409)
        expectNoSecrets(res2.text)
    })

    it("must not register email with the system domain: 'internal.ledger'", async () => {
        const email = "user@internal.ledger"
        const upperEmail = email.toUpperCase()

        const preTry = await db.orm.public.User.where({}).all()

        const {response: res1} = await register(app,{email})
        const {response: res2} = await register(app,{email: upperEmail})

        const posTry = await db.orm.public.User.where({}).all()

        expect(res1.status).toBe(400)
        expect(res2.status).toBe(400)
        expect(preTry.length).toBe(posTry.length)
    })

    it.each([
        {name: "empty email",payload: { email: "", password: generateStrongPassword() }},
        {name: "invalid email",payload: { email: "invalid-email", password: generateStrongPassword() }},
        {name: "weak password",payload: { email: generateEmail(), password: "weak" }},
        {name: "no email",payload: {password: generateStrongPassword()}},
        {name: "number email",payload: {email: 123414, password: generateStrongPassword()}},
        {name: "system register",payload: {email:generateEmail(),password: generateStrongPassword(), role: "SYSTEM", isSystem: true}},
        {name: "empty body", payload: {}},
        {name: "null email", payload: { email: null, password: generateStrongPassword()}},
        {name: "null password", payload: { email: generateEmail(), password: null}},
    ])("must reject: $name", async ({payload}) => {
        const res = await request(app.getHttpServer()).post('/auth/register').send(payload)

        expect(res.status).toBe(400)
    })

    it("must reject huge emails and passwords", async () => {
        const hugeEmail = "a".repeat(1000) + "@example.com"
        const hugePassword = "Aa1!".repeat(1000)

        const {response:hugePasswordRes} = await register(app,{password:hugePassword})

        const {response:hugeEmailRes} = await register(app,{email:hugeEmail})

        expect(hugePasswordRes.status).toBe(400)
        expect(hugeEmailRes.status).toBe(400)
        expectNoSecrets(hugeEmailRes.text)
    })

    it("must not return any secret when user is created",async () => {
        const {response} = await register(app)
        expectNoSecrets(response.text)
        expect(()=> expectNoSecrets('{"passwordHash":"$argon2id$x"}')).toThrow()
    })
})