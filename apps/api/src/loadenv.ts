import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// Load the monorepo-root .env regardless of the workspace cwd that npm sets
// when running `npm -w <pkg> run dev`. Imported first in the entry file so it
// runs before any module that reads process.env (env.ts, @waasw/db, etc.).
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../../.env") });
