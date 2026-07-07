import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { app } from "./app.js";

app.use("/*", serveStatic({ root: "./public" }));

const port = Number(process.env.PORT ?? 3000);

console.log(`query-method-bff listening on http://localhost:${port}`);

serve({ fetch: app.fetch, port });
