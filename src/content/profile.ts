// One place for facts about Anesu. Pages, structured data and llms.txt all read from here.
export const profile = {
  name: "Anesu Ndoro",
  fullName: "Anesu Kenneth Ndoro",
  role: "Full-stack software engineer",
  place: "Victoria Falls, Zimbabwe",
  timezone: "UTC+2",
  email: "ndoroanesuk@gmail.com",
  /** Digits only, with country code. Leave empty to keep WhatsApp off the site. */
  whatsapp: "",
  github: "https://github.com/Anesu1",
  linkedin: "https://linkedin.com/in/anesundoro",
  cv: "/Anesu_Ndoro_Resume.pdf",
  description:
    "Anesu Ndoro is a full-stack software engineer in Victoria Falls, Zimbabwe, building web apps with React, Next.js, TypeScript and PostgreSQL. Open to remote and contract work.",
};

export const experience = [
  {
    when: "June 2026 to now",
    title: "Regional hub lead",
    org: "Uncommon.org, Victoria Falls",
    text: "I look after operations across five branches, and keep working on Uncommon Talent and the website.",
  },
  {
    when: "2024 to June 2026",
    title: "Software developer",
    org: "Uncommon.org, Harare",
    text: "Started with my industrial attachment. Uncommon Talent, the marketplace where employers find our graduates, plus the organisation’s website and internal tools.",
  },
  {
    when: "2022 to now",
    title: "Independent full-stack developer",
    org: "Client work",
    text: "Shops, booking and enquiry sites, a newsroom, a school system and admin tools, from first call to deployment and search.",
  },
  {
    when: "June 2021 to 2024",
    title: "Senior instructor",
    org: "Uncommon.org, Bulawayo",
    text: "Taught programming to successive groups of students, alongside my degree from 2022.",
  },
  {
    when: "2020 to June 2021",
    title: "Coding instructor",
    org: "Uncommon.org",
    text: "Joined as a Youth Coding student and was teaching Scratch and WoofJS six months later.",
  },
];

export const skills = [
  { area: "Interface", items: "TypeScript, React, Next.js, Tailwind CSS, Framer Motion, Three.js, Canvas" },
  { area: "Server and data", items: "Node.js, NestJS, Python, Django, Flask, PostgreSQL, MongoDB, Supabase, Prisma, Drizzle, Convex, Sanity" },
  { area: "AI features", items: "Groq, Gemini, vision models, prompt design, WhatsApp Cloud API, n8n" },
  { area: "Running it", items: "Google Cloud, Cloudflare Workers, Vercel, Docker, CI/CD with GitHub Actions, DNS" },
  { area: "Design", items: "Figma, Webflow, Blender" },
  { area: "Being found", items: "Technical SEO, structured data, Search Console, page speed" },
];
