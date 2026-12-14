import { INestApplication } from "@nestjs/common"
import request from "supertest"
import { createTestApp } from "./helpers/createTestApp.js"
import { resetDatabase } from "./helpers/resetDatabase.js"
import { register } from "./helpers/register.js"
import { login } from "./helpers/login.js"
import { generateStrongPassword } from "./helpers/strongPassword.js"
import { db } from "../src/prisma/db.js"
import { argon2id } from "hash-wasm"
import { hashOptions } from "../src/hashOptions.js"
import jwt from "jsonwebtoken"
import { expectNoSecrets } from "./helpers/expectNoSecrets.js"
import { generateEmail } from "./helpers/uniqueEmail.js"

describe("Login (e2e)", () => {
    let app: INestApplication
    let reusableUser: {email: string, password: string}
    beforeAll(async () => {
        await resetDatabase()
        app = await createTestApp()
        const res = await register(app)
        expect(res.response.status).toBe(201)
        reusableUser = res.usedUserData
    })
    afterAll(async () => {
        await app.close()
        await resetDatabase()
        await db.close()
    })

    it("must return 200 with token when the correct pattern is done", async () => {
        const authResponse = await login(app, reusableUser)

        expect(authResponse.status).toBe(200)
        expectNoSecrets(authResponse.text)
        expect(authResponse.body).toHaveProperty("accessToken")
        expect(typeof authResponse.body.accessToken).toBe("string")

        const user = await db.orm.public.User.whereUnique({email: reusableUser.email}).first()

        const token = authResponse.body.accessToken
        const decoded = jwt.decode(token, {complete: true})
        const verified = jwt.verify(token,process.env.JWT_ACCESS_SECRET!)

        if (typeof verified === "string" || !verified.exp || !verified.iat) {
            throw new Error("Payload without exp/iat");
        }

        expect(decoded?.header.alg).toBe("HS256")
        expect(verified.sub).toBe(user?.id)   
        expect(verified.exp - verified.iat).toBe(900);
        expect(Object.keys(verified).sort()).toEqual(["exp", "iat", "sub"])

    })

    it("must return the same body when a nonexistent user and a wrong password is used", async () => {
        const strongPassword = generateStrongPassword()
        const authResponse1 = await login(app, {
            email: "nonexistent@example.com",
            password: strongPassword
        })

        const authResponse2 = await login(app, {
            email: reusableUser.email,
            password: strongPassword
        })

        expect(authResponse1.status).toBe(401)
        expect(authResponse1.status).toEqual(authResponse2.status)
        expect(authResponse1.body).toEqual(authResponse2.body)
        expectNoSecrets(authResponse1.text)
        expectNoSecrets(authResponse2.text)
    })

    it("must not be possible to login with the system user", async () => {
        await db.orm.public.User.create({
                email: "system@example.com",
                passwordHash: await argon2id(hashOptions("systempassword")),
                role: "SYSTEM"
        })
        const systemResponse = await login(app, {
            email: "system@example.com",
            password: "systempassword"
        })

        const nonexistentResponse = await login(app, {
            email: "nonexistent@example.com",
            password: "abc123"
        })

        expect(systemResponse.status).toBe(401)
        expect(systemResponse.body).toEqual(nonexistentResponse.body)
    })

    it("must not apply the weak password rule", async () => {
        const email = generateEmail()
        await db.orm.public.User.create({
                email,
                passwordHash: await argon2id(hashOptions("abc")),
        })

        const wrongTry = await login(app, {
            email: reusableUser.email,
            password: "123abc"
        })
        const successTry = await login(app, {
            email,
            password: "abc"
        })

        expect(wrongTry.status).toBe(401)
        expect(successTry.status).toBe(200)
    })

    it.each([
        {name: "empty body", payload:{}},
        {name: "missing email", payload:{password:generateStrongPassword(),}},
        {name: "missing password", payload:{email:generateEmail(),}},
        {name: "null email", payload:{email:null, password:generateStrongPassword(),}},
        {name: "null password", payload:{email:generateEmail(), password:null,}},
        {name: "numeric email", payload:{email:123456, password:generateStrongPassword(),}},
        {name: "empty password string", payload:{email:generateEmail(), password:"",}},
        {name: "empty email string", payload:{email:"", password:generateStrongPassword(),}},
        {name: "extra atributes", payload:{email:generateEmail(), password:generateStrongPassword(), role: "SYSTEM"}},
        {name: "huge password", payload:{email:generateEmail(), password:"Aa1!".repeat(2500),}},
    ])("must reject returning 400: $name", async ({payload}) => {
        const authResponse = await request(app.getHttpServer()).post('/auth/login').send(payload)

        expect(authResponse.status).toBe(400)
    })

    it("must standardize the email", async () => {
        const registerRes = await register(app, {email: generateEmail().toLowerCase()})
        expect(registerRes.response.status).toBe(201)

        const emailUpperWithoutTrim = " " + registerRes.usedUserData.email.toUpperCase() + " "
        const loginRes = await login(app, {email: emailUpperWithoutTrim, password: registerRes.usedUserData.password})

        expect(loginRes.status).toBe(200)
    })
})