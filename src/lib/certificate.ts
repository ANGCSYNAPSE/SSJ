/**
 * The certificate of appreciation a member receives, in several designs, and the pictures made from it for sharing.
 *
 * It is drawn on a canvas, at the size of an A4 sheet lying on its side at 300 dots to the inch (3508 × 2480), so what is on
 * the screen is exactly what is printed and framed. Words and seal stay well inside the sheet (more than 12 mm from each
 * edge), because a frame covers the edges and a home printer cannot print right up to them. Being a drawing, it is never
 * touched by the page's automatic translation. The same drawing, made smaller, is used for previews. A Hindi certificate has
 * no English on it: the caller passes the name as it should be written.
 */
export type CertificateLang = "hi" | "en";

export type CertificateDesign = "shyam" | "royal" | "sapphire" | "emerald" | "golden" | "temple";

export interface CertificateData {
  name: string;
  memberId: string;
  /** When they joined (ISO date). */
  since: string;
  city?: string | null;
}

/** The logo without the empty space around it, for a light background, and the white one, for a dark one. */
const LOGO = "/images/brand/logo-mark.png";
const LIGHT_LOGO = "/images/brand/logo-footer.svg";

export const CERT_W = 3508;
export const CERT_H = 2480;

const SERIF = '"Noto Serif Devanagari", Georgia, "Times New Roman", serif';
/** The flowing hand for an English name. Hindi names use the serif: their letters have no such face. */
const SCRIPT = `"Tangerine", ${SERIF}`;
const MAROON = "#6b1414";
const DEEP = "#3d0a0a";
const GOLD = "#b8860b";
const LIGHT_GOLD = "#e8c46a";
const SAFFRON = "#c2570c";

const WORDS: Record<CertificateLang, { chant: string; title: string; subtitle: string; presented: string; body: string; couplet: string; id: string; date: string; seal: [string, string] }> = {
  hi: {
    chant: "॥ जय श्री श्याम ॥",
    title: "सम्मान पत्र",
    subtitle: "प्रशंसा एवं आभार",
    presented: "सप्रेम एवं सादर प्रदान किया जाता है",
    body: "श्याम जगत फाउंडेशन परिवार से जुड़ने के लिए आपका हृदय से अभिनंदन एवं आभार। हारे के सहारे बाबा श्याम के सहयोग, सेवा और समर्पण के इस पावन पथ पर आपका साथ हमारे लिए सौभाग्य की बात है। बाबा श्याम की कृपा आप और आपके परिवार पर सदा बनी रहे, यही हमारी प्रार्थना है।",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "भक्त क्रमांक",
    date: "दिनांक",
    seal: ["जय श्री", "श्याम"],
  },
  en: {
    chant: "॥ जय श्री श्याम ॥",
    title: "CERTIFICATE",
    subtitle: "OF APPRECIATION",
    presented: "THIS CERTIFICATE IS PROUDLY PRESENTED TO",
    body: "With a heartfelt welcome and sincere thanks for joining the Shyam Jagat Foundation family. Your companionship on this sacred path of sahyog, seva and samarpan to Baba Shyam, the support of those who have none, is a blessing to us. May the grace of Baba Shyam remain with you and your family always.",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "Devotee ID",
    date: "Date",
    seal: ["JAI SHREE", "SHYAM"],
  },
};

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let wanted = images.get(src);
  if (!wanted) {
    wanted = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      // an uploaded background, logo or signature comes from another site: asked for openly, so the drawing can still be saved
      if (/^https?:\/\//.test(src)) image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = (error) => {
        images.delete(src);
        reject(error);
      };
      image.src = src;
    });
    images.set(src, wanted);
  }
  return wanted;
}

/** The fonts must have arrived before anything is drawn with them. */
async function loadFonts() {
  const sample = "सम्मान पत्र श्याम जगत फाउंडेशन CERTIFICATE Name";
  await Promise.all([
    ...[400, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 80px "Noto Serif Devanagari"`, sample)),
    document.fonts.load('700 120px "Tangerine"'),
    ...[700, 800].map((weight) => document.fonts.load(`${weight} 80px ${sans()}`, sample)),
  ]).catch(() => undefined);
}

/** The plain letters of the site itself. */
const sans = () => getComputedStyle(document.body).fontFamily || "sans-serif";

const font = (size: number, weight = 400, family = SERIF) => `${weight} ${size}px ${family}`;

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string | CanvasGradient, weight = 400, maxWidth?: number, family = SERIF) {
  let px = size;
  ctx.font = font(px, weight, family);
  // A long line (a long name) is made smaller until it fits.
  while (maxWidth && ctx.measureText(value).width > maxWidth && px > 24) {
    px -= 4;
    ctx.font = font(px, weight, family);
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(value, x, y);
}

/** Letters set apart, for English capitals only: Hindi letters join and must never be spaced. Made smaller to fit `maxWidth`. */
function spaced(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string | CanvasGradient, weight: number, gap: number, maxWidth = Infinity, family = SERIF) {
  const letters = Array.from(value);
  let px = size;
  let widths: number[] = [];
  let total = 0;
  for (;;) {
    ctx.font = font(px, weight, family);
    widths = letters.map((l) => ctx.measureText(l).width);
    total = widths.reduce((a, b) => a + b, 0) + gap * (letters.length - 1);
    if (total <= maxWidth || px <= 24) break;
    px -= 2;
  }
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let at = x - total / 2;
  letters.forEach((letter, i) => {
    ctx.fillText(letter, at, y);
    at += widths[i] + gap;
  });
}

/** Breaks a paragraph into lines no wider than `width`, at the font set on `ctx`. */
function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function paragraph(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, width: number, size: number, leading: number, color: string, weight = 400) {
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  const lines = wrap(ctx, value, width);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * leading));
  return y + lines.length * leading;
}

/* ───────── ornaments ───────── */

/** A shine of gold running between two points. */
function gold(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  const shine = ctx.createLinearGradient(x1, y1, x2, y2);
  [
    [0, "#8f6712"],
    [0.25, "#e9cd77"],
    [0.5, "#b98d25"],
    [0.75, "#f6e3a0"],
    [1, "#9a7018"],
  ].forEach(([at, color]) => shine.addColorStop(at as number, color as string));
  return shine;
}

const blend = (ctx: CanvasRenderingContext2D, from: string, to: string, x1: number, y1: number, x2: number, y2: number) => {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
};

function shape(ctx: CanvasRenderingContext2D, path: string, fill?: string | CanvasGradient, stroke?: string | CanvasGradient, width = 6) {
  const drawn = new Path2D(path);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(drawn);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(drawn);
  }
}

/** A rosette of petals, drawn with lines. */
function rosette(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number, line: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = line;
  const petal = new Path2D(`M0 ${-radius * 0.34} C ${radius * 0.2} ${-radius * 0.55} ${radius * 0.2} ${-radius * 0.8} 0 ${-radius} C ${-radius * 0.2} ${-radius * 0.8} ${-radius * 0.2} ${-radius * 0.55} 0 ${-radius * 0.34} Z`);
  for (let i = 0; i < 20; i += 1) {
    ctx.stroke(petal);
    ctx.rotate((Math.PI * 2) / 20);
  }
  for (const r of [0.33, 0.25, 1.07]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The gold medal with its two ribbons. */
function medal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, ribbon: string, words: [string, string]) {
  ctx.save();
  ctx.translate(x, y);
  const r = radius;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * -0.34);
    shape(ctx, `M${-r * 0.36} ${r * 0.5} H ${r * 0.36} V ${r * 1.72} L 0 ${r * 1.42} L ${-r * 0.36} ${r * 1.72} Z`, ribbon, gold(ctx, -r, 0, r, 0), r * 0.05);
    ctx.restore();
  }
  ctx.shadowColor = "rgba(70,45,0,0.35)";
  ctx.shadowBlur = r * 0.18;
  ctx.shadowOffsetY = r * 0.06;
  const teeth = 40;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i += 1) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const at = i % 2 ? r * 0.9 : r;
    ctx.lineTo(Math.cos(a) * at, Math.sin(a) * at);
  }
  ctx.closePath();
  ctx.fillStyle = gold(ctx, -r, -r, r, r);
  ctx.fill();
  ctx.shadowColor = "transparent";
  const disc = (at: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.arc(0, 0, at, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  disc(r * 0.78, "#8f6712");
  disc(r * 0.74, gold(ctx, r, -r, -r, r));
  disc(r * 0.6, "#fff4c8");
  disc(r * 0.57, gold(ctx, -r * 0.6, -r * 0.6, r * 0.6, r * 0.6));
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#4a2a00";
  // one size for both lines, small enough that the longer one stays inside the inner gold disc
  ctx.font = font(r * 0.3, 800);
  const widest = Math.max(ctx.measureText(words[0]).width, ctx.measureText(words[1]).width);
  ctx.font = font(r * 0.3 * Math.min(1, (r * 1.02) / widest), 800);
  ctx.fillText(words[0], 0, -r * 0.18);
  ctx.fillText(words[1], 0, r * 0.2);
  ctx.restore();
}

/* ───────── the designs ───────── */

/**
 * Every design is one sheet in its own colours: a coloured panel with a gold curved edge down the left, carrying the logo, the
 * foundation's name and the gold seal, and the certificate itself on clean paper beside it, with a mandala in its corners.
 */
interface Design {
  name: string;
  nameHi: string;
  /** The panel: its foot and its top. */
  band: [string, string];
  /** The tint at the paper's edges. */
  paper: string;
  /** The petals of the corner mandalas, from the outermost. */
  petals: [string, string, string];
  /** Ornaments of its own, on the paper. */
  extra?: (ctx: CanvasRenderingContext2D) => void;
  title: string | "gold";
  accent: string;
  nameColor: string;
  ink: string;
  ribbon: string;
  /** The two colours behind the certificate in the pictures made for posting. */
  share: [string, string];
}

const white = (ctx: CanvasRenderingContext2D, edge: string) => {
  const paper = ctx.createRadialGradient(CERT_W / 2, CERT_H / 2, 300, CERT_W / 2, CERT_H / 2, CERT_W * 0.62);
  paper.addColorStop(0, "#ffffff");
  paper.addColorStop(1, edge);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, CERT_W, CERT_H);
};

/** A mandala of filled petals, as in the corners of the paper. */
function mandala(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colors: [string, string, string]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#e9cd77";
  ctx.lineWidth = 4;
  const ring = (count: number, from: number, to: number, wide: number, fill: string) => {
    const [a, b, w] = [radius * from, radius * to, radius * wide];
    const petal = new Path2D(`M0 ${-a} C ${w} ${-(a + (b - a) * 0.35)} ${w * 0.8} ${-(a + (b - a) * 0.75)} 0 ${-b} C ${-w * 0.8} ${-(a + (b - a) * 0.75)} ${-w} ${-(a + (b - a) * 0.35)} 0 ${-a} Z`);
    ctx.fillStyle = fill;
    for (let i = 0; i < count; i += 1) {
      ctx.fill(petal);
      ctx.stroke(petal);
      ctx.rotate((Math.PI * 2) / count);
    }
  };
  ctx.globalAlpha = 0.9;
  ring(24, 0.45, 1, 0.13, colors[0]);
  ring(16, 0.3, 0.74, 0.13, colors[1]);
  ring(12, 0.14, 0.5, 0.12, colors[2]);
  ring(12, 0.06, 0.28, 0.07, colors[0]);
  ctx.beginPath();
  ctx.setLineDash([4, 16]);
  ctx.lineCap = "round";
  ctx.arc(0, 0, radius * 1.04, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Where everything stands on the sheet, by the line each text is written on. PANEL is the drawn designs' own, beside their
 * coloured panel; CENTRED is for a design someone uploaded, whose middle is the sheet's.
 */
interface Layout {
  mid: number;
  /** The title: English capitals and other scripts, each [line, size]; then the widest it may be. */
  title: { latin: [number, number]; other: [number, number]; max: number };
  subtitle: { latin: [number, number]; other: [number, number]; max: number };
  presented: [number, number];
  name: { y: number; latin: number; other: number; max: number; line: number; half: number };
  body: { y: number; width: number; size: number; height: number };
  couplet: number;
  medal: { x: number; y: number; r: number };
  /** The line along the foot, where the date, number and signatures stand: two of them, or three. */
  foot: { two: number[]; three: number[]; wide: number };
  qr: [number, number];
}

const CENTRED: Layout = {
  mid: CERT_W / 2,
  title: { latin: [925, 184], other: [935, 172], max: 2400 },
  subtitle: { latin: [1032, 76], other: [1038, 66], max: 1800 },
  presented: [1148, 46],
  name: { y: 1360, latin: 230, other: 156, max: 2100, line: 1428, half: 940 },
  body: { y: 1535, width: 2420, size: 56, height: 300 },
  couplet: 1830,
  medal: { x: CERT_W / 2, y: 2050, r: 165 },
  foot: { two: [1060, 2448], three: [940, CERT_W / 2, 2568], wide: 540 },
  qr: [3110, 1860],
};

const PANEL: Layout = {
  mid: 2270,
  title: { latin: [530, 232], other: [525, 206], max: 1740 },
  subtitle: { latin: [670, 92], other: [668, 82], max: 1700 },
  presented: [845, 46],
  name: { y: 1110, latin: 260, other: 172, max: 1960, line: 1190, half: 900 },
  body: { y: 1310, width: 2000, size: 52, height: 350 },
  couplet: 1750,
  medal: { x: 515, y: 1930, r: 205 },
  foot: { two: [1740, 2800], three: [1560, 2270, 2980], wide: 540 },
  qr: [3130, 1950],
};
/** The same, with a QR code at the right of the foot. */
const PANEL_WITH_QR: Layout = { ...PANEL, foot: { two: [1610, 2400], three: [1500, 2060, 2620], wide: 480 } };

/** The curve down the panel's right side, `out` further right. */
const panelEdge = (out = 0) => `M0 0 H${880 + out} Q ${1200 + out} ${CERT_H / 2} ${880 + out} ${CERT_H} H0 Z`;

/** The sheet of a design: its paper with a mandala in two corners, and the coloured panel. */
function paintSheet(ctx: CanvasRenderingContext2D, look: Design) {
  white(ctx, look.paper);
  rosette(ctx, PANEL.mid, 1250, 760, look.band[1], 0.07, 5);
  look.extra?.(ctx);
  mandala(ctx, CERT_W, 0, 430, look.petals);
  mandala(ctx, CERT_W, CERT_H, 300, look.petals);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 34;
  shape(ctx, panelEdge(40), gold(ctx, 700, 0, 1300, CERT_H));
  ctx.restore();
  const panel = panelEdge();
  shape(ctx, panel, blend(ctx, look.band[1], look.band[0], 0, 0, 0, CERT_H));
  ctx.save();
  ctx.clip(new Path2D(panel));
  rosette(ctx, 0, CERT_H, 620, "#ffe9b0", 0.25, 5);
  rosette(ctx, 0, 0, 420, "#ffe9b0", 0.2, 5);
  ctx.restore();
  shape(ctx, `M850 0 Q 1170 ${CERT_H / 2} 850 ${CERT_H}`, undefined, "#f6e3a0", 5);
}

const ORG: Record<CertificateLang, [string, string]> = { hi: ["श्याम जगत", "फाउंडेशन"], en: ["SHYAM JAGAT", "FOUNDATION"] };
export const TAGLINE = "सहयोग, सेवा और समर्पण";

/** What the panel carries: the logo, and the foundation's name large below it. */
function writePanel(ctx: CanvasRenderingContext2D, lang: CertificateLang, logo: HTMLImageElement | null, ownLogo: boolean) {
  const { x } = PANEL.medal;
  const cream = "#ffe9b0";
  if (logo && ownLogo) {
    // a logo of their own may have any colours and any shape: kept whole, on a white disc
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(x, 620, 345, 0, Math.PI * 2);
    ctx.fillStyle = gold(ctx, x - 345, 275, x + 345, 965);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, 620, 326, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    const fit = 460 / Math.max(logo.naturalWidth, logo.naturalHeight);
    ctx.drawImage(logo, x - (logo.naturalWidth * fit) / 2, 620 - (logo.naturalHeight * fit) / 2, logo.naturalWidth * fit, logo.naturalHeight * fit);
  } else if (logo) ctx.drawImage(logo, x - 455, 150, 910, 910);
  // without a logo, the name stands higher
  const up = logo ? 0 : 340;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  if (lang === "hi") text(ctx, ORG.hi[0], x, 1245 - up, 158, "#ffffff", 800, 780);
  else spaced(ctx, ORG.en[0], x, 1240 - up, 122, "#ffffff", 800, 1, 770, sans());
  ctx.restore();
  if (lang === "hi") text(ctx, ORG.hi[1], x, 1378 - up, 100, cream, 700, 800);
  else spaced(ctx, ORG.en[1], x, 1370 - up, 84, cream, 700, 18, 720, sans());
  diamondLine(ctx, x, 1455 - up, 330, "232,196,106");
  text(ctx, TAGLINE, x, 1565 - up, 68, "#ffffff", 700, 800);
}

/** A fine line fading at its ends, with a diamond at its middle; `rgb` as "184,134,11". */
function diamondLine(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, rgb = "184,134,11") {
  const line = ctx.createLinearGradient(x - half, 0, x + half, 0);
  line.addColorStop(0, `rgba(${rgb},0)`);
  line.addColorStop(0.5, `rgb(${rgb})`);
  line.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = line;
  ctx.fillRect(x - half, y - 3, half * 2, 6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.restore();
}

export const DESIGNS: Record<CertificateDesign, Design> = {
  shyam: {
    name: "Shyam Classic",
    nameHi: "श्याम क्लासिक",
    band: ["#5e0d0d", "#ea6a0a"],
    petals: ["#7a1414", "#e0600a", "#f3b13f"],
    paper: "#fffaf0",
    title: "#7a1414",
    accent: "#b5530d",
    nameColor: "#8a2a12",
    ink: "#3a241c",
    ribbon: "#8e1b1b",
    share: ["#a5330f", "#3d0707"],
  },
  royal: {
    name: "Black & Gold",
    nameHi: "काला और सुनहरा",
    band: ["#0c0b0a", "#3a352d"],
    petals: ["#17140f", "#6b5a2e", "#d9b95c"],
    paper: "#fbf7ee",
    title: "#17140f",
    accent: "#a57c1b",
    nameColor: "#a57c1b",
    ink: "#2a261f",
    ribbon: "#17140f",
    share: ["#34302a", "#0c0b0a"],
  },
  sapphire: {
    name: "Royal Blue",
    nameHi: "शाही नीला",
    band: ["#082247", "#235fa3"],
    petals: ["#0b2a55", "#2f6fb8", "#e3c263"],
    paper: "#f4f8fd",
    title: "#0f3763",
    accent: "#a57c1b",
    nameColor: "#0f3763",
    ink: "#27323f",
    ribbon: "#0b2a55",
    share: ["#1c4f8c", "#071a38"],
  },
  emerald: {
    name: "Emerald",
    nameHi: "पन्ना हरा",
    band: ["#063324", "#1b7a5c"],
    petals: ["#0a4030", "#2a9470", "#e3c263"],
    paper: "#f6faf4",
    title: "#0f4d3a",
    accent: "#a57c1b",
    nameColor: "#0f4d3a",
    ink: "#26332c",
    ribbon: "#14604a",
    share: ["#1b7a5c", "#052a1c"],
  },
  golden: {
    name: "Golden Waves",
    nameHi: "सुनहरी लहरें",
    band: ["#5a3d0a", "#a67a1b"],
    petals: ["#6f4d0c", "#b98d25", "#f0d78a"],
    paper: "#fcf6e6",
    extra(ctx) {
      // waves rising from the lower right corner
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.translate(CERT_W, 0);
      ctx.scale(-1, 1);
      for (let i = 0; i < 16; i += 1) shape(ctx, `M0 ${1500 + i * 34} C ${170 + i * 12} ${1760 + i * 28} ${420 + i * 20} ${2180 + i * 10} ${1000 + i * 42} 2480`, undefined, gold(ctx, 0, 1500, 1200, 2480), 3);
      ctx.restore();
    },
    title: "#4a3208",
    accent: "#a57c1b",
    nameColor: "#6f500c",
    ink: "#3a332c",
    ribbon: "#b98d25",
    share: ["#9a7018", "#3a2806"],
  },
  temple: {
    name: "Temple Toran",
    nameHi: "मंदिर तोरण",
    band: ["#4a0c0c", "#8e1f1f"],
    petals: ["#6b1414", "#c2570c", "#f3b13f"],
    paper: "#fbf0d8",
    extra(ctx) {
      // a toran of small flags along the top of the paper, up to the mandala in its corner
      for (let x = 1020; x < 3060; x += 96) {
        shape(ctx, `M${x - 32} 0 H${x + 32} L${x} 84 Z`, Math.round(x / 96) % 2 ? SAFFRON : MAROON);
        ctx.beginPath();
        ctx.arc(x, 96, 9, 0, Math.PI * 2);
        ctx.fillStyle = GOLD;
        ctx.fill();
      }
    },
    title: MAROON,
    accent: "#96690a",
    nameColor: DEEP,
    ink: "#3a241c",
    ribbon: MAROON,
    share: ["#8a2222", "#2e0609"],
  },
};

export const DESIGN_IDS = Object.keys(DESIGNS) as CertificateDesign[];
/** The design used when the admin has chosen none: Shyam Classic, in saffron and maroon. */
export const DEFAULT_DESIGN: CertificateDesign = "shyam";
export const asDesign = (value: string | null | undefined): CertificateDesign => (value && value in DESIGNS ? (value as CertificateDesign) : DEFAULT_DESIGN);

/** The logo, centred on x with its top at y. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, height: number) {
  const width = (height * logo.naturalWidth) / logo.naturalHeight;
  ctx.drawImage(logo, x - width / 2, y, width, height);
}

/** The membership number without its English letters, as a Hindi card or certificate writes it. */
export const hindiNumber = (memberId: string) => memberId.replace(/^SJ-/i, "");

const dateIn = (iso: string, lang: CertificateLang) => new Date(iso).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Someone who signs a certificate: their name above the line, their title below it, and their signature, if uploaded. */
export interface Signatory {
  name: string;
  title: string;
  signatureUrl?: string | null;
}

/**
 * Everything written on a certificate, already in its language. The membership certificate and every numbered certificate
 * (events, teams, seva...) are drawn from this, so they share one layout.
 */
export interface SheetContent {
  chant: string;
  title: string;
  subtitle: string;
  presented: string;
  name: string;
  body: string;
  couplet: string;
  /** The date and a number, as [value, label]; signatories take their places when there are any. */
  date: [string, string];
  number: [string, string];
  seal: [string, string];
  signatories?: Signatory[];
  /** The address a QR code in the corner opens (the certificate's own page), when it carries one. */
  qr?: string | null;
  /** An uploaded design used instead of the drawn one, and another logo; `null` logo hides it. */
  backgroundUrl?: string | null;
  logoUrl?: string | null;
  showLogo?: boolean;
  showSeal?: boolean;
}

const QR_SIZE = 250;

/** Letters of a script written without capitals (Devanagari and others) are not spaced out and are set larger. */
const isLatin = (value: string) => !/[^\u0000-\u024F\u2000-\u206F]/.test(value);

/**
 * Draws the certificate in the chosen design. At `scale` 1 it is the full printing size; previews ask for it smaller.
 */
export async function drawCertificate(data: CertificateData, lang: CertificateLang, design: CertificateDesign = "shyam", scale = 1): Promise<HTMLCanvasElement> {
  const words = WORDS[lang];
  return drawSheet(
    {
      ...words,
      name: data.name,
      date: [dateIn(data.since, lang), words.date],
      number: [lang === "hi" ? hindiNumber(data.memberId) : data.memberId, words.id],
    },
    design,
    scale,
  );
}

async function drawQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, ink: string) {
  const QRCode = (await import("qrcode")).default;
  const code = document.createElement("canvas");
  await QRCode.toCanvas(code, url, { margin: 0, width: QR_SIZE, errorCorrectionLevel: "M", color: { dark: ink, light: "#ffffff" } });
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = 10;
  const pad = 22;
  ctx.beginPath();
  ctx.roundRect(x - QR_SIZE / 2 - pad, y - QR_SIZE / 2 - pad, QR_SIZE + pad * 2, QR_SIZE + pad * 2, 18);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(code, x - QR_SIZE / 2, y - QR_SIZE / 2, QR_SIZE, QR_SIZE);
}

/** Draws any certificate from what it says (see SheetContent), in a design. */
export async function drawSheet(content: SheetContent, design: CertificateDesign = "shyam", scale = 1): Promise<HTMLCanvasElement> {
  await loadFonts();
  const look = DESIGNS[design];
  const showLogo = content.showLogo !== false;
  const [background, ...signatures] = await Promise.all([
    content.backgroundUrl ? loadImage(content.backgroundUrl).catch(() => null) : null,
    ...(content.signatories ?? []).map((s) => (s.signatureUrl ? loadImage(s.signatureUrl).catch(() => null) : null)),
  ]);
  const ownLogo = showLogo && content.logoUrl ? await loadImage(content.logoUrl).catch(() => null) : null;
  const logo = ownLogo ?? (showLogo ? await loadImage(background ? LOGO : LIGHT_LOGO).catch(() => null) : null);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CERT_W * scale);
  canvas.height = Math.round(CERT_H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const words = content;
  const at = background ? CENTRED : content.qr ? PANEL_WITH_QR : PANEL;
  const { mid } = at;
  // A gold title is kept deep enough to read clearly on white paper.
  const title = look.title === "gold" ? blend(ctx, "#a87c17", "#6f500c", 0, 760, 0, 910) : look.title;

  if (background) {
    // an uploaded design fills the sheet, cut to its shape rather than stretched
    const ratio = Math.max(CERT_W / background.naturalWidth, CERT_H / background.naturalHeight);
    const w = background.naturalWidth * ratio;
    const h = background.naturalHeight * ratio;
    ctx.drawImage(background, (CERT_W - w) / 2, (CERT_H - h) / 2, w, h);
    text(ctx, words.chant, mid, 352, 56, look.accent, 700);
    if (logo) drawLogo(ctx, logo, mid, 388, 330);
  } else {
    paintSheet(ctx, look);
    // a Hindi certificate carries the foundation's name in Hindi; every other language, in English
    writePanel(ctx, /[\u0900-\u097F]/.test(words.title) ? "hi" : "en", logo, Boolean(ownLogo));
    text(ctx, words.chant, mid, 250, 58, look.accent, 700);
  }

  if (isLatin(words.title)) {
    spaced(ctx, words.title, mid, at.title.latin[0], at.title.latin[1], title, 800, 16, at.title.max);
    spaced(ctx, words.subtitle, mid, at.subtitle.latin[0], at.subtitle.latin[1], look.accent, 600, 14, at.subtitle.max);
    spaced(ctx, words.presented, mid, at.presented[0], at.presented[1], look.ink, 600, 6, 1800);
  } else {
    text(ctx, words.title, mid, at.title.other[0], at.title.other[1], title, 800, at.title.max);
    text(ctx, words.subtitle, mid, at.subtitle.other[0], at.subtitle.other[1], look.accent, 700, at.subtitle.max);
    text(ctx, words.presented, mid, at.presented[0], at.presented[1] + 10, look.ink, 400, 1800);
  }

  // an English name in the flowing hand, in bold so it reads easily
  if (isLatin(content.name)) text(ctx, content.name, mid, at.name.y, at.name.latin, look.nameColor, 700, at.name.max, SCRIPT);
  else text(ctx, content.name, mid, at.name.y - 5, at.name.other, look.nameColor, 700, at.name.max);
  diamondLine(ctx, mid, at.name.line, at.name.half);

  // The words are set a little smaller where needed, so they always fit in the room above the couplet.
  let bodySize = at.body.size;
  ctx.font = font(bodySize);
  while (bodySize > 36 && wrap(ctx, words.body, at.body.width).length * bodySize * 1.65 > at.body.height) {
    bodySize -= 2;
    ctx.font = font(bodySize);
  }
  paragraph(ctx, words.body, mid, at.body.y, at.body.width, bodySize, Math.round(bodySize * 1.65), look.ink);
  text(ctx, words.couplet, mid, at.couplet, 64, look.accent, 700, at.body.width);

  // Along the foot: the date and the number, or the signatories in their place (the date first while there is room).
  const signatories = (content.signatories ?? []).slice(0, 3);
  type Slot = { kind: "fact"; value: string; label: string } | { kind: "sign"; who: Signatory; picture: HTMLImageElement | null };
  const signs: Slot[] = signatories.map((who, i) => ({ kind: "sign", who, picture: signatures[i] ?? null }));
  const date: Slot = { kind: "fact", value: words.date[0], label: words.date[1] };
  const number: Slot = { kind: "fact", value: words.number[0], label: words.number[1] };
  const slots: Slot[] = signs.length === 0 ? [date, number] : signs.length === 1 ? [date, signs[0]] : signs;
  const xs = slots.length === 3 ? at.foot.three : at.foot.two;
  const { wide } = at.foot;
  // the number and date not shown along the foot go under the QR code
  const shown = new Set(slots);
  const left_out = [number, date].filter((s) => !shown.has(s)) as { value: string; label: string }[];

  slots.forEach((slot, i) => {
    const x = xs[i];
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - wide / 2, 2074, wide, 4);
    if (slot.kind === "fact") {
      text(ctx, slot.value, x, 2045, 54, look.ink, 700, wide + 60);
      text(ctx, slot.label, x, 2134, 42, look.accent, 600, wide);
      return;
    }
    if (slot.picture) {
      const h = Math.min(150, ((wide - 60) * slot.picture.naturalHeight) / slot.picture.naturalWidth);
      const w = (h * slot.picture.naturalWidth) / slot.picture.naturalHeight;
      ctx.drawImage(slot.picture, x - w / 2, 2066 - h, w, h);
      text(ctx, slot.who.name, x, 2130, 46, look.ink, 700, wide);
      text(ctx, slot.who.title, x, 2186, 38, look.accent, 600, wide);
    } else {
      text(ctx, slot.who.name, x, 2045, 50, look.ink, 700, wide + 30);
      text(ctx, slot.who.title, x, 2134, 40, look.accent, 600, wide);
    }
  });

  // the seal stands on the panel; on an uploaded design, between the two at the foot
  if (content.showSeal !== false && !(background && slots.length === 3)) medal(ctx, at.medal.x, at.medal.y, at.medal.r, look.ribbon, words.seal);
  if (content.qr) {
    const [qx, qy] = at.qr;
    await drawQr(ctx, content.qr, qx, qy, look.title === "gold" ? "#3d0a0a" : (look.title as string));
    // one below the other, so they stay clear of a third signatory
    left_out.forEach((s, i) => text(ctx, s.value, qx, qy + QR_SIZE / 2 + 76 + i * 42, 32, look.ink, 700, 360));
  }
  return canvas;
}

export type ShareShape = "square" | "story" | "wide";

export const SHARE_SIZE: Record<ShareShape, [number, number]> = { square: [1080, 1080], story: [1080, 1920], wide: [1200, 630] };

export const SHARE_LINE: Record<CertificateLang, string> = {
  hi: "श्याम जगत फाउंडेशन परिवार से जुड़कर धन्य हूँ",
  en: "Blessed to be part of the Shyam Jagat Foundation family",
};

/** What goes with the picture when it is posted. */
export const shareCaption = (lang: CertificateLang, link: string) =>
  lang === "hi" ? `जय श्री श्याम 🙏 ${SHARE_LINE.hi}। आप भी जुड़िए: ${link}` : `Jai Shri Shyam 🙏 ${SHARE_LINE.en}. Join us too: ${link}`;

/** The certificate set on a maroon background, in the shape a social network likes. */
export function drawShare(certificate: HTMLCanvasElement, format: ShareShape, lang: CertificateLang, website: string, design: CertificateDesign = "shyam"): HTMLCanvasElement {
  const [w, h] = SHARE_SIZE[format];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const back = ctx.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, DESIGNS[design].share[0]);
  back.addColorStop(1, DESIGNS[design].share[1]);
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  rosette(ctx, w, 0, Math.min(w, h) * 0.55, LIGHT_GOLD, 0.25, 2);
  rosette(ctx, 0, h, Math.min(w, h) * 0.55, LIGHT_GOLD, 0.25, 2);

  const place = (x: number, y: number, width: number) => {
    const height = (width * CERT_H) / CERT_W;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(certificate, x, y, width, height);
    ctx.restore();
    return y + height;
  };

  if (format === "wide") {
    const height = h - 60;
    const width = (height * CERT_W) / CERT_H;
    place(30, 30, width);
    const x = 30 + width + (w - width - 30) / 2;
    const room = w - width - 80;
    text(ctx, WORDS[lang].chant, x, 92, 26, LIGHT_GOLD, 700, room);
    ORG[lang].join(" ").split(" ").forEach((word, i) => text(ctx, word, x, 170 + i * 62, 56, "#ffffff", 800, room));
    text(ctx, TAGLINE, x, 345, 25, LIGHT_GOLD, 700, room);
    paragraph(ctx, SHARE_LINE[lang], x, 415, room, 24, 38, "#fff8ec", 600);
    text(ctx, website, x, h - 60, 24, LIGHT_GOLD, 700, room);
    return canvas;
  }

  const tall = format === "story";
  text(ctx, WORDS[lang].chant, w / 2, tall ? 190 : 52, tall ? 44 : 28, LIGHT_GOLD, 700);
  if (tall) {
    const [first, second] = ORG[lang];
    text(ctx, first, w / 2, 320, 122, "#ffffff", 800, w - 100);
    text(ctx, second, w / 2, 430, 84, "#ffe9b0", 800, w - 200);
  } else text(ctx, ORG[lang].join(" "), w / 2, 126, 72, "#ffffff", 800, w - 80);
  text(ctx, TAGLINE, w / 2, tall ? 510 : 178, tall ? 48 : 34, LIGHT_GOLD, 700);
  const end = place(40, tall ? 600 : 215, w - 80);
  paragraph(ctx, SHARE_LINE[lang], w / 2, end + (tall ? 130 : 58), w - 120, tall ? 50 : 30, tall ? 76 : 42, "#fff8ec", 700);
  if (tall) text(ctx, lang === "hi" ? "आप भी जुड़िए" : "Join us too", w / 2, end + 360, 54, LIGHT_GOLD, 700);
  text(ctx, website, w / 2, tall ? end + 440 : h - 34, tall ? 42 : 28, tall ? "#fff8ec" : LIGHT_GOLD, 700);
  return canvas;
}
