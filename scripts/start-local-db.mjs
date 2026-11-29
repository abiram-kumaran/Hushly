// Starts an embedded PostgreSQL 16 on port 5433 (no admin needed),
// then keeps running until killed. Use with `npm run local:db`.
import EmbeddedPostgres from "embedded-postgres";

const pg = new EmbeddedPostgres({
  databaseDir: "./.local-pgdata",
  user: "hushly",
  password: "hushly",
  port: 5433,
  persistent: true,
});

await pg.initialise();
await pg.start();
await pg.createDatabase("hushly").catch((e) => {
  if (!String(e).includes("already exists")) throw e;
});
console.log("PostgreSQL running on localhost:5433 (db: hushly, user: hushly)");
// keep alive
setInterval(() => {}, 1 << 30);
