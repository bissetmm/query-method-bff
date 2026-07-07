import { zValidator } from "@hono/zod-validator";
import { createFactory } from "hono/factory";
import * as z from "zod";
import { sampleMetrics } from "../data/sample-metrics.js";

const RlsContextSchema = z
  .object({
    tenantId: z.string().min(1),
    organizationIds: z.array(z.number().int()).optional(),
    locationIds: z.array(z.number().int()).optional(),
  })
  .strict();

const MetricsFilterSchema = z
  .object({
    dateRange: z
      .object({
        start: z.string(),
        end: z.string(),
      })
      .strict()
      .optional(),
    regionIds: z.array(z.number().int()).optional(),
    assetTypes: z.array(z.string()).optional(),
    serialNumber: z.string().optional(),
    limit: z.number().int().positive().max(100).optional(),
  })
  .strict();

const QueryMetricsRequestSchema = z
  .object({
    rls: RlsContextSchema,
    filter: MetricsFilterSchema.optional(),
  })
  .strict();

const factory = createFactory();

const queryHeaders = {
  "Accept-Query": "application/json",
};

export const queryMetricsHandlers = factory.createHandlers(
  async (c, next) => {
    const contentType = c.req.header("content-type") ?? "";

    if (contentType && !contentType.includes("application/json")) {
      return c.json({ error: "Unsupported Media Type" }, 415);
    }

    await next();
  },
  zValidator("json", QueryMetricsRequestSchema, (result, c) => {
    if (!result.success) {
      return c.json({ error: "Invalid request body", details: result.error.flatten() }, 400);
    }
  }),
  async (c) => {
    const { rls, filter } = c.req.valid("json");

    const metrics = sampleMetrics
      .applyRls(rls)
      .filterBy(filter ?? {})
      .sortByDateDesc()
      .take(filter?.limit);

    return c.json(
      {
        method: c.req.method,
        rlsApplied: rls,
        summary: metrics.summarize(),
        rows: metrics.toJSON(),
      },
      200,
      queryHeaders,
    );
  },
);

export const metricsOptionsHandler = factory.createHandlers(async (c) => {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: "QUERY, OPTIONS",
      "Accept-Query": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "QUERY, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept-Query",
    },
  });
});
