import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/** Share image: the title in ink on the page colour, with the logo above it. */
const LOGO = `data:image/svg+xml,${encodeURIComponent("<svg width=\"256\" height=\"256\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\"><path id=\"band\" fill=\"#111111\" fill-rule=\"evenodd\" d=\"M23.25 125.5V93A72.5 72.5 0 0 1 95.75 20.5H106.55L174.39 210.03A47.5 47.5 0 0 0 215.25 163V28H240.25V163A72.5 72.5 0 0 1 167.75 235.5H156.95L89.11 45.97A47.5 47.5 0 0 0 48.25 93V125.5ZM23.25 166.5H48.25V228H23.25Z\"/><path id=\"bar\" fill=\"#D83000\" fill-rule=\"evenodd\" d=\"M15.75 133.5H111.95L120.89 158.5H15.75Z\"/></svg>")}`;
const font = (file: string) => readFile(path.join(process.cwd(), "src/lib/fonts", file));

export async function ogImage(title: string, line: string) {
  const [display, body] = await Promise.all([font("SofiaSansExtraCondensed-ExtraBold.ttf"), font("SofiaSans-Regular.ttf")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", background: "#E6EDF0", color: "#0D1216", fontFamily: "Body" }}>
        <img alt="" src={LOGO} width={112} height={112} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Display", fontSize: title.length > 24 ? 140 : 216, lineHeight: 0.85, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 36, marginTop: 32, color: "#465A63", maxWidth: 1000 }}>{line}</div>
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
