import { ogImage, ogSize } from "../../../lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Work by Anesu Ndoro";
export default function Image() {
  return ogImage("Work", "Shops, travel sites, a newsroom, law-firm software and experiments.");
}
