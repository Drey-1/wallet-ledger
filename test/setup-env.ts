import * as path from "node:path"
import * as dotenv from "dotenv"
import { assertTestDatabase } from "./helpers/assertTestDatabase.js"

const envTestPath = path.resolve(__dirname, "../.env.test")
process.env.DOTENV_CONFIG_PATH = envTestPath
process.env.DOTENV_CONFIG_QUIET = "true"

dotenv.config({ path: envTestPath, quiet: true })

assertTestDatabase()