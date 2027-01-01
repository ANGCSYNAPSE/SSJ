const aarti = /आरती|आरति|a+rt[iy]|aartee/i;
const validId = /^[\w-]{11}$/;

function initialData(html: string, variable: string) {
  const marker = "var " + variable + " = ";
  const start = html.indexOf(marker);
  if (start === -1) return null;
  // Read exactly one JSON object: YouTube may put more script after it before the closing tag.
  const from = start + marker.length;
  if (html[from] !== "{") return null;
  let depth = 0;
  let inString = false;
  for (let i = from; i < html.length; i++) {
    const c = html[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try {
        return JSON.parse(html.slice(from, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function broadcast(html: string, channelId?: string) {
  const player = initialData(html, "ytInitialPlayerResponse");
  const video = player?.videoDetails;
  const status = player?.playabilityStatus;
  const details = player?.microformat?.playerMicroformatRenderer?.liveBroadcastDetails;
  if (!video || !validId.test(video.videoId) || !aarti.test(video.title) || video.isUpcoming ||
      (channelId && video.channelId !== channelId) || status?.status !== "OK") return null;
  const live = Boolean(details?.isLiveNow ?? video.isLive);
  if (!live && !details?.endTimestamp && !video.isPostLiveDvr) return null;
  return {
    videoId: String(video.videoId), title: String(video.title), live,
    published: details?.startTimestamp ?? null, embeddable: status.playableInEmbed !== false,
  };
}

export function streamList(html: string) {
  const data = initialData(html, "ytInitialData");
  const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs ?? [];
  const ids: string[] = [];
  for (const tab of tabs) {
    const items = tab.tabRenderer?.content?.richGridRenderer?.contents ?? [];
    for (const item of items) {
      const content = item.richItemRenderer?.content;
      const model = content?.lockupViewModel;
      const legacy = content?.videoRenderer;
      const id = model?.contentId ?? legacy?.videoId;
      const title = model?.metadata?.lockupMetadataViewModel?.title?.content ?? legacy?.title?.runs?.[0]?.text;
      if (validId.test(id) && aarti.test(title) && !legacy?.upcomingEventData) ids.push(id);
    }
  }
  return { ids, channelId: data?.metadata?.channelMetadataRenderer?.externalId as string | undefined };
}
