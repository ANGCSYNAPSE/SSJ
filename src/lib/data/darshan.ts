/**
 * Daily aarti timings of Shri Shyam Mandir, Khatushyamji, as the temple committee publishes them (the "आरती समय तालिका"
 * on shrishyammandir.com). Winter and summer timings differ, so both are shown and the one in force today is marked.
 */
export const TEMPLE = {
  name: "Shri Shyam Mandir, Khatushyamji",
  place: "Khatushyamji, Sikar, Rajasthan",
  committee: "Shri Shyam Mandir Committee",
  website: "https://www.shrishyammandir.com/",
} as const;

/** The temple's own YouTube channel, which streams each aarti live. The /live address opens whatever is streaming now. */
export const LIVE_DARSHAN_URL = "https://www.youtube.com/channel/UCT-3fEwrrxlwMrWgMvoqt-w/live";
export const DARSHAN_CHANNEL_URL = "https://www.youtube.com/@ShriShyamDarshan";

export type Season = "winter" | "summer";

export const SEASONS: Record<Season, { label: string; hindi: string; months: string }> = {
  winter: { label: "Winter", hindi: "शीतकालीन", months: "Oct – Mar" },
  summer: { label: "Summer", hindi: "ग्रीष्मकालीन", months: "Apr – Sep" },
};

/** Winter timings run from October to March, summer timings from April to September. */
export function currentSeason(date: Date = new Date()): Season {
  const month = date.getMonth(); // 0 = January
  return month >= 3 && month <= 8 ? "summer" : "winter";
}

export interface AartiTime {
  key: string;
  name: string;
  hindi: string;
  winter: string;
  summer: string;
}

export const AARTI_TIMES: readonly AartiTime[] = [
  { key: "mangala", name: "Mangala Aarti", hindi: "मंगला आरती", winter: "05:30 AM", summer: "04:30 AM" },
  { key: "shringar", name: "Shringar Aarti", hindi: "शृंगार आरती", winter: "08:00 AM", summer: "07:00 AM" },
  { key: "bhog", name: "Bhog Aarti", hindi: "भोग आरती", winter: "12:30 PM", summer: "12:30 PM" },
  { key: "sandhya", name: "Sandhya Aarti", hindi: "संध्या आरती", winter: "06:30 PM", summer: "07:30 PM" },
  { key: "shayan", name: "Shayan Aarti", hindi: "शयन आरती", winter: "09:00 PM", summer: "10:00 PM" },
];

/** Accept channel handles and IDs, never an arbitrary host or a single watch URL. */
export function darshanChannel(settings?: { liveUrl?: string; channelUrl?: string }) {
  const choices = [settings?.liveUrl, settings?.channelUrl].filter((url) => url && url !== LIVE_DARSHAN_URL && url !== DARSHAN_CHANNEL_URL);
  for (const url of [...choices, LIVE_DARSHAN_URL]) {
    const path = url?.match(/^https:\/\/(?:(?:www|m)\.)?youtube\.com\/(channel\/UC[\w-]{22}|@[\w.-]{3,30})(?:\/(?:live|streams))?\/?(?:[?#].*)?$/i)?.[1];
    if (path) return path;
  }
  throw new Error("Invalid default Darshan channel");
}
