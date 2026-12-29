import { studies } from "../../../../content/work";
import { ogImage, ogSize } from "../../../../lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => studies.map((w) => ({ slug: w.slug }));
export const alt = "Case study by Anesu Ndoro";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = studies.find((x) => x.slug === slug)!;
  return ogImage(w.title, w.summary);
}
