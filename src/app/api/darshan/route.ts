import { NextResponse } from "next/server";
import { broadcast, streamList } from "@/lib/aarti";
import { darshanChannel } from "@/lib/data/darshan";

export const dynamic = "force-dynamic";

async function page(path: string, signal: AbortSignal) {
  try {
    const response = await fetch("https://www.youtube.com/" + path, {
      headers: { "Accept-Language": "en", "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" },
      signal, cache: "no-store",
    });
    return response.ok ? await response.text() : "";
  } catch {
    return "";
  }
}

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("channel") || darshanChannel();
  if (!/^(channel\/UC[\w-]{22}|@[\w.-]{3,30})$/.test(path)) return new Response(null, { status: 400 });
  const signal = AbortSignal.timeout(9000);
  const [livePage, streams] = await Promise.all([page(path + "/live", signal), page(path + "/streams", signal)]);
  const { ids, channelId } = streamList(streams);
  const expected = path.startsWith("channel/") ? path.slice(8) : channelId;
  const now = broadcast(livePage, expected);
  let pick = now?.live ? now : null;
  // Scheduled broadcasts can precede today's finished aarti. Check the newest candidates concurrently.
  if (!pick && (!channelId || channelId === expected)) {
    const videos = await Promise.all(ids.slice(0, 4).map(async (id) => {
      const result = broadcast(await page("watch?v=" + id, signal), expected);
      return result?.videoId === id ? result : null;
    }));
    pick = videos.find((v) => v?.live) ?? videos.find(Boolean) ?? now;
  }
  return NextResponse.json(pick, { headers: { "Cache-Control": "public, max-age=0, s-maxage=30, must-revalidate" } });
}
