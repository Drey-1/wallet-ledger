import { INestApplication } from "@nestjs/common";
import request from "supertest";

export async function login(app: INestApplication, user: { email?: string; password?: string }): Promise<request.Response> {
    const userData = { 
        email: user.email, 
        password: user.password 
    };

    const loginResponse = await request(app.getHttpServer())
        .post("/auth/login")
        .send(userData);

    return loginResponse;
}