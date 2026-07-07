import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  metricsOptionsHandler,
  queryMetricsHandlers,
} from "./handlers/metrics.js";

export const createApp = () => {
  const app = new Hono();

  app.get("/ping", (c) => c.text("pong"));

  app.options("/metrics", ...metricsOptionsHandler);
  app.on("QUERY", "/metrics", ...queryMetricsHandlers);

  app.use(
    "*",
    cors({
      origin: "*",
      allowMethods: ["GET", "OPTIONS", "QUERY"],
      allowHeaders: ["Content-Type", "Accept-Query"],
      exposeHeaders: ["Allow", "Accept-Query"],
    }),
  );

  return app;
};

export const app = createApp();
