import { ogImage, ogSize } from "../lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Anesu Ndoro, full-stack engineer in Victoria Falls, Zimbabwe";
export default function Image() {
  return ogImage("Anesu Ndoro", "Full-stack engineer in Victoria Falls, Zimbabwe");
}
