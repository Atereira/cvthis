import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createCvUploadForm, parseCv, saveCv } from "../api/profile.ts";
import { getSuggestions } from "../api/suggestions.ts";
import { tailorCv } from "../api/tailor.ts";
import type { ApiEvent, ApiHandler } from "../api/core/with-errors.ts";
import { env } from "../env.ts";
import { log } from "../utils/helpers.ts";

const routes: Record<string, ApiHandler> = {
  "GET /suggestions": getSuggestions,
  "POST /suggestions/{jobId}/tailor": tailorCv,
  "POST /profile/cv/upload-form": createCvUploadForm,
  "POST /profile/cv/parse": parseCv,
  "PUT /profile/cv": saveCv,
};

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
};

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString("utf8");
}

async function toLambdaEvent(request: IncomingMessage): Promise<ApiEvent> {
  const url = new URL(request.url ?? "/", "http://localhost");
  const method = request.method ?? "GET";
  const body = await readBody(request);

  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === "string") {
      headers[name] = value;
    }
  }

  const event = {
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    headers,
    queryStringParameters: Object.fromEntries(url.searchParams),
    body,
    isBase64Encoded: false,
    requestContext: { http: { method, path: url.pathname } },
  };

  return event as unknown as ApiEvent;
}

type MatchedRoute = {
  handler: ApiHandler;
  pathParameters: Record<string, string>;
};

function matchRoute(method: string, path: string): MatchedRoute | undefined {
  const pathParts = path.split("/");

  for (const [routeKey, handler] of Object.entries(routes)) {
    const [routeMethod, routePath] = routeKey.split(" ");
    if (routeMethod !== method || routePath === undefined) {
      continue;
    }

    const routeParts = routePath.split("/");
    if (routeParts.length !== pathParts.length) {
      continue;
    }

    const pathParameters: Record<string, string> = {};
    let matches = true;
    routeParts.forEach((routePart, index) => {
      const pathPart = pathParts[index] ?? "";
      if (routePart.startsWith("{") && routePart.endsWith("}")) {
        pathParameters[routePart.slice(1, -1)] = decodeURIComponent(pathPart);
      } else if (routePart !== pathPart) {
        matches = false;
      }
    });

    if (matches) {
      return { handler, pathParameters };
    }
  }

  return undefined;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  if (request.method === "OPTIONS") {
    response.writeHead(204, corsHeaders);
    response.end();
    return;
  }

  const event = await toLambdaEvent(request);
  const route = matchRoute(event.requestContext.http.method, event.rawPath);

  if (route === undefined) {
    response.writeHead(404, { ...corsHeaders, "content-type": "application/json" });
    response.end(JSON.stringify({ error: "NOT_FOUND" }));
    return;
  }

  event.pathParameters = route.pathParameters;
  const result = await route.handler(event);

  response.writeHead(result.statusCode ?? 200, { ...corsHeaders, ...result.headers });
  response.end(result.body);
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch(() => {
    response.writeHead(500, corsHeaders);
    response.end();
  });
});

server.listen(env.API_PORT, () => {
  log("info", "api_started", { url: `http://localhost:${env.API_PORT}` });
});
