import { siteImage } from "@/lib/siteImage";
/**
 * Baba Shyam mandirs shown on the Mandir page. A fixed showcase, researched from public sources (Wikipedia and temple
 * listings, December 2026); there is no admin for it. Only what those sources agree on is written here: where they differ
 * (timings, distances) the text says "about" or asks visitors to confirm locally.
 */
import type { ListingTheme } from "@/lib/listingThemes";

export interface Mandir {
  slug: string;
  name: string;
  /** The name in Hindi. */
  hindi: string;
  /** Town or area, as shown on the card. */
  place: string;
  district: string;
  state: string;
  /** The postal address, when the sources give one. */
  address: string | null;
  deity: string;
  /** One line for the card. */
  tagline: string;
  /** A short paragraph for the page. */
  about: string;
  /** History and legend, as points. */
  history: string[];
  /** What to see and know there. */
  highlights: string[];
  festivals: string[];
  /** Darshan and aarti times, when the sources give them. */
  timings: { label: string; value: string }[];
  /** Said under the timings. */
  timingsNote: string;
  /** How to get there. */
  reach: string[];
  website: string | null;
  /** What Google Maps is searched for. */
  mapsQuery: string;
  /** A real picture, when we have one of this place. */
  image: string | null;
  /** Which part of the picture to keep in view when it is cropped (a CSS object-position, e.g. "50% 20%"). */
  imageFocus?: string;
  /** Marks the main temple (shown first and large). */
  featured?: boolean;
  theme: ListingTheme;
}

const MAROON: ListingTheme = { deep: "#2e0609", main: "#7a1f1f", glow: "#e8853a", gold: "#f6dc8c", soft: "#fdf5ec", ink: "#6b1f1f", motif: "flag", skyline: "temple" };
const SAFFRON: ListingTheme = { deep: "#5a1303", main: "#c2410c", glow: "#ff9a3c", gold: "#ffe08a", soft: "#fff4ea", ink: "#a3360a", motif: "diya", skyline: "temple" };
const MARIGOLD: ListingTheme = { deep: "#5c2a00", main: "#c76a00", glow: "#ffc233", gold: "#fff0b3", soft: "#fff7e6", ink: "#9c5200", motif: "lotus", skyline: "arches" };
const PEACOCK: ListingTheme = { deep: "#04283f", main: "#0f5f8c", glow: "#41c7e0", gold: "#ffe08a", soft: "#ecf6fb", ink: "#0c4d72", motif: "bell", skyline: "temple" };
const CRIMSON: ListingTheme = { deep: "#3d0610", main: "#9e1b24", glow: "#ff7b6b", gold: "#ffcf6b", soft: "#fdf1ef", ink: "#85161e", motif: "arrows", skyline: "flags" };
const FOREST: ListingTheme = { deep: "#062b1a", main: "#17704a", glow: "#54cf8f", gold: "#f4e08a", soft: "#eef9f2", ink: "#125a3b", motif: "diya", skyline: "arches" };

const AARTIS = "Mangala, Shringar, Bhog, Sandhya and Shayan aarti are held through the day.";

export const MANDIRS: Mandir[] = [
  {
    slug: "khatu-shyam-ji",
    name: "Shri Khatu Shyam Ji Mandir",
    hindi: "श्री खाटू श्याम जी मंदिर",
    place: "Khatu",
    district: "Sikar",
    state: "Rajasthan",
    address: "Khatu Shyam Ji, Sikar district, Rajasthan",
    deity: "Shri Khatu Shyam Ji (Barbarik, the Sheesh ke Daani)",
    tagline: "The main abode of Baba Shyam, where his sheesh is worshipped.",
    about:
      "The most revered temple of Baba Shyam. Devotees believe it holds the sheesh (head) of Barbarik, grandson of Bhima and son of Ghatotkacha, who offered it to Shri Krishna before the Mahabharata war and was blessed to be worshipped in Kalyug by Krishna's own name, Shyam. Millions of devotees visit every year.",
    history: [
      "By tradition, the first temple was built in 1027 CE by Roop Singh Chauhan, a local ruler, after a dream showed him where the sheesh lay buried.",
      "The sheesh is said to have been found at the spot now called Shyam Kund, beside the temple.",
      "The temple was renovated in 1720 CE; most of the present building dates from then.",
    ],
    highlights: [
      "Built of white Makrana marble in the traditional Rajasthani style.",
      "Shyam Kund, the sacred pond where the sheesh is believed to have been found.",
      "The Nishan Yatra: devotees walk about 17 km from Reengus to the temple carrying saffron, orange or red flags (nishan).",
      "During the Phalgun Mela a white flag with a blue horse, carried on foot from Surajgarh (Jhunjhunu), is raised on the temple.",
    ],
    festivals: ["Phalgun Mela (Phalgun Shukla Ekadashi, February–March), the biggest fair of the year", "Every Ekadashi, especially Shukla Ekadashi", "Kartik Shukla Ekadashi (Baba Shyam's birthday as celebrated by devotees)", "Janmashtami and Holi"],
    timings: [
      { label: "Darshan (summer)", value: "About 4:30 AM – 12:30 PM and 4:00 PM – 10:00 PM" },
      { label: "Darshan (winter)", value: "About 5:30 AM – 1:00 PM and 5:00 PM – 9:00 PM" },
      { label: "Aarti", value: AARTIS },
    ],
    timingsNote: "Timings change with the season and on festival days. Please confirm on the temple's website before you travel.",
    reach: [
      "Train: Ringas (Reengus) Junction, about 17 km away.",
      "Air: Jaipur International Airport, about 80–95 km away.",
      "Road: about 80–90 km from Jaipur by road, via Reengus.",
    ],
    website: "https://khatu-shyam.in",
    mapsQuery: "Khatu Shyam Ji Temple, Khatu, Sikar, Rajasthan",
    image: siteImage("/images/mandir/khatu-shyam-ji.jpg"),
    imageFocus: "50% 15%",
    featured: true,
    theme: MAROON,
  },
  {
    slug: "chulkana-dham",
    name: "Shri Shyam Baba Chulkana Dham",
    hindi: "श्री श्याम बाबा चुलकाना धाम",
    place: "Chulkana, Samalkha",
    district: "Panipat",
    state: "Haryana",
    address: "Village Chulkana, near Samalkha, Panipat district, Haryana",
    deity: "Shri Shyam Baba (Barbarik)",
    tagline: "Where, devotees believe, Barbarik gave his sheesh to Shri Krishna.",
    about:
      "Chulkana Dham is held by devotees to be the place where Barbarik offered his sheesh (head) to Shri Krishna as a gift before the Mahabharata war. It is one of the most important places of Baba Shyam's worship and draws large crowds on Ekadashi and during the Phalgun fair.",
    history: [
      "By tradition, this is the spot of Barbarik's sheesh daan to Shri Krishna, who blessed him to be worshipped by the name Shyam in Kalyug.",
      "The village is said to take its name from Chunkat Rishi, whose place of practice it was.",
      "A Haryana law of 2026 proposes a shrine board, headed by the Chief Minister, to look after the dham.",
    ],
    highlights: [
      "An old peepal tree at the dham, which devotees link to the tree whose leaves Barbarik pierced with a single arrow.",
      "About 4–5 km from Samalkha town.",
    ],
    festivals: ["Phalgun Shukla Ekadashi and Dwadashi fair", "Monthly Ekadashi", "Holi with Baba Shyam"],
    timings: [],
    timingsNote: "The sources we found do not give fixed timings. Please ask locally before you visit.",
    reach: ["Train: Samalkha railway station, a few km away.", "Road: Samalkha is on the Delhi–Panipat highway (NH 44)."],
    website: null,
    mapsQuery: "Chulkana Dham Shyam Mandir, Chulkana, Samalkha, Panipat, Haryana",
    image: null,
    theme: CRIMSON,
  },
  {
    slug: "ghusuri-dham-howrah",
    name: "Shree Shyam Mandir, Ghusuri Dham",
    hindi: "श्री श्याम मंदिर, घुसुड़ी धाम",
    place: "Ghusuri, Howrah",
    district: "Howrah",
    state: "West Bengal",
    address: "122, Jogendranath Mukherjee Road, Vivekananda Colony, Ghusuri, Howrah, West Bengal 711107",
    deity: "Shri Khatu Shyam Ji",
    tagline: "Known as the biggest Khatu Shyam temple of eastern India.",
    about:
      "A large temple of Khatu Shyam Ji in Howrah, across the river from Kolkata, described as the biggest Khatu Shyam temple in eastern India and modelled on the temple at Khatu. It was built by the Shree Shyam Satsang Mandal, Ghusuridham, with the help of Shyam devotees of Kolkata.",
    history: ["Built by the Shree Shyam Satsang Mandal, Ghusuridham, with support from devotees in Kolkata.", "Its design follows the main temple at Khatu, Rajasthan."],
    highlights: ["About 2 km from Belur Math.", "About 4 km from Howrah railway station."],
    festivals: ["Phalgun Shukla Ekadashi", "Monthly Ekadashi", "Janmashtami"],
    timings: [{ label: "Open", value: "6:00 AM – 1:00 PM and 4:00 PM – 9:00 PM" }],
    timingsNote: "Listings differ slightly; please confirm locally before you visit.",
    reach: ["Train: Howrah Junction, about 4 km away.", "Air: Netaji Subhas Chandra Bose International Airport, Kolkata."],
    website: null,
    mapsQuery: "Shree Shyam Mandir Ghusuri Dham, Howrah",
    image: null,
    theme: SAFFRON,
  },
  {
    slug: "guwahati",
    name: "Shree Shyam Mandir, Guwahati",
    hindi: "श्री श्याम मंदिर, गुवाहाटी धाम",
    place: "Chatribari, Guwahati",
    district: "Kamrup Metropolitan",
    state: "Assam",
    address: "Chatribari, Guwahati, Kamrup Metropolitan, Assam",
    deity: "Shri Khatu Shyam Ji (Shyam Baba)",
    tagline: "A grand Shyam dham in the heart of Guwahati, opened in 2016.",
    about:
      "The Shree Shyam Mandir at Chatribari, one of Guwahati's main trade areas, was built by Acharya Mahant Pandit Gopal Sharma with the support of Guwahati's Shyam devotees. Alongside Baba Shyam it has shrines of Shri Ganesh, Hanuman Ji, the Shiv Parivar, Lakshmi Mata, Rani Sati Dadi Ji, Santoshi Maa and Biyala's Sati Dadi.",
    history: [
      "Work began in late 2009 on land gifted for the temple.",
      "It was inaugurated with a seven-day festival of havans, kalash yatras and abhisheks from 8 to 14 April 2016.",
      "Architect: Shri Santosh Ji Banka.",
    ],
    highlights: ["Hundreds of devotees visit every day, far more on Ekadashi.", "Seven sub-temples around the main shrine."],
    festivals: ["Kartik Shukla Ekadashi", "Phalgun Shukla Ekadashi", "Margashirsha Shukla Ekadashi", "14 April, the temple's foundation day"],
    timings: [
      { label: "Open", value: "6:00 AM – 1:00 PM and 3:45 PM – 10:00 PM" },
      { label: "Mangala aarti", value: "6:15 AM (summer) · 6:40 AM (winter)" },
      { label: "Shringar aarti", value: "7:30 AM (summer) · 8:00 AM (winter)" },
      { label: "Bhog aarti", value: "12:15 PM (summer) · 12:00 noon (winter)" },
      { label: "Sandhya aarti", value: "7:30 PM (summer) · 7:00 PM (winter)" },
      { label: "Shayan aarti", value: "9:30 PM (summer) · 9:00 PM (winter)" },
    ],
    timingsNote: "Please confirm locally on festival days.",
    reach: ["Train: Guwahati railway station.", "Air: Lokpriya Gopinath Bordoloi International Airport, Guwahati."],
    website: null,
    mapsQuery: "Shree Shyam Mandir, Chatribari, Guwahati, Assam",
    image: null,
    theme: PEACOCK,
  },
  {
    slug: "kurseong",
    name: "Shree Shyam Mandir, Kurseong",
    hindi: "श्री श्याम मंदिर, कर्सियांग",
    place: "Kurseong",
    district: "Darjeeling",
    state: "West Bengal",
    address: "Kurseong, Darjeeling district, West Bengal (behind Jagdish Mandir)",
    deity: "Shree Shyam Baba",
    tagline: "A hill-town temple of Baba Shyam, among the oldest in the North East.",
    about:
      "A temple of Shree Shyam Baba in the hill town of Kurseong, near Darjeeling, just behind the town's Jagdish Mandir. It is spoken of as one of the oldest Shyam temples of North East India, about 160 to 200 years old by different accounts.",
    history: ["Accounts put its age at roughly 160 to 200 years; no founding date is recorded in the sources we found."],
    highlights: ["Set in the Darjeeling hills, behind the Jagdish Mandir.", "Visited by Shyam devotees of the hills and the plains below."],
    festivals: ["Phalgun Shukla Ekadashi", "Monthly Ekadashi"],
    timings: [],
    timingsNote: "The sources we found do not give fixed timings. Please ask locally before you visit.",
    reach: ["Train: Kurseong station on the Darjeeling Himalayan Railway; New Jalpaiguri (NJP) is the main junction.", "Air: Bagdogra Airport."],
    website: null,
    mapsQuery: "Shree Shyam Mandir, Kurseong, Darjeeling",
    image: null,
    theme: FOREST,
  },
  {
    slug: "shyam-kund-khatu",
    name: "Shyam Kund, Khatu",
    hindi: "श्याम कुंड, खाटू",
    place: "Khatu",
    district: "Sikar",
    state: "Rajasthan",
    address: "Near Shri Khatu Shyam Ji Mandir, Khatu, Sikar district, Rajasthan",
    deity: "Sacred kund of Baba Shyam",
    tagline: "The holy pond where Baba Shyam's sheesh is believed to have been found.",
    about:
      "Shyam Kund is the sacred pond beside the Khatu Shyam Ji temple. By tradition, Baba Shyam's sheesh was unearthed here before it was placed in the first temple. Devotees take a holy dip here before darshan, especially during the Phalgun Mela.",
    history: ["By tradition, the sheesh of Barbarik was found here, which led Roop Singh Chauhan to build the first temple in 1027 CE."],
    highlights: ["A dip in the kund before darshan is part of many devotees' visit.", "A few minutes' walk from the main temple."],
    festivals: ["Phalgun Mela", "Ekadashi"],
    timings: [],
    timingsNote: "Open with the temple; please follow local arrangements on festival days.",
    reach: ["Next to the Khatu Shyam Ji temple: see that temple for trains, flights and roads."],
    website: null,
    mapsQuery: "Shyam Kund, Khatu, Sikar, Rajasthan",
    image: null,
    theme: MARIGOLD,
  },
];

export const mandirBySlug = (slug: string) => MANDIRS.find((m) => m.slug === slug);
export const mapsUrl = (m: Mandir) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.mapsQuery)}`;
