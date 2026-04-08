import { NextResponse } from "next/server";

/**
 * Optional same-origin proxy lives here in Phase 2.
 * The MVP calls the FastAPI service directly via `NEXT_PUBLIC_AGENT_URL` (CORS enabled on :8000).
 */
export function GET() {
  return NextResponse.json({
    ok: true,
    hint: "Configure NEXT_PUBLIC_AGENT_URL=http://localhost:8000 for the Snowball agent API.",
  });
}

export async function POST(req: Request) {
  const agentUrl = process.env.NEXT_PUBLIC_AGENT_URL ?? "http://localhost:8000";
  const body = await req.json();
  const res = await fetch(`${agentUrl}/agent/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: body.session_id ?? "web",
      message: body.message ?? "",
    }),
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
