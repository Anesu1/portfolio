import { ogImage, ogSize } from "../../lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Anesu Ndoro, full-stack software engineer in Victoria Falls, Zimbabwe";
export default function Image() {
  return ogImage("Anesu Ndoro", "Full-stack software engineer in Victoria Falls, Zimbabwe");
}
