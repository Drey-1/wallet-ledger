export function expectNoSecrets(res: string) {
    const hasHashAtribute = res.includes("passwordHash")
    const hasHashValue = res.includes("$argon2")
    
    expect(hasHashAtribute).toBe(false)
    expect(hasHashValue).toBe(false)
}