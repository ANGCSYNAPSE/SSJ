/**
 * The certificate of appreciation a member receives, in several designs, and the pictures made from it for sharing.
 *
 * It is drawn on a canvas, at the size of an A4 sheet lying on its side at 300 dots to the inch (3508 × 2480), so what is on
 * the screen is exactly what is printed and framed. Words, seal and QR stay well inside the sheet (more than 12 mm from each
 * edge), because a frame covers the edges and a home printer cannot print right up to them. Being a drawing, it is never
 * touched by the page's automatic translation. The same drawing, made smaller, is used for previews.
 */
export type CertificateLang = "hi" | "en";

export type CertificateDesign = "shyam" | "royal" | "sapphire" | "emerald" | "golden" | "temple";

export interface CertificateData {
  name: string;
  memberId: string;
  /** When they joined (ISO date). */
  since: string;
  city?: string | null;
  /** Where the QR code leads: this certificate's own page. */
  verifyUrl: string;
}

/** The logo without the empty space around it. */
const LOGO = "/images/brand/logo-mark.png";

export const CERT_W = 3508;
export const CERT_H = 2480;

const SERIF = '"Noto Serif Devanagari", Georgia, "Times New Roman", serif';
/** The flowing hand used for an English name. Hindi names use the serif: their letters have no such face. */
const SCRIPT = '"Great Vibes", "Snell Roundhand", "Segoe Script", cursive';
const MAROON = "#6b1414";
const DEEP = "#3d0a0a";
const GOLD = "#b8860b";
const LIGHT_GOLD = "#e8c46a";
const SAFFRON = "#c2570c";

const WORDS: Record<CertificateLang, { chant: string; title: string; subtitle: string; presented: string; body: string; couplet: string; id: string; date: string; verify: string; seal: [string, string] }> = {
  hi: {
    chant: "॥ जय श्री श्याम ॥",
    title: "सम्मान पत्र",
    subtitle: "CERTIFICATE OF APPRECIATION",
    presented: "सप्रेम एवं सादर प्रदान किया जाता है",
    body: "श्री श्याम जगत परिवार से जुड़ने के लिए आपका हृदय से अभिनंदन एवं आभार। हारे के सहारे बाबा श्याम की भक्ति, सेवा और समर्पण के इस पावन पथ पर आपका साथ हमारे लिए सौभाग्य की बात है। बाबा श्याम की कृपा आप और आपके परिवार पर सदा बनी रहे, यही हमारी प्रार्थना है।",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "सदस्यता क्रमांक",
    date: "दिनांक",
    verify: "सत्यापन हेतु स्कैन करें",
    seal: ["श्री", "श्याम"],
  },
  en: {
    chant: "॥ जय श्री श्याम ॥",
    title: "CERTIFICATE",
    subtitle: "OF APPRECIATION",
    presented: "THIS CERTIFICATE IS PROUDLY PRESENTED TO",
    body: "With a heartfelt welcome and sincere thanks for joining the Shree Shyam Jagat family. Your companionship on this sacred path of devotion, seva and surrender to Baba Shyam, the support of those who have none, is a blessing to us. May the grace of Baba Shyam remain with you and your family always.",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    id: "Membership ID",
    date: "Date",
    verify: "Scan to verify",
    seal: ["श्री", "श्याम"],
  },
};

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let wanted = images.get(src);
  if (!wanted) {
    wanted = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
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
  const sample = "सम्मान पत्र श्री श्याम जगत";
  await Promise.all([
    ...[400, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 80px "Noto Serif Devanagari"`, sample)),
    document.fonts.load('120px "Great Vibes"'),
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
  /** The sheet itself and its ornaments. */
  paint: (ctx: CanvasRenderingContext2D) => void;
  title: string | "gold";
  accent: string;
  nameColor: string;
  ink: string;
  ribbon: string;
  medal: { x: number; y: number; r: number };
  qr: { x: number; y: number };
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
const BOTTOM_QR = { x: CERT_W / 2 - 115, y: 1925 };
const SIDE_QR = { x: 2960, y: 1920 };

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
    qr: { x: 2760, y: 1830 },
    facts: [1010, 2440],
    share: ["#8a2222", "#2e0609"],
  },
  royal: {
    name: "Black & Gold",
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
    qr: BOTTOM_QR,
    facts: [1130, 2378],
    share: ["#34302a", "#0c0b0a"],
  },
  sapphire: {
    name: "Royal Blue",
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
    qr: BOTTOM_QR,
    facts: [1130, 2378],
    share: ["#1c4f8c", "#071a38"],
  },
  emerald: {
    name: "Emerald",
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
    qr: BOTTOM_QR,
    facts: [1130, 2378],
    share: ["#1b7a5c", "#052a1c"],
  },
  golden: {
    name: "Golden Waves",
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
    qr: { x: 2900, y: 1880 },
    facts: [1010, 2440],
    share: ["#9a7018", "#3a2806"],
  },
  temple: {
    name: "Temple Toran",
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
    qr: SIDE_QR,
    facts: [1010, 2440],
    share: ["#8a2222", "#2e0609"],
  },
};

export const DESIGN_IDS = Object.keys(DESIGNS) as CertificateDesign[];
export const asDesign = (value: string | null | undefined): CertificateDesign => (value && value in DESIGNS ? (value as CertificateDesign) : "shyam");

/** The logo, centred on x with its top at y. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, height: number) {
  const width = (height * logo.naturalWidth) / logo.naturalHeight;
  ctx.drawImage(logo, x - width / 2, y, width, height);
}

const dateIn = (iso: string, lang: CertificateLang) => new Date(iso).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });

/**
 * Draws the certificate in the chosen design. At `scale` 1 it is the full printing size; previews ask for it smaller.
 */
export async function drawCertificate(data: CertificateData, lang: CertificateLang, design: CertificateDesign = "shyam", scale = 1): Promise<HTMLCanvasElement> {
  await loadFonts();
  const look = DESIGNS[design];
  const [logo, qr] = await Promise.all([
    loadImage(LOGO).catch(() => null),
    import("qrcode").then(async (QRCode) => {
      const canvas = document.createElement("canvas");
      await QRCode.toCanvas(canvas, data.verifyUrl, { margin: 1, width: 460, errorCorrectionLevel: "M", color: { dark: "#1c120c", light: "#ffffff" } });
      return canvas;
    }),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CERT_W * scale);
  canvas.height = Math.round(CERT_H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const words = WORDS[lang];
  const mid = CERT_W / 2;
  // A gold title is kept deep enough to read clearly on white paper.
  const title = look.title === "gold" ? blend(ctx, "#a87c17", "#6f500c", 0, 760, 0, 910) : look.title;

  look.paint(ctx);
  text(ctx, words.chant, mid, 352, 56, look.accent, 700);
  if (logo) drawLogo(ctx, logo, mid, 388, 330);

  if (lang === "en") {
    spaced(ctx, words.title, mid, 905, 196, title, 800, 16);
    spaced(ctx, words.subtitle, mid, 1015, 76, look.accent, 600, 14);
    spaced(ctx, words.presented, mid, 1140, 46, look.ink, 600, 6);
  } else {
    text(ctx, words.title, mid, 898, 200, title, 800, 2300);
    spaced(ctx, words.subtitle, mid, 1010, 60, look.accent, 700, 12);
    text(ctx, words.presented, mid, 1138, 56, look.ink);
  }

  if (/[\u0900-\u097F]/.test(data.name)) text(ctx, data.name, mid, 1355, 156, look.nameColor, 700, 2100);
  else text(ctx, data.name, mid, 1355, 230, look.nameColor, 400, 2100, SCRIPT);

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

  // The words are set a little smaller where needed, so they always sit in three lines above the couplet.
  const room = 2420;
  let bodySize = 56;
  ctx.font = font(bodySize);
  while (bodySize > 42 && wrap(ctx, words.body, room).length > 3) {
    bodySize -= 2;
    ctx.font = font(bodySize);
  }
  paragraph(ctx, words.body, mid, 1535, room, bodySize, Math.round(bodySize * 1.65), look.ink);
  text(ctx, words.couplet, mid, 1830, 64, look.accent, 700);

  // the date on one side and the membership number on the other
  const [left, right] = look.facts;
  const facts: [number, string, string][] = [
    [left, dateIn(data.since, lang), words.date],
    [right, data.memberId, words.id],
  ];
  facts.forEach(([x, value, label]) => {
    text(ctx, value, x, 2045, 54, look.ink, 700, 620);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - 270, 2074, 540, 4);
    text(ctx, label, x, 2134, 42, look.accent, 600, 540);
  });

  medal(ctx, look.medal.x, look.medal.y, look.medal.r, look.ribbon, words.seal);

  const size = 230;
  const { x: qx, y: qy } = look.qr;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qx - 12, qy - 12, size + 24, size + 66);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.strokeRect(qx - 12, qy - 12, size + 24, size + 66);
  ctx.drawImage(qr, qx, qy, size, size);
  text(ctx, words.verify, qx + size / 2, qy + size + 36, 28, "#1c120c", 600, size);
  return canvas;
}

export type ShareShape = "square" | "story" | "wide";

export const SHARE_SIZE: Record<ShareShape, [number, number]> = { square: [1080, 1080], story: [1080, 1920], wide: [1200, 630] };

export const SHARE_LINE: Record<CertificateLang, string> = {
  hi: "श्री श्याम जगत परिवार से जुड़कर धन्य हूँ",
  en: "Blessed to be part of the Shree Shyam Jagat family",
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
