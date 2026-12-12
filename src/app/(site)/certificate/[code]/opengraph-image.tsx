import { ImageResponse } from "next/og";
import { sharedMemberName } from "./member";

export const alt = "Certificate of Appreciation from Shyam Jagat Foundation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview picture of a posted certificate link. The built-in font draws English letters only, so a Hindi name is left out. */
export default async function Image({ params }: { params: { code: string } }) {
  const name = await sharedMemberName(params.code);
  const shown = name && /^[\x20-\x7eÀ-ɏ]+$/.test(name) ? name : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 36, background: "linear-gradient(135deg,#8a2222,#2e0609)" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fffaf0", border: "8px solid #b8860b", borderRadius: 16, color: "#3d0a0a" }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: 3, color: "#c2570c" }}>SHYAM JAGAT FOUNDATION</div>
          <div style={{ fontSize: 50, marginTop: 24, color: "#6b1414" }}>Certificate of Appreciation</div>
          <div style={{ fontSize: shown && shown.length > 24 ? 46 : 60, marginTop: 40 }}>{shown ?? "Presented to our devotee"}</div>
          <div style={{ width: 420, height: 5, marginTop: 20, background: "#b8860b" }} />
          <div style={{ fontSize: 28, marginTop: 32, color: "#6b4a3a" }}>Sahyog · Seva · Samarpan</div>
        </div>
      </div>
    ),
    size,
  );
}
