import { randomBytes } from "crypto";

export function generateEmail() {
    const salt = randomBytes(8).toString("hex")
    return `user-${salt}@test.com`
} 