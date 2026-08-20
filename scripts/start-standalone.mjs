// Portable across shells (no `PORT=3002 node ...` syntax, which cmd.exe
// can't parse) -- sets the port standalone's server.js reads from
// process.env.PORT, then hands off to it.
process.env.PORT ??= "3002";
await import("../.next/standalone/server.js");
