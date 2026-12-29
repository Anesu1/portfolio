import { profile } from "../content/profile";

export default function WhatsApp({ message }: { message: string }) {
  if (!profile.whatsapp) return null;
  return (
    <li>
      <a href={`https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(message)}`}>Message me on WhatsApp</a>
    </li>
  );
}
