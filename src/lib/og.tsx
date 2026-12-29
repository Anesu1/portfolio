import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { Day } from "./data";
import snapshot from "../data/contributions.json";

export const ogSize = { width: 1200, height: 630 };

/** Share image: the title on the rock, the year's water beneath it. */
const LOGO = `data:image/svg+xml,${encodeURIComponent("<svg width=\"256\" height=\"256\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\"><path id=\"band\" fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M23.25 125.5V93A72.5 72.5 0 0 1 95.75 20.5H106.55L174.39 210.03A47.5 47.5 0 0 0 215.25 163V28H240.25V163A72.5 72.5 0 0 1 167.75 235.5H156.95L89.11 45.97A47.5 47.5 0 0 0 48.25 93V125.5ZM23.25 166.5H48.25V228H23.25Z\"/><path id=\"bar\" fill=\"#D83000\" fill-rule=\"evenodd\" d=\"M15.75 133.5H111.95L120.89 158.5H15.75Z\"/></svg>")}`;
const font = (file: string) => readFile(path.join(process.cwd(), "src/lib/fonts", file));

export async function ogImage(title: string, line: string) {
  const days = snapshot.days as Day[];
  const weeks: number[] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7).reduce((n, d) => n + d[1], 0));
  const max = Math.max(...weeks);
  const [display, body] = await Promise.all([font("SofiaSansExtraCondensed-ExtraBold.ttf"), font("SofiaSans-Regular.ttf")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0D1216", color: "#FFFFFF", fontFamily: "Body" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "48px 64px 0", height: 330, position: "relative" }}>
          <img alt="" src={LOGO} width={104} height={104} style={{ position: "absolute", top: 44, right: 60 }} />
          <div style={{ fontFamily: "Display", fontSize: title.length > 24 ? 124 : 176, lineHeight: 0.85, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 34, marginTop: 24, color: "#B6C7CE", maxWidth: 980 }}>{line}</div>
        </div>
        <div style={{ display: "flex", height: 300, background: "linear-gradient(#0B3040, #1F667A)", alignItems: "flex-start", padding: "0 10px" }}>
          {weeks.map((n, i) => (
            <div key={i} style={{ flex: 1, margin: "0 3px", height: n ? 40 + 260 * Math.sqrt(n / max) : 0, background: "linear-gradient(rgba(255,255,255,.92), rgba(255,255,255,.12))" }} />
          ))}
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Display", data: display, weight: 800 as const },
        { name: "Body", data: body, weight: 400 as const },
      ],
    },
  );
}
