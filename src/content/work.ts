export type Kind = "Product" | "Shop" | "Travel" | "Publishing" | "Website" | "Experiment";

export type Study = {
  /** What it is, in the words someone would search for. */
  headline: string;
  part: string;
  problem: string;
  built: string[];
  decision: { title: string; text: string };
  state: string;
};

export type Work = {
  slug: string;
  title: string;
  kind: Kind;
  year: string;
  summary: string;
  stack: string[];
  url?: string;
  linkLabel?: string;
  image?: string;
  imageAlt?: string;
  imageNote?: string;
  /** Present when the project has its own page at /work/[slug]. */
  study?: Study;
};

// Rules for this file: only claims that a repository, a live site or the CV backs up.
// Say who else was involved, and say when something started from a template.
export const work: Work[] = [
  {
    slug: "luxe-esscents",
    title: "Luxe Esscents",
    kind: "Shop",
    year: "2026",
    summary: "A Harare perfume shop, and the dashboard that replaces its sales spreadsheets.",
    stack: ["Next.js", "TypeScript", "Cloudflare Workers", "D1", "Drizzle"],
    url: "https://luxeesscents.co.zw",
    image: "/work/luxe-esscents.webp",
    imageAlt: "Luxe Esscents home page: a portrait with a red perfume bottle over the word Esscents",
    study: {
      headline: "Perfume shop and sales dashboard in Next.js",
      part: "I build and run both halves: the public shop and the staff admin. The shop’s look began as a Webflow template that I rebuilt in Next.js.",
      problem:
        "Customers order on WhatsApp, and every sale was typed into a monthly spreadsheet. That works until you want to know who your regulars are, what is still owed, or which scents sell.",
      built: [
        "A static shop with a searchable catalogue of 589 perfumes and an order that arrives in WhatsApp already written out.",
        "A staff admin with two-step sign-in, recovery codes and four roles, each checked on the server.",
        "Sales, part-payments, refunds, customer history and an audit log of every change.",
        "An importer that previews two years of old workbooks, flags doubtful rows and can undo a whole sheet.",
      ],
      decision: {
        title: "Never delete a duplicate row",
        text: "The old sheets are full of identical lines, and most are real: one customer buying two of the same bottle. So the importer never drops a repeat. It fingerprints the source row instead (file, sheet, row, contents) and refuses to import that same row twice. Running an import again is safe, and no sale disappears.",
      },
      state: "The shop is live and the first version of the admin is deployed. Stock, reports, loyalty credit and a customer portal come next.",
    },
  },
  {
    slug: "acta",
    title: "Acta",
    kind: "Product",
    year: "2026",
    summary: "Case management for law firms: conflict checks, matters, court dates, documents and an audit trail.",
    stack: ["Next.js 16", "TypeScript", "PostgreSQL", "Kysely", "Better Auth", "Cloudflare R2", "Vitest"],
    image: "/work/acta.webp",
    imageAlt: "Case management overview listing court dates, filing deadlines and matters by stage",
    imageNote: "The early clickable prototype. Every name and case in it is fictional.",
    study: {
      headline: "Law firm case management in Next.js",
      part: "My own product. I do the design, the engineering and the deployment.",
      problem:
        "Before a law firm takes a client, it has to check that it isn’t already acting for the other side. Doing that from memory and a shared folder is how firms get into trouble, and the check itself can leak confidential names.",
      built: [
        "Inquiries with a live conflict check, partner sign-off, and acceptance that opens the client and the matter together.",
        "Matters, tasks, court dates that a lawyer must confirm, documents, notes and activity.",
        "Ethical walls and a permissions matrix that is enforced in the service layer, so no page can skip it.",
        "Tests that run against real Postgres behaviour without installing a database.",
      ],
      decision: {
        title: "An approval only covers the facts it was given",
        text: "In the prototype a partner could approve a conflict, someone could then add another party, and the approval would still stand. Now each approval is tied to a fingerprint of the parties and matches the partner saw. Change either and the approval is void. Accepting a client also runs the check again inside the same database transaction.",
      },
      state: "Built and deployed privately, being prepared for its first firm. Ask me for a walkthrough.",
    },
  },
  {
    slug: "school-system",
    title: "School management system",
    kind: "Product",
    year: "2026",
    summary: "One place for an infant school’s registers, marks, report cards and fees, with a portal for parents.",
    stack: ["Next.js", "TypeScript", "Cloudflare Workers", "D1", "Zustand", "Vitest", "Playwright"],
    image: "/work/school-system.webp",
    imageAlt: "Headteacher dashboard showing enrolment, attendance, fees collected and report cards waiting for approval",
    imageNote: "The demo with generated data. No real child, parent or payment is shown.",
    study: {
      headline: "School management system in Next.js and TypeScript",
      part: "I designed, built and deployed all of it for an infant school in Zimbabwe. The school supplied its fees, classes, calendar and uniform list. I’m not naming it here because its pupils are young children.",
      problem:
        "One term’s fees can include tuition by level, stationery, groceries, transport by distance, uniforms and boarding. Add attendance, marks and report cards, and the head, bursar, teachers and parents all need the same facts, but none of them should see everything.",
      built: [
        "Seven roles, from headteacher to parent. The server checks each action, so a teacher reaches only their own class and a parent only their own children.",
        "Attendance, marks and report cards that go from teacher to head for approval. Parents see a card only once it’s published.",
        "Fees billed by term or month, transport by distance, uniform orders, expenses and kitchen stock.",
        "Admissions, and an importer for older records that keeps doubtful balances out of the totals.",
        "Step-by-step help inside the app, written for people using a system like this for the first time.",
        "Automated tests that walk through the school day in each role. A change that fails them isn’t deployed.",
      ],
      decision: {
        title: "A reported payment isn’t a payment",
        text: "Parents often pay by mobile money and then tell the school. If the system took their word for it, the fees total would drift away from the bank. So a payment a parent reports is visible at once but counts for nothing until the bursar matches it to the statement. Only then does the balance change and a receipt go out.",
      },
      state: "Deployed on Cloudflare for the school, with its last release on 30 November 2026. Mobile money is still matched by hand because no payment provider is connected yet.",
    },
  },
  {
    slug: "invitations",
    title: "Digital invitations",
    kind: "Product",
    year: "2026",
    summary: "Wedding and lobola invitations that open like a real envelope, on any phone.",
    stack: ["Next.js", "TypeScript", "Framer Motion", "Web Audio"],
    url: "https://wedding-template-1.ndoroanesuk.workers.dev",
    linkLabel: "Open the demo invitation",
    image: "/work/wedding.webp",
    imageAlt: "A sealed ivory envelope with a wax seal on a gold tray, surrounded by white flowers",
  },
  {
    slug: "narrative-network",
    title: "The Narrative Network",
    kind: "Publishing",
    year: "2026",
    summary: "A Zimbabwean newsroom’s site and the editing studio its journalists use.",
    stack: ["Next.js", "Sanity", "Cloudflare Workers", "PostgreSQL"],
    url: "https://thenarrativenetwork.org",
    image: "/work/narrative-network.webp",
    imageAlt: "The Narrative Network front page with a lead story and a list of top stories",
    study: {
      headline: "News website and editing studio in Next.js",
      part: "I develop the site and the studio. The stories, photographs and editorial decisions belong to the newsroom.",
      problem:
        "A small newsroom publishes daily and has no developer on the desk. Publishing has to be hard to get wrong, and new stories have to reach the site and Google quickly.",
      built: [
        "A front page, sections, topic pages and author pages, all fed from the studio.",
        "A one-page story form with checks for headline length and thin stories before anything goes out.",
        "A help tool inside the studio that answers editors’ questions where they work.",
        "Article structured data, locked addresses for published stories, and a site refresh on every publish.",
      ],
      decision: {
        title: "Lock the address once a story is out",
        text: "Editors rewrite headlines, and the web address used to follow the headline. Links that had already been shared would break. Now the address is fixed at first publish, and a corrected one gets a redirect.",
      },
      state: "Live, and worked on most weeks.",
    },
  },
  {
    slug: "victoria-falls-travel",
    title: "Victoria Falls travel sites",
    kind: "Travel",
    year: "2026",
    summary: "Separate sites for stays, activities, car hire, transfers and helicopter charters in the town where I live.",
    stack: ["Next.js", "TypeScript", "Cloudflare Workers", "Resend", "Search Console"],
    url: "https://victoriafallsaccommodation.co.zw",
    linkLabel: "Visit the accommodation site",
    image: "/work/vf-accommodation.webp",
    imageAlt: "Victoria Falls Accommodation home page over a dark photograph of the Falls",
    study: {
      headline: "Travel websites and local SEO in Next.js",
      part: "I develop the sites and look after their hosting, enquiry forms and search. Several started from Framer or Webflow templates.",
      problem:
        "Someone planning a trip to the Falls asks narrow questions: what a transfer costs, whether a car can cross into Botswana, where to stay near the park gate. Each site answers one set of questions and sends an enquiry to a person.",
      built: [
        "Five sites on local domains: accommodation, activities, car rentals, transfers and helicopters.",
        "Enquiry forms that arrive by email, with WhatsApp as the other way in.",
        "Shared structured data, so search engines can tell the businesses and services apart.",
        "Regular Search Console reviews. The daily figures are on this site’s home page.",
      ],
      decision: {
        title: "Check it, link it or leave it out",
        text: "Travel sites copy one another’s numbers. I check distances, park fees and lodge details against official sources, link those sources on the page, and take out what I can’t confirm.",
      },
      state: "All five are live. Four of them went up in late November 2026.",
    },
  },
  {
    slug: "uncommon-talent",
    title: "Uncommon Talent",
    kind: "Product",
    year: "2024 to now",
    summary: "The marketplace where employers find graduates of Uncommon.org’s bootcamps.",
    stack: ["Next.js 15", "React 19", "PostgreSQL", "Drizzle", "Auth.js", "Groq", "Gemini"],
    url: "https://talent.uncommon.org",
    image: "/work/uncommon-talent.webp",
    imageAlt: "Uncommon Talent home page with the headline Hire Zimbabwe’s uncommon tech talent",
    study: {
      headline: "Talent marketplace in Next.js and PostgreSQL",
      part: "Team project. I’ve made about 300 of the main branch’s 809 commits, alongside other Uncommon developers.",
      problem:
        "Graduates finish a bootcamp with skills and no network. Employers want to see real people and real projects, and staff need to check every profile before it goes public.",
      built: [
        "A public talent directory, graduate profiles and hiring requests.",
        "Staff review, moderation, support tickets and broadcast emails.",
        "Résumé parsing and profile suggestions with Groq, and photo checks with Gemini’s vision model.",
        "CV downloads, a jobs board and end-to-end tests for the main journeys.",
      ],
      decision: {
        title: "Only call it working if a test says so",
        text: "The project had years of half-finished features. We went through all of them, removed what nothing used, and now keep a status table in the repository. A feature is marked as working only when people can reach it and the end-to-end suite covers it.",
      },
      state: "Live at talent.uncommon.org.",
    },
  },
  {
    slug: "raha",
    title: "RAHA giveaway bot",
    kind: "Experiment",
    year: "2026",
    summary: "A prototype WhatsApp competition bot that checks each entry photo with a vision model.",
    stack: ["Python", "Flask", "Convex", "WhatsApp Cloud API", "Groq vision"],
    study: {
      headline: "WhatsApp bot prototype with AI photo checks in Python",
      part: "My own project. I built the bot, the backend and the admin dashboard. There is no public demo.",
      problem:
        "A giveaway run entirely in WhatsApp has to collect each person’s details, a product code and a photo. Some photos would be fake, and a slow first reply loses people in a chat.",
      built: [
        "The full conversation: collecting details, checking the product code and receiving the photo.",
        "Photo screening with Llama 4 Scout on Groq, to flag generated or invalid images.",
        "A dashboard for entries, product codes, fortnightly draws and CSV export.",
      ],
      decision: {
        title: "From 43 seconds to under 2",
        text: "These times are from my own tests, not from real entrants. After a quiet spell, the first reply took about 43 seconds while the server woke up and opened its connections. I cached sessions in Convex and shared one connection pool between requests. The same first reply then took under two seconds.",
      },
      state: "A prototype. I tested it locally and it was never deployed.",
    },
  },
  {
    slug: "pozozo-sports",
    title: "Pozozo Sports",
    kind: "Shop",
    year: "2026",
    summary: "A Molten and Mikasa ball shop with a ball you can spin, and orders by WhatsApp.",
    stack: ["Next.js", "TypeScript", "Sanity", "Three.js", "Framer Motion"],
    url: "https://pozozo-sports.vercel.app",
    image: "/work/pozozo.webp",
    imageAlt: "Pozozo Sports home page with a Molten basketball on a dark green panel",
    study: {
      headline: "Sports ball shop with 3D in Next.js",
      part: "I designed and built the shop.",
      problem:
        "Schools and clubs buy balls in bulk, by quote. An ordinary checkout would have been the wrong shape for how the business sells.",
      built: [
        "A catalogue across basketball, football, netball and volleyball, edited in Sanity.",
        "A three-dimensional ball that turns as you drag it.",
        "An enquiry list that becomes one WhatsApp message, plus a separate route for schools.",
      ],
      decision: {
        title: "No checkout, on purpose",
        text: "Sales here end in a quote and an invoice. Instead of a payment page nobody would use, every route leads to a message with the products, quantities and delivery place already filled in.",
      },
      state: "Online as a Vercel deployment.",
    },
  },
  {
    slug: "studio5-architects",
    title: "Studio 5 Architects",
    kind: "Experiment",
    year: "2026",
    summary: "An architecture practice’s site with buildings showing through its own name.",
    stack: ["Next.js", "Sanity", "GSAP", "Lenis", "Canvas"],
    url: "https://studio5architects.anesundoro.me",
    image: "/work/studio5.webp",
    imageAlt: "The words Studio 5 in huge letters, each filled with photographs of buildings",
    study: {
      headline: "Architecture website in Next.js and GSAP",
      part: "My design and build. The practice chose another direction, so this version lives on my own domain.",
      problem: "Architects’ sites tend to be a grid of photographs. I wanted the buildings to be the first thing you read.",
      built: [
        "A wordmark that works as a window onto the projects.",
        "A scroll sequence drawn to canvas frame by frame, so that scrolling moves you through a space.",
        "Projects and services edited in Sanity.",
      ],
      decision: {
        title: "Frames on a canvas, not a video",
        text: "Scrubbing a video with the scroll wheel stutters, because browsers aren’t built to seek that often. Drawing prepared frames to a canvas keeps the movement tied to your hand, in both directions.",
      },
      state: "Kept online as a design study. It’s still one of my favourites from the year.",
    },
  },
  {
    slug: "scam-detector",
    title: "Scam detector",
    kind: "Experiment",
    year: "2026",
    summary: "Paste a link and see whether it looks like phishing, and why.",
    stack: ["Next.js", "TypeScript", "Python", "XGBoost"],
    url: "https://scam-detector-nu.vercel.app",
    image: "/work/scam-detector.webp",
    imageAlt: "Scam detector page with a single field for pasting a link",
    study: {
      headline: "Phishing link checker in Next.js and Python",
      part: "My final-year project for my computer science degree at NUST.",
      problem: "Fake payment pages and look-alike domains travel through WhatsApp groups, and most people have no way to check a link before they tap it.",
      built: [
        "Checks on the address itself: raw IP addresses, shorteners, odd endings and brand names spelled slightly wrong.",
        "Checks on the page: phishing phrases, password forms and forced redirects.",
        "An optional model trained on a phishing dataset that adds a second score.",
      ],
      decision: {
        title: "Show the reasons, not only a score",
        text: "A percentage teaches you nothing. Each result lists what looked wrong, so the next suspicious link is easier to spot without the tool.",
      },
      state: "Online.",
    },
  },
  {
    slug: "zimsec-vault",
    title: "ZIMSEC Vault",
    kind: "Experiment",
    year: "2026",
    summary: "Grade 7 revision where passing a quiz earns screen time.",
    stack: ["Next.js", "Convex", "Groq", "GSAP"],
    url: "https://zimsec-vault.vercel.app",
    image: "/work/zimsec-vault.webp",
    imageAlt: "ZIMSEC Study Chamber sign-in card on a black background",
    study: {
      headline: "Grade 7 revision app in Next.js",
      part: "A personal project, made for one Grade 7 student I know.",
      problem: "Screen time and exam revision compete for the same afternoon. The idea is a rule agreed in advance, so that nobody has to argue it each day.",
      built: [
        "A reading timer, followed by a quiz on two of six subjects picked at random.",
        "Questions generated for each session, so answers can’t be memorised from last time.",
        "A record of what has been read and passed.",
      ],
      decision: {
        title: "Two subjects, at random",
        text: "If you can choose the subject, you revise your favourite. Drawing two of six means everything has to be kept warm. The app doesn’t block other apps on the phone. It settles whether the time has been earned.",
      },
      state: "Online.",
    },
  },
  {
    slug: "website-cloner",
    title: "Website cloner",
    kind: "Experiment",
    year: "2026",
    summary: "A small interface for ditto.site that turns a web page into a Next.js project.",
    stack: ["Next.js", "TypeScript", "ditto.site API"],
    url: "https://github.com/Anesu1/website-cloner",
    linkLabel: "Read the code",
    image: "/work/website-cloner.webp",
    imageAlt: "Website Cloner form with an address field and output options",
    study: {
      headline: "Web page to Next.js converter",
      part: "I built the interface and the job handling. The engine that reads pages and writes code is ditto.site’s open-source project, not mine.",
      problem: "Moving a Webflow or Framer page into code by hand is slow, repetitive work.",
      built: [
        "A form to submit an address and pick the output: Next.js or Vite, Tailwind or plain CSS.",
        "A job queue view that follows the capture until it finishes.",
        "A server route that packs the result into a ZIP and keeps the API key out of the browser.",
      ],
      decision: {
        title: "Good for learning, wrong for a portfolio",
        text: "An earlier version of this site came out of the tool. It was quick, and it looked like someone else’s site. The page you’re reading was written from nothing instead.",
      },
      state: "Online, with the code on GitHub.",
    },
  },
  {
    slug: "uncommon-global",
    title: "Uncommon Global",
    kind: "Website",
    year: "2026",
    summary: "A scroll-told introduction to Uncommon.org for an international audience.",
    stack: ["Next.js", "Google Whisk", "Google Flow", "WebP"],
    url: "https://uncommon-global-theta.vercel.app",
    image: "/work/uncommon-global.webp",
    imageAlt: "Dark page with the words we are uncommon beside a dotted globe",
    study: {
      headline: "Scroll storytelling site in Next.js",
      part: "I designed and built the site and produced the moving images.",
      problem: "Uncommon wanted something more ambitious than a brochure, without making people wait for it to load.",
      built: [
        "A story that moves forward as you scroll.",
        "An image process: choose the last frame, generate the first in Google Whisk, then generate the movement between them in Google Flow.",
        "Extracted frames compressed to WebP.",
      ],
      decision: {
        title: "Start from the last frame",
        text: "The layout decides where each sequence has to end. So I fixed the final frame first and generated backwards from it, which let the movement land where the next section begins.",
      },
      state: "Online as a Vercel deployment.",
    },
  },
  { slug: "africa-dream-adventures", title: "Africa Dream Adventures", kind: "Travel", year: "2026", summary: "Car hire, tours and safaris from Victoria Falls. Site, deployment and search.", stack: ["Next.js", "Sanity"], url: "https://africadreamadventures.co.zw", image: "/work/africa-dream.webp" },
  { slug: "untold-africa", title: "Untold Africa", kind: "Travel", year: "2026", summary: "A Victoria Falls travel company. Webflow template rebuilt in Next.js.", stack: ["Next.js"], url: "https://untoldafrica.co.zw", image: "/work/untold-africa.webp" },
  { slug: "fallsview", title: "Fallsview Guest House", kind: "Travel", year: "2026", summary: "Rooms, rates and availability enquiries for a family-run guest house.", stack: ["Next.js"], url: "https://www.fallsviewguesthouse.co.zw", image: "/work/fallsview.webp" },
  { slug: "africa-camping", title: "Africa Camping Rentals", kind: "Travel", year: "2026", summary: "Camping equipment and 4x4 rental quotes. Started from a Framer template.", stack: ["Cloudflare Workers"], url: "https://africacampingrentals.com", image: "/work/africa-camping.webp" },
  { slug: "tigzozo-media", title: "Tigzozo Media", kind: "Website", year: "2024 to now", summary: "A Harare media production company. Site, maintenance and search.", stack: ["Next.js"], url: "https://tigzozomedia.com", image: "/work/tigzozo.webp" },
  { slug: "pacific-cigarette", title: "Pacific Cigarette Company", kind: "Website", year: "2025 to 2026", summary: "Corporate site, plus a QR code promotion with unique codes and reward points.", stack: ["Next.js"], url: "https://www.pacificcigarette.com", image: "/work/pacific.webp" },
  { slug: "cozy-bites", title: "Cozy Bites", kind: "Shop", year: "2026", summary: "A Bulawayo bakery with ordering by WhatsApp. Framer template rebuilt in Next.js.", stack: ["Next.js", "Cloudflare Workers"], url: "https://cozy-bites.ndoroanesuk.workers.dev", image: "/work/cozy-bites.webp" },
  { slug: "liberation-museum", title: "Museum of African Liberation", kind: "Experiment", year: "2026", summary: "A new look at a museum site first put online years earlier.", stack: ["Next.js"], url: "https://african-museum.vercel.app", image: "/work/museum.webp" },
  { slug: "claudia-rosel", title: "Claudia Rosel", kind: "Experiment", year: "2026", summary: "A design exercise: rebuilding a photojournalist’s portfolio layout.", stack: ["Next.js", "Lenis"], url: "https://claudiarosel.vercel.app", image: "/work/claudia-rosel.webp" },
];

export const nowSlugs = ["luxe-esscents", "school-system", "acta", "invitations", "narrative-network", "victoria-falls-travel"];

export const hrefFor = (w: Work) => (w.slug === "invitations" ? "/invitations" : w.study ? `/work/${w.slug}` : w.url!);
export const studies = work.filter((w) => w.study);
