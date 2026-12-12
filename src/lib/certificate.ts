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

/** The logo without the empty space around it. */
const LOGO = "/images/brand/logo-mark.png";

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
    body: "श्याम जगत फाउंडेशन परिवार से जुड़ने के लिए आपका हृदय से अभिनंदन एवं आभार। हारे के सहारे बाबा श्याम की भक्ति, सेवा और समर्पण के इस पावन पथ पर आपका साथ हमारे लिए सौभाग्य की बात है। बाबा श्याम की कृपा आप और आपके परिवार पर सदा बनी रहे, यही हमारी प्रार्थना है।",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "सदस्यता क्रमांक",
    date: "दिनांक",
    seal: ["श्री", "श्याम"],
  },
  en: {
    chant: "॥ जय श्री श्याम ॥",
    title: "CERTIFICATE",
    subtitle: "OF APPRECIATION",
    presented: "THIS CERTIFICATE IS PROUDLY PRESENTED TO",
    body: "With a heartfelt welcome and sincere thanks for joining the Shyam Jagat Foundation family. Your companionship on this sacred path of devotion, seva and surrender to Baba Shyam, the support of those who have none, is a blessing to us. May the grace of Baba Shyam remain with you and your family always.",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "Membership ID",
    date: "Date",
    seal: ["श्री", "श्याम"],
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
  ]).catch(() => undefined);
}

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

/** Letters set apart, for English capitals only: Hindi letters join and must never be spaced. */
function spaced(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string | CanvasGradient, weight: number, gap: number) {
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const letters = Array.from(value);
  const widths = letters.map((l) => ctx.measureText(l).width);
  let at = x - (widths.reduce((a, b) => a + b, 0) + gap * (letters.length - 1)) / 2;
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

function border(ctx: CanvasRenderingContext2D, inset: number, color: string | CanvasGradient, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(inset, inset, CERT_W - inset * 2, CERT_H - inset * 2);
}

/** Draws something, then the same again turned half way round, for the opposite corner. */
function andOpposite(ctx: CanvasRenderingContext2D, draw: () => void) {
  draw();
  ctx.save();
  ctx.translate(CERT_W, CERT_H);
  ctx.rotate(Math.PI);
  draw();
  ctx.restore();
}

/** A scrolled corner ornament, growing from (x, y) along both edges. flipX / flipY turn it for the other corners. */
function flourish(ctx: CanvasRenderingContext2D, x: number, y: number, color: string | CanvasGradient, flipX = 1, flipY = 1, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX * size, flipY * size);
  ctx.lineCap = "round";
  const arm = () => {
    shape(ctx, "M20 20 C 180 20 300 24 420 60 C 500 84 520 160 460 180 C 410 196 380 150 410 125", undefined, color, 10);
    shape(ctx, "M60 60 C 150 62 230 80 260 130 C 285 176 240 215 205 190 C 182 172 192 140 220 140", undefined, color, 7);
    shape(ctx, "M300 38 C 340 10 390 6 430 22 C 396 34 356 48 300 38 Z", color);
  };
  arm();
  // the same arm mirrored across the corner's diagonal
  ctx.transform(0, 1, 1, 0, 0, 0);
  arm();
  ctx.restore();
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
  ctx.font = font(r * 0.3, 800);
  ctx.fillText(words[0], 0, -r * 0.18);
  ctx.fillText(words[1], 0, r * 0.2);
  ctx.restore();
}

/* ───────── the designs ───────── */

interface Design {
  name: string;
  nameHi: string;
  /** The sheet itself and its ornaments. */
  paint: (ctx: CanvasRenderingContext2D) => void;
  title: string | "gold";
  accent: string;
  nameColor: string;
  ink: string;
  ribbon: string;
  medal: { x: number; y: number; r: number };
  /** Where the date and the membership number stand. */
  facts: [number, number];
  /** The two colours behind the certificate in the pictures made for posting. */
  share: [string, string];
}

const white = (ctx: CanvasRenderingContext2D, edge = "#fdf8ec") => {
  const paper = ctx.createRadialGradient(CERT_W / 2, CERT_H / 2, 300, CERT_W / 2, CERT_H / 2, CERT_W * 0.62);
  paper.addColorStop(0, "#ffffff");
  paper.addColorStop(1, edge);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, CERT_W, CERT_H);
};

const BOTTOM_MEDAL = { x: CERT_W / 2, y: 2050, r: 165 };
/** The date and number where the medal stands between them, and where it stands elsewhere. */
const AROUND_MEDAL: [number, number] = [1060, 2448];
const TOGETHER: [number, number] = [1250, 2258];

/** Diagonal bands across the top right and bottom left corners. */
function bands(ctx: CanvasRenderingContext2D, dark: string, darker: string) {
  andOpposite(ctx, () => {
    shape(ctx, "M2300 0 H2345 L3508 1163 V1208 Z", gold(ctx, 2300, 0, 3508, 1200));
    shape(ctx, "M2390 0 H2520 L3508 988 V1118 Z", gold(ctx, 3508, 0, 2400, 900));
    shape(ctx, "M2520 0 H3508 V988 Z", blend(ctx, dark, darker, 3508, 0, 2700, 700));
    shape(ctx, "M2960 0 H3020 L3508 488 V548 Z", gold(ctx, 2960, 0, 3508, 548));
  });
}

export const DESIGNS: Record<CertificateDesign, Design> = {
  shyam: {
    name: "Shyam Classic",
    nameHi: "श्याम क्लासिक",
    paint(ctx) {
      white(ctx);
      border(ctx, 120, gold(ctx, 0, 0, CERT_W, CERT_H), 14);
      border(ctx, 150, GOLD, 3);
      andOpposite(ctx, () => {
        shape(ctx, "M1760 0 C 2560 40 3210 320 3508 1340 V0 Z", gold(ctx, 1800, 0, 3508, 1300));
        shape(ctx, "M1960 0 C 2680 60 3250 330 3508 1180 V0 Z", blend(ctx, "#8e1b1b", "#3d0707", 2400, 700, 3508, 0));
        shape(ctx, "M2300 0 C 2880 110 3300 400 3508 900", undefined, gold(ctx, 2300, 0, 3508, 900), 8);
      });
      flourish(ctx, 190, 190, gold(ctx, 190, 190, 700, 700));
      flourish(ctx, CERT_W - 190, CERT_H - 190, gold(ctx, 2800, 2300, 3300, 1800), -1, -1, 0.55);
    },
    title: "gold",
    accent: "#8e1b1b",
    nameColor: "#8a6414",
    ink: "#3a241c",
    ribbon: "#8e1b1b",
    medal: BOTTOM_MEDAL,
    facts: AROUND_MEDAL,
    share: ["#8a2222", "#2e0609"],
  },
  royal: {
    name: "Black & Gold",
    nameHi: "काला और सुनहरा",
    paint(ctx) {
      white(ctx, "#fbf7ee");
      border(ctx, 130, "#1c1a17", 6);
      border(ctx, 160, gold(ctx, 0, 0, CERT_W, CERT_H), 10);
      bands(ctx, "#2b2926", "#0c0b0a");
    },
    title: "#17140f",
    accent: "#a57c1b",
    nameColor: "#a57c1b",
    ink: "#2a261f",
    ribbon: "#17140f",
    medal: { x: 3060, y: 560, r: 215 },
    facts: TOGETHER,
    share: ["#34302a", "#0c0b0a"],
  },
  sapphire: {
    name: "Royal Blue",
    nameHi: "शाही नीला",
    paint(ctx) {
      white(ctx, "#f4f8fd");
      border(ctx, 150, gold(ctx, 0, 0, CERT_W, CERT_H), 6);
      shape(ctx, "M3508 1180 C 3320 1920 2880 2300 2260 2480 H3508 Z", gold(ctx, 2300, 2480, 3508, 1200));
      shape(ctx, "M3508 1420 C 3330 2020 2960 2330 2480 2480 H3508 Z", blend(ctx, "#2a6bb0", "#0b2a55", 2800, 2000, 3508, 2480));
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.25)";
      ctx.shadowBlur = 30;
      shape(ctx, "M320 0 H800 V940 L560 800 L320 940 Z", blend(ctx, "#0b2a55", "#1c4f8c", 320, 0, 800, 900));
      ctx.restore();
      shape(ctx, "M352 0 V882 L560 760 L768 882 V0", undefined, gold(ctx, 352, 0, 768, 880), 7);
      flourish(ctx, CERT_W - 190, 190, gold(ctx, 3300, 190, 2800, 700), -1, 1);
      flourish(ctx, 190, CERT_H - 190, gold(ctx, 190, 2290, 600, 1900), 1, -1, 0.75);
    },
    title: "#0f3763",
    accent: "#a57c1b",
    nameColor: "#0f3763",
    ink: "#27323f",
    ribbon: "#0b2a55",
    medal: { x: 560, y: 520, r: 190 },
    facts: TOGETHER,
    share: ["#1c4f8c", "#071a38"],
  },
  emerald: {
    name: "Emerald",
    nameHi: "पन्ना हरा",
    paint(ctx) {
      white(ctx, "#f6faf4");
      andOpposite(ctx, () => {
        shape(ctx, "M2140 0 H3508 V150 Z", "#14604a");
        shape(ctx, "M3508 0 V1500 L3230 0 Z", "#14604a");
        shape(ctx, "M2560 0 H3508 V860 Z", blend(ctx, "#1b7a5c", "#073826", 2700, 700, 3508, 0));
        shape(ctx, "M2420 0 H2520 L3508 898 V996 Z", gold(ctx, 2420, 0, 3508, 990));
      });
      border(ctx, 140, gold(ctx, 0, 0, CERT_W, CERT_H), 8);
      border(ctx, 168, "#14604a", 3);
    },
    title: "#0f4d3a",
    accent: "#a57c1b",
    nameColor: "#0f4d3a",
    ink: "#26332c",
    ribbon: "#14604a",
    medal: { x: 520, y: 540, r: 205 },
    facts: TOGETHER,
    share: ["#1b7a5c", "#052a1c"],
  },
  golden: {
    name: "Golden Waves",
    nameHi: "सुनहरी लहरें",
    paint(ctx) {
      white(ctx, "#fcf6e6");
      ctx.save();
      ctx.globalAlpha = 0.55;
      andOpposite(ctx, () => {
        for (let i = 0; i < 24; i += 1) {
          shape(ctx, `M-40 ${380 + i * 34} C ${260 + i * 6} ${240 + i * 26} ${420 + i * 34} ${900 - i * 16} ${640 + i * 46} ${420 - i * 14} S ${1040 + i * 30} ${40 + i * 4} ${900 + i * 52} -40`, undefined, gold(ctx, 0, 700, 1500, 0), 3);
        }
      });
      ctx.restore();
      border(ctx, 150, gold(ctx, 0, 0, CERT_W, CERT_H), 7);
    },
    title: "#2c2723",
    accent: "#a57c1b",
    nameColor: "#1f1a16",
    ink: "#3a332c",
    ribbon: "#b98d25",
    medal: BOTTOM_MEDAL,
    facts: AROUND_MEDAL,
    share: ["#9a7018", "#3a2806"],
  },
  temple: {
    name: "Temple Toran",
    nameHi: "मंदिर तोरण",
    paint(ctx) {
      white(ctx, "#fbf0d8");
      rosette(ctx, CERT_W / 2, CERT_H / 2 + 60, 760, GOLD, 0.09, 5);
      border(ctx, 150, MAROON, 40);
      border(ctx, 150, LIGHT_GOLD, 5);
      border(ctx, 192, GOLD, 10);
      border(ctx, 214, GOLD, 3);
      ctx.save();
      ctx.beginPath();
      ctx.rect(214, 214, CERT_W - 428, CERT_H - 428);
      ctx.clip();
      for (const x of [214, CERT_W - 214]) for (const y of [214, CERT_H - 214]) rosette(ctx, x, y, 330, MAROON, 0.4, 5);
      ctx.restore();
      // a toran of small flags hanging from the top, leaving the middle clear
      for (let x = 620; x <= CERT_W - 620; x += 92) {
        if (Math.abs(x - CERT_W / 2) < 560) continue;
        shape(ctx, `M${x - 30} 217 H${x + 30} L${x} 284 Z`, Math.round(x / 92) % 2 ? SAFFRON : MAROON);
        ctx.beginPath();
        ctx.arc(x, 296, 8, 0, Math.PI * 2);
        ctx.fillStyle = GOLD;
        ctx.fill();
      }
    },
    title: MAROON,
    accent: GOLD,
    nameColor: DEEP,
    ink: "#3a241c",
    ribbon: MAROON,
    medal: { x: CERT_W / 2, y: 2030, r: 150 },
    facts: AROUND_MEDAL,
    share: ["#8a2222", "#2e0609"],
  },
};

export const DESIGN_IDS = Object.keys(DESIGNS) as CertificateDesign[];
/** The design used when the admin has chosen none: Royal Blue. */
export const DEFAULT_DESIGN: CertificateDesign = "sapphire";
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

/** Where the QR code stands in each design: a corner its ornaments leave free. */
const QR_AT: Record<CertificateDesign, [number, number]> = {
  shyam: [3000, 1960],
  royal: [3060, 1990],
  sapphire: [700, 1980],
  emerald: [3060, 1990],
  golden: [520, 1980],
  temple: [3000, 1950],
};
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
  const [logo, background, ...signatures] = await Promise.all([
    showLogo ? loadImage(content.logoUrl || LOGO).catch(() => (content.logoUrl ? loadImage(LOGO).catch(() => null) : null)) : null,
    content.backgroundUrl ? loadImage(content.backgroundUrl).catch(() => null) : null,
    ...(content.signatories ?? []).map((s) => (s.signatureUrl ? loadImage(s.signatureUrl).catch(() => null) : null)),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CERT_W * scale);
  canvas.height = Math.round(CERT_H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const words = content;
  const mid = CERT_W / 2;
  // A gold title is kept deep enough to read clearly on white paper.
  const title = look.title === "gold" ? blend(ctx, "#a87c17", "#6f500c", 0, 760, 0, 910) : look.title;

  if (background) {
    // an uploaded design fills the sheet, cut to its shape rather than stretched
    const ratio = Math.max(CERT_W / background.naturalWidth, CERT_H / background.naturalHeight);
    const w = background.naturalWidth * ratio;
    const h = background.naturalHeight * ratio;
    ctx.drawImage(background, (CERT_W - w) / 2, (CERT_H - h) / 2, w, h);
  } else look.paint(ctx);
  text(ctx, words.chant, mid, 352, 56, look.accent, 700);
  if (logo) drawLogo(ctx, logo, mid, 388, 330);

  if (isLatin(words.title)) {
    spaced(ctx, words.title, mid, 905, words.title.length > 12 ? 150 : 196, title, 800, 16);
    spaced(ctx, words.subtitle, mid, 1015, words.subtitle.length > 24 ? 60 : 76, look.accent, 600, 14);
    spaced(ctx, words.presented, mid, 1140, 46, look.ink, 600, 6);
  } else {
    text(ctx, words.title, mid, 898, 200, title, 800, 2300);
    text(ctx, words.subtitle, mid, 1012, 66, look.accent, 700, 1800);
    text(ctx, words.presented, mid, 1138, 56, look.ink);
  }

  // an English name in the flowing hand, in bold so it reads easily
  if (isLatin(content.name)) text(ctx, content.name, mid, 1362, 230, look.nameColor, 700, 2100, SCRIPT);
  else text(ctx, content.name, mid, 1355, 156, look.nameColor, 700, 2100);

  // a fine line under the name, with a diamond at its middle
  const line = ctx.createLinearGradient(mid - 940, 0, mid + 940, 0);
  line.addColorStop(0, "rgba(184,134,11,0)");
  line.addColorStop(0.5, GOLD);
  line.addColorStop(1, "rgba(184,134,11,0)");
  ctx.fillStyle = line;
  ctx.fillRect(mid - 940, 1425, 1880, 6);
  ctx.save();
  ctx.translate(mid, 1428);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.restore();

  // The words are set a little smaller where needed, so they always fit in the room above the couplet (three lines, or
  // four at the smallest size).
  const room = 2420;
  let bodySize = 56;
  ctx.font = font(bodySize);
  while (bodySize > 38 && wrap(ctx, words.body, room).length * bodySize * 1.65 > 300) {
    bodySize -= 2;
    ctx.font = font(bodySize);
  }
  paragraph(ctx, words.body, mid, 1535, room, bodySize, Math.round(bodySize * 1.65), look.ink);
  text(ctx, words.couplet, mid, 1830, 64, look.accent, 700);

  // Along the foot: the date and the number, or the signatories in their place (the date first while there is room).
  const signatories = (content.signatories ?? []).slice(0, 3);
  type Slot = { kind: "fact"; value: string; label: string } | { kind: "sign"; who: Signatory; picture: HTMLImageElement | null };
  const signs: Slot[] = signatories.map((who, i) => ({ kind: "sign", who, picture: signatures[i] ?? null }));
  const date: Slot = { kind: "fact", value: words.date[0], label: words.date[1] };
  const number: Slot = { kind: "fact", value: words.number[0], label: words.number[1] };
  const slots: Slot[] = signs.length === 0 ? [date, number] : signs.length === 1 ? [date, signs[0]] : signs;
  const [left, right] = look.facts;
  const bottomMedal = look.medal.y > CERT_H / 2 && Math.abs(look.medal.x - mid) < 10;
  const xs = slots.length === 3 ? [left - 120, mid, right + 120] : [left, right];
  // the number and date not shown along the foot go under the QR code
  const shown = new Set(slots);
  const left_out = [number, date].filter((s) => !shown.has(s)) as { value: string; label: string }[];

  slots.forEach((slot, i) => {
    const x = xs[i];
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - 270, 2074, 540, 4);
    if (slot.kind === "fact") {
      text(ctx, slot.value, x, 2045, 54, look.ink, 700, 620);
      text(ctx, slot.label, x, 2134, 42, look.accent, 600, 540);
      return;
    }
    if (slot.picture) {
      const h = Math.min(150, (480 * slot.picture.naturalHeight) / slot.picture.naturalWidth);
      const w = (h * slot.picture.naturalWidth) / slot.picture.naturalHeight;
      ctx.drawImage(slot.picture, x - w / 2, 2066 - h, w, h);
      text(ctx, slot.who.name, x, 2130, 46, look.ink, 700, 560);
      text(ctx, slot.who.title, x, 2186, 38, look.accent, 600, 560);
    } else {
      text(ctx, slot.who.name, x, 2045, 50, look.ink, 700, 600);
      text(ctx, slot.who.title, x, 2134, 40, look.accent, 600, 560);
    }
  });

  if (content.showSeal !== false && !(slots.length === 3 && bottomMedal)) medal(ctx, look.medal.x, look.medal.y, look.medal.r, look.ribbon, words.seal);
  if (content.qr) {
    const [qx, qy] = QR_AT[design];
    await drawQr(ctx, content.qr, qx, qy - 40, look.title === "gold" ? "#3d0a0a" : (look.title as string));
    if (left_out.length) text(ctx, left_out.map((s) => s.value).join("  ·  "), qx, qy + QR_SIZE / 2 + 40, 30, look.ink, 700, 620);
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
    text(ctx, WORDS[lang].chant, x, 150, 28, LIGHT_GOLD, 700, w - width - 80);
    paragraph(ctx, SHARE_LINE[lang], x, 260, w - width - 80, 36, 56, "#fff8ec", 700);
    text(ctx, website, x, h - 80, 24, LIGHT_GOLD, 600, w - width - 80);
    return canvas;
  }

  const tall = format === "story";
  text(ctx, WORDS[lang].chant, w / 2, tall ? 270 : 86, tall ? 52 : 36, LIGHT_GOLD, 700);
  paragraph(ctx, SHARE_LINE[lang], w / 2, tall ? 390 : 150, w - 120, tall ? 58 : 38, tall ? 88 : 52, "#fff8ec", 700);
  const end = place(40, tall ? 630 : 235, w - 80);
  text(ctx, tall ? (lang === "hi" ? "आप भी जुड़िए" : "Join us too") : website, w / 2, end + (tall ? 190 : 80), tall ? 56 : 30, LIGHT_GOLD, 700);
  if (tall) text(ctx, website, w / 2, end + 290, 38, "#fff8ec", 600);
  return canvas;
}
