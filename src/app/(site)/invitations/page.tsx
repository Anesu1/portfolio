import type { Metadata } from "next";
import Image from "next/image";
import ContactForm from "../../../components/contact-form";
import WhatsApp from "../../../components/whatsapp";
import { profile } from "../../../content/profile";
import { lessons } from "../../../content/story";
import { work } from "../../../content/work";
import { openGraph } from "../../../lib/meta";
import { crumbs, JsonLd, personId } from "../../../lib/schema";
import { SITE_ORIGIN } from "../../../lib/site";

export const metadata: Metadata = {
  title: "Digital wedding invitations in Zimbabwe",
  description: "Digital wedding and lobola invitations made in Zimbabwe. Guests tap a sealed envelope, see the day’s details and map, and RSVP on WhatsApp. Try the demo.",
  alternates: { canonical: "/invitations" },
  openGraph: openGraph("/invitations"),
};

const demo = work.find((w) => w.slug === "invitations")!;

export default function InvitationsPage() {
  return (
    <div className="page">
      <JsonLd
        graph={[
          crumbs(["Home", "/"], ["Invitations", "/invitations"]),
          { "@type": "Service", name: "Digital wedding invitations", serviceType: "Digital invitation design", url: `${SITE_ORIGIN}/invitations`, areaServed: { "@type": "Country", name: "Zimbabwe" }, provider: { "@id": personId } },
        ]}
      />
      <header className="wrap page-head">
        <h1>Digital wedding invitations</h1>
        <p>A link you send on WhatsApp. Your guest taps the wax seal, the envelope opens, and the card slides out with your names on it.</p>
        <p className="actions">
          <a className="button" href={demo.url}>{demo.linkLabel}</a>
          <a className="quiet" href="#contact">Ask about yours</a>
        </p>
      </header>
      <figure className="study-image">
        <Image src={demo.image!} alt={demo.imageAlt!} width={1440} height={900} sizes="(max-width: 1200px) 100vw, 1200px" priority />
        <figcaption>The demo, with made-up names.</figcaption>
      </figure>
      <div className="wrap study-body">
        <aside>
          <dl>
            <dt>For</dt>
            <dd>Weddings and lobola ceremonies.</dd>
            <dt>Guests need</dt>
            <dd>A phone and the link. There’s no app to install.</dd>
            <dt>Sound</dt>
            <dd>The seal cracks and the paper moves. Guests can switch it off.</dd>
          </dl>
        </aside>
        <div className="prose">
          <h2>How this started</h2>
          <p>{lessons.invitations.why}</p>
          <h2>What your guests find inside</h2>
          <ul>
            <li>Your names, the date and a countdown to the day.</li>
            <li>The venue with a map, the programme and the dress code.</li>
            <li>Your story and your photographs.</li>
            <li>An RSVP that opens WhatsApp with the reply already written.</li>
          </ul>
          <h2>What I need from you</h2>
          <p>Names, date, venue, programme, who receives the RSVPs, and a few photographs if you have them. Anything not settled yet can say so, and I’ll update it later.</p>
          <h2>Can the design be different?</h2>
          <p>Yes. The ivory envelope is the first design. Tell me the colours and the feeling of the day and I’ll tell you honestly what can be ready in time.</p>
        </div>
      </div>
      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap section contact-grid">
          <div>
            <h2 id="contact-title">Tell me about the day</h2>
            <p>Send the date and the town. I’ll reply with what’s possible and the price.</p>
            <ul className="contact-links">
              <WhatsApp message="Hello Anesu, I’d like a digital invitation. The date and town are: " />
              <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </div>
  );
}
