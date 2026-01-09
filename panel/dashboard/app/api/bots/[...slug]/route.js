const API_URL = process.env.BACKEND_URL || process.env.INTERNAL_API_URL || "http://127.0.0.1:3001";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function proxy(req, { params }) {
  try {
    const srcUrl = new URL(req.url);
    // Derive path robustly from URL to avoid param inconsistencies
    const after = srcUrl.pathname.replace(/^\/api\/bots\/?/, "");
    const target = `${API_URL}/bots/${after}${srcUrl.search}`;

    const headers = new Headers();
    // Forward only necessary headers
    const auth = req.headers.get("authorization");
    if (auth) headers.set("authorization", auth);
    const ct = req.headers.get("content-type");
    if (ct) headers.set("content-type", ct);
    headers.set("accept", req.headers.get("accept") || "application/json");

    let body;
    if (req.method !== "GET" && req.method !== "HEAD") {
      // Read and forward the raw body to backend; supports JSON and formdata
      const buf = await req.arrayBuffer();
      body = buf && buf.byteLength ? Buffer.from(buf) : undefined;
    }

    const init = {
      method: req.method,
      headers,
      body,
      cache: "no-store",
      // Required for streaming bodies in Node fetch
      duplex: body ? "half" : undefined,
    };

    const res = await fetch(target, init);
    // Read full body to avoid streaming issues
    const buf = await res.arrayBuffer();
    const outHeaders = new Headers(res.headers);
    outHeaders.set("Cache-Control", "no-store");
    return new Response(Buffer.from(buf), { status: res.status, headers: outHeaders });
  } catch (e) {
    const message = e?.message || "Proxy error";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function GET(req, ctx) { return proxy(req, ctx); }
export async function POST(req, ctx) { return proxy(req, ctx); }
export async function PUT(req, ctx) { return proxy(req, ctx); }
export async function PATCH(req, ctx) { return proxy(req, ctx); }
export async function DELETE(req, ctx) { return proxy(req, ctx); }
export async function OPTIONS() { return new Response(null, { status: 204 }); }