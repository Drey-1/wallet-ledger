import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./helpers/createTestApp.js"
import { resetDatabase } from "./helpers/resetDatabase.js"
import { register } from "./helpers/register.js"
import { login } from "./helpers/login.js"
import request from "supertest";
import jwt from "jsonwebtoken"; 
import { db } from "../src/prisma/db.js"
import { expectNoSecrets } from "./helpers/expectNoSecrets.js"

describe("Me / Auth-Guard (e2e)", () => {
    const TOKEN_SECRET = process.env.JWT_ACCESS_SECRET
    let app: INestApplication
    let reusableID: string
    beforeAll(async () => {
        await resetDatabase()
        app = await createTestApp()
        const {response,usedUserData} = await register(app)
        expect(response.status).toBe(201)
        const user = await db.orm.public.User.whereUnique({email: usedUserData.email}).first()
        if(!user){throw new Error("Default user wasn't created")}
        reusableID = user.id

    })
    afterAll(async () => {
        await app.close()
        await resetDatabase()
        await db.close()
    })

    it("must return 200 with the user information when the correct pattern is done", async () => {
        const {response, usedUserData} = await register(app)
        expect(response.status).toBe(201)

        const authResponse = await login(app, usedUserData)
        expect(authResponse.status).toBe(200)

        const user = await db.orm.public.User.whereUnique({email: usedUserData.email}).first()

        const token = authResponse.body.accessToken
        const meResponse = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token}`)

        expect(meResponse.status).toBe(200)
        expect(Object.keys(meResponse.body).sort()).toEqual(["email","id",])
        expect(meResponse.body.email).toBe(usedUserData.email)
        expect(meResponse.body.id).toBe(user?.id)
        expectNoSecrets(meResponse.text)
    })

    it("must return 401 when the Authorization header is empty", async () => {
        const withoutHeader = await request(app.getHttpServer()).get("/auth/me")

        expect(withoutHeader.status).toBe(401)
    })

    it("must return 401 when the Authorization don't init with 'Bearer '", async () => {
        const {response, usedUserData} = await register(app)
        expect(response.status).toBe(201)

        const authResponse = await login(app, usedUserData)
        expect(authResponse.status).toBe(200)

        const withoutBearerPattern = await request(app.getHttpServer()).get("/auth/me").set("Authorization", "Token " + authResponse.body.accessToken)

        expect(withoutBearerPattern.status).toBe(401)
    })

    it("must return 401 when receive a false token", async () => {
        const junkyToken = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer abc123xyz.invalid.token`)

        expect(junkyToken.status).toBe(401)
    })

    it("must return 401 when the token is cheated", async () => {
        const {response, usedUserData} = await register(app)
        expect(response.status).toBe(201)

        const authResponse = await login(app, usedUserData)
        expect(authResponse.status).toBe(200)

        const tokenParts = authResponse.body.accessToken.split(".")
        const payloadJson = Buffer.from(tokenParts[1],"base64url").toString()
        const payload = JSON.parse(payloadJson)
        payload.sub = reusableID
        const cheat = payload.toString("base64url")
        const cheatedToken = tokenParts[0] + "." + cheat + "." + tokenParts[2]

        const cheatedTokenRes = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${cheatedToken}`)

        expect(cheatedTokenRes.status).toBe(401)
    })

    it("must return 401 when the token is expired", async () => {
        const token = jwt.sign(
              { sub: reusableID },
              TOKEN_SECRET!,
              { expiresIn: -10},
            );
        const expiredToken = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token}`)
        expect(expiredToken.status).toBe(401)
    })

    it("must return 401 when the token has been created with a different secret", async () => {
        const token = jwt.sign(
              { sub: reusableID },
              "sercretThatIsDifferentFromTheOneInTheEnv",
              { expiresIn: '15min'},
            );
        const differentSecretToken = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token}`)
        expect(differentSecretToken.status).toBe(401)
    })

    it("must return 401 when the token has been created with a different algorithm", async () => {
        const token1 = jwt.sign(
            { sub: reusableID },
            TOKEN_SECRET!,
            { expiresIn: '15min', algorithm: 'none' },
        );
        const token2 = jwt.sign(
            { sub: reusableID },
            TOKEN_SECRET!,
            { expiresIn: '15min', algorithm: 'HS512' },
        );

        const differentAlgorithmToken1 = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token1}`)
        const differentAlgorithmToken2 = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token2}`)


        expect(differentAlgorithmToken1.status).toBe(401)
        expect(differentAlgorithmToken2.status).toBe(401)
        expect(differentAlgorithmToken1.body).toEqual(differentAlgorithmToken2.body)
    })
    
    it("must return 401 when the token has been created without sub attribute", async () => {
        const token = jwt.sign({},TOKEN_SECRET!,);

        const differentAlgorithmToken2 = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${token}`)

        expect(differentAlgorithmToken2.status).toBe(401)
    })

    it("must return 401 when the token belongs to a user that no longer exists", async () => {
        const {response, usedUserData} = await register(app)
        expect(response.status).toBe(201)

        const authResponse = await login(app, usedUserData)
        expect(authResponse.status).toBe(200)

        await db.orm.public.User.whereUnique({ email: usedUserData.email }).delete()

        const nonExistentUserToken = await request(app.getHttpServer()).get("/auth/me").set("Authorization", `Bearer ${authResponse.body.accessToken}`)

        expect(nonExistentUserToken.status).toBe(401)
    })
})