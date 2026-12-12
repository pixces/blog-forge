/**
 * Drop the machine owner's model credentials before any SDK code loads.
 * The web desk accepts a key on each request and must not fall back to
 * CURSOR_API_KEY, a key file, a service account, or a saved login.
 */
const ownerCredentialEnv = [
  "GROK_BUILD_API_KEY",
  "CURSOR_API_KEY",
  "CURSOR_API_KEY_FILE",
  "CURSOR_SERVICE_ACCOUNT_KEY",
] as const;

for (const name of ownerCredentialEnv) {
  delete process.env[name];
}

export {};

await import("./main.ts");
