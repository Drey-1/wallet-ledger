export function assertTestDatabase() {
    const dbURL = process.env.DATABASE_URL || ""

    let parsedUrl: URL
    try {
        parsedUrl = new URL(dbURL)
    } catch (error) {
        throw new Error(
            'FATAL ERROR: Invalid DATABASE_URL format. Aborting to protect the development bank.'
        )
    }

    const dbName = parsedUrl.pathname.replace(/^\//, "")
    const dbHost = parsedUrl.hostname

    const isValidDatabase = dbName === "wallet_test"
    const isValidHost = dbHost === "localhost" || dbHost === "127.0.0.1"

    if (!isValidDatabase || !isValidHost) {
        throw new Error(
            'FATAL ERROR: The test DATABASE_URL must point to a local "wallet_test" database. Aborting to protect the development bank.'
        )
    }
}