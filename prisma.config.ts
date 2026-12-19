import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Не env(): `prisma generate` и `validate` должны работать и без .env (CI).
    url: process.env.DATABASE_URL ?? "",
  },
});
