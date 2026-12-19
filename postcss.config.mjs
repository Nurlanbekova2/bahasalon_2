// Нужен только webpack (см. scripts/next.mjs). В Turbopack Tailwind подключён в next.config.ts.
const config = {
  plugins: process.env.NEXT_TEST_WASM_DIR ? { "@tailwindcss/postcss": {} } : {},
};

export default config;
