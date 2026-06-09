import { db } from "@/lib/db";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new Response("Forbidden", { status: 403 });
  }

  try {
    const users = await db.user.findMany({ select: { email: true, role: true } });
    return new Response(JSON.stringify(users, null, 2), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[debug/users] error:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
