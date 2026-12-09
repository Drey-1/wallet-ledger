import { INestApplication } from "@nestjs/common";
import { generateStrongPassword } from "./strongPassword.js";
import { generateEmail } from "./uniqueEmail.js";
import request from "supertest";

export async function register(app: INestApplication, user?: { email?: string; password?: string }): Promise<{ response: request.Response; usedUserData: { email: string; password: string } }> {
    const userData = { 
        email: user?.email || generateEmail(), 
        password: user?.password || generateStrongPassword() 
    };

    const response = await request(app.getHttpServer())
        .post("/auth/register")
        .send(userData);
    
    return { response, usedUserData: userData };
}