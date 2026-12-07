/**
 * Builds public/places/<state>/<district>.json (each district's tehsils and their inhabited villages) from the Local Government
 * Directory (LGD) of the Government of India, as mirrored daily at https://ramseraph.github.io/opendata/lgd/ .
 *
 * To refresh: download districts, subdistricts and villages .parquet from that page into a folder, then
 *   npx -y -p hyparquet node scripts/build-places.mjs <folder-with-the-parquet-files>
 * (Node 23.8+ for the built-in zstd.) District names are matched to src/lib/data/indiaDistricts.ts; any LGD name that does not
 * match is printed under "problems" and needs an entry in ALIAS.
 */
import zlib from "node:zlib";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { asyncBufferFromFile, parquetReadObjects } from "hyparquet";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL("..", import.meta.url));
const dataDir = process.argv[2] ?? ".";
// the district list, read straight from the website's TypeScript file
const ts = readFileSync(`${here}src/lib/data/indiaDistricts.ts`, "utf8").replace(/export const/g, "const").replace(/: Record<string, string(\[\])?>/g, "");
const { DISTRICTS_BY_STATE } = await import(`data:text/javascript,${encodeURIComponent(ts + "\nexport { DISTRICTS_BY_STATE };")}`);
const compressors = { ZSTD: (b) => new Uint8Array(zlib.zstdDecompressSync(b)) };
const read = async (f, columns) => parquetReadObjects({ file: await asyncBufferFromFile(f), compressors, columns });
const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/&/g, "and").replace(/[^a-z]/g, "");
const tidy = (s) => s.replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim();
const slug = (s) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// LGD spelling → our name
const ALIAS = {
  Ganganagar: "Sri Ganganagar", Kheri: "Lakhimpur Kheri", Mahrajganj: "Maharajganj", Shrawasti: "Shravasti", "Pashchim Champaran": "West Champaran",
  "Purbi Champaran": "East Champaran", Marigaon: "Morigaon", "East Singhbum": "East Singhbhum", "Saraikela Kharsawan": "Seraikela Kharsawan",
  Anugola: "Angul", Baleshwar: "Balasore", Baragada: "Bargarh", Kataka: "Cuttack", Debagada: "Deogarh", Jagatsinghapur: "Jagatsinghpur",
  Kendrapada: "Kendrapara", Nayagada: "Nayagarh", Sundaragada: "Sundargarh", "Dakshin Bastar Dantewada": "Dantewada", "Uttar Bastar Kanker": "Kanker",
  Kabeerdham: "Kabirdham", Korea: "Koriya", "Shahid Bhagat Singh Nagar": "Shaheed Bhagat Singh Nagar", Narsimhapur: "Narsinghpur", Kachchh: "Kutch",
  Mahesana: "Mehsana", Ananthapuramu: "Anantapur", Thiruvallur: "Tiruvallur", Thiruvarur: "Tiruvarur", Thoothukkudi: "Thoothukudi",
  "S.A.S Nagar": "Sahibzada Ajit Singh Nagar (Mohali)", Gariyaband: "Gariaband", Chhotaudepur: "Chhota Udaipur", Arvalli: "Aravalli",
  Jagitial: "Jagtial", "Jayashankar Bhupalapally": "Jayashankar Bhupalpally", Jangoan: "Jangaon", "South Salmara Mancachar": "South Salmara-Mankachar",
  "Mohla-Manpur-Ambagarh Chouki": "Mohla-Manpur-Ambagarh Chowki", "Kamrup Metro": "Kamrup Metropolitan", "The Nilgiris": "Nilgiris",
  "Balodabazar-Bhatapara": "Baloda Bazar", "Balrampur-Ramanujganj": "Balrampur", "Leh Ladakh": "Leh", "Banas Kantha": "Banaskantha",
  "Sabar Kantha": "Sabarkantha", "Panch Mahals": "Panchmahal", Dangs: "Dang", Bagalkote: "Bagalkot", Chikkaballapura: "Chikkaballapur",
  "Y.S.R. Kadapa": "YSR Kadapa", Sribhumi: "Sribhumi (Karimganj)", "Pakke Kessang": "Pakke-Kessang",
  "Manendragarh-Chirmiri-Bharatpur(M C B)": "Manendragarh-Chirmiri-Bharatpur", Kandhamala: "Kandhamal", Mumbai: "Mumbai City",
  "Lakshadweep District": "Lakshadweep", "South Andamans": "South Andaman", Nicobars: "Nicobar",
};
const DELHI = { Central: "Central Delhi", "Central North": "Central North Delhi", East: "East Delhi", North: "North Delhi", "North East": "North East Delhi", "North West": "North West Delhi", "Outer North": "Outer North Delhi", South: "South Delhi", "South East": "South East Delhi", "South West": "South West Delhi", West: "West Delhi" };
const states = new Map(Object.keys(DISTRICTS_BY_STATE).map((s) => [norm(s), s]));
const districts = await read(`${dataDir}/districts.parquet`);
const byCode = new Map();
const problems = [];
for (const d of districts) {
  const st = states.get(norm(d.state_name)) ?? (norm(d.state_name).includes("dadra") ? "Dadra and Nagar Haveli and Daman and Diu" : null);
  if (!st) { problems.push(`state ${d.state_name}`); continue; }
  const want = st === "Delhi" ? (DELHI[d.district_name] ?? d.district_name) : (ALIAS[d.district_name] ?? d.district_name);
  const hit = DISTRICTS_BY_STATE[st].find((o) => norm(o) === norm(want));
  if (hit) byCode.set(d.district_code, [st, hit]); else problems.push(`${st} | ${d.district_name}`);
}
const tehsils = await read(`${dataDir}/subdistricts.parquet`, ["subdistrict_code", "subdistrict_name", "district_code"]);
const villages = await read(`${dataDir}/villages.parquet`, ["village_name", "village_status", "subdistrict_code", "district_code"]);
const status = {};
for (const v of villages) status[v.village_status] = (status[v.village_status] ?? 0) + 1;
const out = new Map(); // "st|d" -> Map(tehsilCode -> {name, villages:Set})
const tname = new Map(tehsils.map((t) => [t.subdistrict_code, t]));
for (const t of tehsils) {
  const k = byCode.get(t.district_code); if (!k) continue;
  const key = k.join("|"); if (!out.has(key)) out.set(key, new Map());
  out.get(key).set(t.subdistrict_code, { name: tidy(t.subdistrict_name), v: new Set() });
}
let kept = 0;
for (const v of villages) {
  if (v.village_status && v.village_status !== "Inhabitant") continue;
  const k = byCode.get(v.district_code); if (!k) continue;
  const m = out.get(k.join("|"))?.get(v.subdistrict_code); if (!m) continue;
  m.v.add(v.village_name.trim()); kept++;
}
const root = `${here}public/places`;
rmSync(root, { recursive: true, force: true });
let files = 0, bytes = 0;
const index = {};
for (const [key, m] of out) {
  const [st, d] = key.split("|");
  const list = [...m.values()].sort((a, b) => a.name.localeCompare(b.name)).map((t) => {
    const all = [...t.v].map(tidy);
    const bare = (n) => n.replace(/\s*\(\d+\)$/, "");
    const count = {};
    for (const n of all) count[bare(n)] = (count[bare(n)] ?? 0) + 1;
    return [t.name, [...new Set(all.map((n) => (count[bare(n)] > 1 ? n : bare(n))))].sort((a, b) => a.localeCompare(b))];
  });
  mkdirSync(`${root}/${slug(st)}`, { recursive: true });
  const json = JSON.stringify({ source: "LGD", updated: new Date().toISOString().slice(0, 10), tehsils: list });
  writeFileSync(`${root}/${slug(st)}/${slug(d)}.json`, json);
  files++; bytes += json.length;
  (index[st] ??= {})[d] = list.length;
}
writeFileSync(`${root}/index.json`, JSON.stringify(index));
const missing = Object.entries(DISTRICTS_BY_STATE).flatMap(([st, ds]) => ds.filter((d) => !index[st]?.[d]).map((d) => `${st} | ${d}`));
console.log({ status, kept, files, MB: (bytes / 1e6).toFixed(1), problems, missing });
