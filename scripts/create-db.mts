/** Creates the database named in DATABASE_URL if it does not exist yet.  npm run db:create */
import "dotenv/config";
import postgres from "postgres";

const url = new URL(process.env.DATABASE_URL!);
const name = decodeURIComponent(url.pathname.slice(1));
url.pathname = "/postgres";

const sql = postgres(url.toString(), { max: 1 });
const [row] = await sql`select 1 from pg_database where datname = ${name}`;
if (row) {
  console.log(`Database "${name}" already exists.`);
} else {
  await sql.unsafe(`create database "${name.replace(/"/g, '""')}"`);
  console.log(`Database "${name}" created.`);
}
await sql.end();
