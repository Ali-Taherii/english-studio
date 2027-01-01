import { runDailyJobs } from "@/lib/daily";

export const maxDuration = 60;

// Called once a day by Vercel Cron (vercel.json), which sends CRON_SECRET along.
// Safe to call again: every email has a key and goes out once.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await runDailyJobs());
  } catch (error) {
    console.error(error);
    return new Response("Failed", { status: 500 });
  }
}
