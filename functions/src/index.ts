import { onRequest } from "firebase-functions/v2/https";
// @ts-expect-error compiled output is copied during predeploy
import { app } from "../dist/app.js";

type HttpRequest = {
  method: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  rawBody?: Buffer;
};

type HttpResponse = {
  status: (code: number) => HttpResponse;
  setHeader: (name: string, value: string) => void;
  send: (body?: Buffer) => void;
  end: () => void;
};

const toFetchRequest = (req: HttpRequest) => {
  const host = req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost";
  const protocol = req.headers["x-forwarded-proto"] ?? "https";
  const hostValue = Array.isArray(host) ? host[0] : host;
  const protocolValue = Array.isArray(protocol) ? protocol[0] : protocol;
  const url = `${protocolValue}://${hostValue}${req.url ?? "/"}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((entry) => headers.append(key, entry));
    } else {
      headers.set(key, value);
    }
  }

  const init: RequestInit = {
    method: req.method,
    headers,
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = req.rawBody?.length ? new Uint8Array(req.rawBody) : undefined;
  }

  return new Request(url, init);
};

const sendFetchResponse = async (res: HttpResponse, response: globalThis.Response) => {
  res.status(response.status);
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === "content-length") return;
    res.setHeader(key, value);
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length) {
    res.send(buffer);
    return;
  }

  res.end();
};

export const api = onRequest(
  {
    region: "asia-northeast1",
    memory: "256MiB",
    timeoutSeconds: 30,
  },
  async (req, res) => {
    const response = await app.fetch(toFetchRequest(req));
    await sendFetchResponse(res, response);
  },
);
