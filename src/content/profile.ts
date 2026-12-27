// One place for facts about Anesu. Pages, structured data and llms.txt all read from here.
export const profile = {
  name: "Anesu Ndoro",
  fullName: "Anesu Kenneth Ndoro",
  role: "Full-stack engineer",
  place: "Victoria Falls, Zimbabwe",
  timezone: "UTC+2",
  email: "ndoroanesuk@gmail.com",
  /** Digits only, with country code. Leave empty to keep WhatsApp off the site. */
  whatsapp: "",
  github: "https://github.com/Anesu1",
  linkedin: "https://linkedin.com/in/anesundoro",
  cv: "/Anesu_Ndoro_Resume.pdf",
  description:
    "Anesu Ndoro is a full-stack engineer in Victoria Falls, Zimbabwe, building web products with Next.js, TypeScript and Postgres. Open to remote and contract work.",
};

export const experience = [
  {
    when: "June 2026 to now",
    title: "Regional hub lead",
    org: "Uncommon.org",
    text: "I look after operations across five branches and keep working on the software.",
  },
  {
    when: "2023 to now",
    title: "Software developer, product team",
    org: "Uncommon.org",
    text: "Uncommon Talent, the marketplace where employers find our graduates, plus the organisation’s website and internal tools.",
  },
  {
    when: "2022 to now",
    title: "Independent full-stack developer",
    org: "Client work",
    text: "Shops, booking and enquiry sites, a newsroom and admin systems, from first call to deployment and search.",
  },
  {
    when: "2021 to 2022",
    title: "Senior instructor",
    org: "Uncommon.org",
    text: "Taught programming while studying for my degree.",
  },
  {
    when: "2020",
    title: "Coding instructor",
    org: "Uncommon.org",
    text: "Started out teaching Scratch and WoofJS.",
  },
];

export const skills = [
  { area: "Interface", items: "TypeScript, React, Next.js, Tailwind CSS, Framer Motion, Three.js, Canvas" },
  { area: "Server and data", items: "Node.js, NestJS, Python, Flask, PostgreSQL, Prisma, Drizzle, Convex, Sanity" },
  { area: "AI features", items: "Groq, Gemini, vision models, prompt design, WhatsApp Cloud API" },
  { area: "Running it", items: "Google Cloud, Cloudflare Workers, Vercel, Docker, GitHub Actions, DNS" },
  { area: "Being found", items: "Technical SEO, structured data, Search Console, page speed" },
];
