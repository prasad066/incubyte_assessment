import "./config/load-env.js";
import { createDatabase } from "./config/db.js";
import { createApp } from "./app.js";
const db = createDatabase();
const server = createApp(db).listen(Number(process.env.PORT || 3000), () =>
  console.log("Eventora API listening"),
);
function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
