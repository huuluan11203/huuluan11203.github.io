import { DurableObject } from "cloudflare:workers";

// One SQLite-backed object for the entire site. Only the running total is stored.
export class VisitCounter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)");
  }

  increment() {
    return this.sql.exec(
      "INSERT INTO visits (id, total) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET total = total + 1 RETURNING total"
    ).one().total;
  }

  read() {
    return this.sql.exec("SELECT COALESCE(MAX(total), 0) AS total FROM visits").one().total;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (new URL(request.url).pathname !== "/visits") return new Response(null, { status: 404 });
    if (origin !== "https://huuluan.cv") return new Response(null, { status: 403 });

    const headers = { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store" };
    const counter = env.VISITS.getByName("huuluan.cv");
    if (request.method === "GET") {
      return Response.json({ total: await counter.read() }, { headers });
    }
    if (request.method !== "POST") return new Response(null, { status: 405, headers });

    const key = request.headers.get("CF-Connecting-IP");
    if (key && !(await env.VISIT_LIMIT.limit({ key })).success) {
      return new Response(null, { status: 429, headers });
    }
    return Response.json({ total: await counter.increment() }, { headers });
  },
};
