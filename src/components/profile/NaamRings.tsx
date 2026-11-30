/**
 * Rings of the chant "जय श्री श्याम" spreading outward from the photo, each ring a little larger, a little fainter and a little
 * blurrier than the one inside it, like a chant going out in waves. Draws only the rings; the photo sits on top of it, in the
 * middle. Everything is in a box 120 wide, with the centre at 0,0, so it scales to any size by the width given.
 *
 * Every word is set as one piece and turned to its place on the circle. Hindi letters join into one shape (the top line runs
 * through them), so text must never be stretched along a curved path or letter-spaced: that pulls "श्याम" apart into "श्या म".
 *
 * It is pure SVG: it stays sharp at any size, it is saved with the card picture, and the rings turn slowly (each the other way
 * round to its neighbour) unless the visitor prefers less motion.
 */
const FONT = '"Noto Sans Devanagari","Nirmala UI","Mangal","Kohinoor Devanagari",sans-serif';

/** The three words of the chant, with the room each one takes (in text sizes). */
const WORDS = [
  { text: "जय", width: 1.2 },
  { text: "श्री", width: 1.0 },
  { text: "श्याम", width: 2.05 },
];
const WORD_GAP = 0.34;
/** The least room between one chant and the next, where a small dot sits. */
const CHANT_GAP = 1.1;
const CHANT_WIDTH = WORDS.reduce((sum, w) => sum + w.width, 0) + WORD_GAP * (WORDS.length - 1);

// radius, text size, opacity, blur: all growing outward from the photo, which has a radius of about 22
const RINGS = [
  { r: 28.5, size: 5.4, o: 1, blur: 0 },
  { r: 35, size: 6.4, o: 0.92, blur: 0.15 },
  { r: 42.5, size: 7.8, o: 0.78, blur: 0.4 },
  { r: 50.5, size: 9.2, o: 0.6, blur: 0.8 },
  { r: 59, size: 10.8, o: 0.42, blur: 1.3 },
];

/** Where each word and dot of one ring goes, as angles from the top. */
function layout(r: number, size: number) {
  // Measured a little above the base line, through the middle of the letters.
  const circumference = 2 * Math.PI * (r + size * 0.35);
  const repeats = Math.max(2, Math.floor(circumference / (size * (CHANT_WIDTH + CHANT_GAP))));
  const sector = 360 / repeats;
  const degrees = (units: number) => ((units * size) / circumference) * 360;
  const words: { key: string; text: string; angle: number }[] = [];
  const dots: number[] = [];
  for (let k = 0; k < repeats; k += 1) {
    let cursor = k * sector - degrees(CHANT_WIDTH) / 2;
    WORDS.forEach((word, i) => {
      words.push({ key: `${k}-${i}`, text: word.text, angle: cursor + degrees(word.width) / 2 });
      cursor += degrees(word.width + WORD_GAP);
    });
    dots.push(k * sector + sector / 2);
  }
  return { words, dots };
}

export default function NaamRings({ rings = 5, color = "#ffd66b", className = "", animate = true, id = "naam" }: { rings?: number; color?: string; className?: string; animate?: boolean; id?: string }) {
  const used = RINGS.slice(0, rings);
  return (
    <svg viewBox="-62 -62 124 124" aria-hidden="true" role="presentation" className={`${className} notranslate`} style={{ overflow: "visible" }}>
      <defs>
        {used.map(
          (ring, i) =>
            ring.blur > 0 && (
              <filter key={i} id={`${id}-f${i}`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation={ring.blur} />
              </filter>
            ),
        )}
      </defs>
      {used.map((ring, i) => {
        const { words, dots } = layout(ring.r, ring.size);
        return (
          <g key={i} className={animate ? (i % 2 ? "gs-spin-slow-rev" : "gs-spin-slow") : undefined} filter={ring.blur > 0 ? `url(#${id}-f${i})` : undefined} style={{ animationDuration: `${70 + i * 18}s` }}>
            <g fill={color} fillOpacity={ring.o} fontFamily={FONT} fontWeight={800} fontSize={ring.size}>
              {words.map((w) => (
                <text key={w.key} transform={`rotate(${w.angle.toFixed(2)}) translate(0 ${-ring.r})`} textAnchor="middle" className="notranslate">
                  {w.text}
                </text>
              ))}
              {dots.map((angle) => (
                <circle key={angle} transform={`rotate(${angle.toFixed(2)}) translate(0 ${-(ring.r + ring.size * 0.35)})`} r={ring.size * 0.11} />
              ))}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
