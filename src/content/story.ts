// The home page story. Dates and counts come from GitHub repositories and the CV.
export type Chapter = {
  when: string;
  title: string;
  text: string[];
  learned: string;
  slugs?: string[];
};

export const chapters: Chapter[] = [
  {
    when: "2020",
    title: "Scratch, and a room full of beginners",
    text: [
      "I found code through Uncommon.org’s youth coding programme at my school. When I finished it, I stayed to teach: Scratch first, then WoofJS.",
      "My first repository went up that September. Four small sites by the end of the month, one of them for a charity.",
    ],
    learned: "How to explain a thing until it’s simple. I still write software that way.",
  },
  {
    when: "2021",
    title: "Teaching by day, building the same site three times",
    text: [
      "I became a senior instructor and started my computer science degree. In two years I opened 63 repositories, and many were practice.",
      "One food site I built in HTML, then again in HTML, then in React, all in the same winter. In March 2022 I started on a site for a media company, Tigzozo. I still look after theirs.",
    ],
    learned: "Repetition teaches what tutorials skip. The third version was the first one I understood.",
    slugs: ["tigzozo-media"],
  },
  {
    when: "2023",
    title: "From the classroom to the product team",
    text: [
      "Uncommon moved me to its product team. The following year I joined work on Uncommon Talent, where employers meet the people our bootcamps train. I’d stood in those classrooms, so I knew who the profiles belonged to.",
      "It was my first long stretch inside a codebase that other people had started.",
    ],
    learned: "Read before you write. Then agree on what “working” means, and let a test prove it.",
    slugs: ["uncommon-talent"],
  },
  {
    when: "2026",
    title: "The last months of a degree",
    text: [
      "I gave my final-year project a problem I could see in every WhatsApp group: links that lie. Alongside it I built a giveaway bot that checks photos, a revision app for one Grade 7 student, and an architecture site the client turned down. I kept that one anyway.",
      "I graduated in June. The same month I took on five Uncommon branches as regional hub lead.",
    ],
    learned: "Liking my own work isn’t the brief. And a slow first reply feels like nobody’s there.",
    slugs: ["scam-detector", "raha", "studio5-architects"],
  },
  {
    when: "Now",
    title: "The sites started asking for systems",
    text: [
      "In October I put a perfume shop online. By December it had its own staff system, because every sale was still being typed into a spreadsheet. A school needed its registers and fees in one place. A law firm needs to know who it can’t act for.",
      "So this is the work I want more of: finding the part of a business that runs on memory, and building something it can rely on.",
    ],
    learned: "The website is often the smallest part of the problem.",
  },
];

/** Why each project exists and what it taught me. */
export const lessons: Record<string, { why: string; learned: string }> = {
  "luxe-esscents": {
    why: "The shop needed a website first. Once that was live, the harder problem was behind it: every sale was still typed into a spreadsheet.",
    learned: "Old records are never clean. The importer took more thought than any screen.",
  },
  "school-system": {
    why: "An infant school wanted its registers, marks, fees and messages to parents in one place.",
    learned: "Help is part of the product. I wrote the guide, then rewrote it as numbered steps for people new to systems like this.",
  },
  acta: {
    why: "I wanted a product of my own, in a field where a careless mistake matters.",
    learned: "A rule that lives on a screen isn’t a rule. I moved permissions to a layer every page has to pass through.",
  },
  invitations: {
    why: "I made one for a couple’s wedding in October, and I’m turning the idea into designs other people can order.",
    learned: "Phones stay silent until someone touches them. So the tap that breaks the seal is also what lets the sound begin.",
  },
  "narrative-network": {
    why: "A newsroom has to publish every day without a developer in the room.",
    learned: "Publishing is half of it. Whether a story is found depends on addresses, sitemaps and speed that no reader sees.",
  },
  "victoria-falls-travel": {
    why: "I live in Victoria Falls. These sites answer the questions its visitors keep asking.",
    learned: "Being seen isn’t being chosen. The sites show up in search thousands of times and get far fewer clicks, so that gap is what I’m working on.",
  },
  "uncommon-talent": {
    why: "Our graduates leave with skills and no network. I used to teach at Uncommon, so this one is close to home.",
    learned: "How to work in code I didn’t start: read first, agree what works, then change it.",
  },
  raha: {
    why: "A client wanted people to enter a giveaway without leaving WhatsApp.",
    learned: "The first reply is part of the design. In a chat, a slow server looks like nobody’s there.",
  },
  "pozozo-sports": {
    why: "The business sells in bulk and by quote, so it needed a shop shaped like that.",
    learned: "A 3D ball earns its place only if it stays out of the way of ordering.",
  },
  "studio5-architects": {
    why: "I wanted to see how far scrolling could carry you through a building.",
    learned: "Liking my own work isn’t the brief. The practice chose another direction, and I kept the technique.",
  },
  "scam-detector": {
    why: "My final-year project needed a real problem, and false links were in every WhatsApp group I knew.",
    learned: "How to put plain rules beside a trained model, and why the rules have to explain themselves.",
  },
  "zimsec-vault": {
    why: "One Grade 7 student, one exam year and a lot of screen time.",
    learned: "What software can’t do. A web page can’t lock a phone, so the app keeps the score and a person keeps the promise.",
  },
  "website-cloner": {
    why: "Moving Webflow and Framer pages into code by hand takes too long.",
    learned: "How to follow a long job from the browser: send it, keep checking, and always say what’s happening.",
  },
  "uncommon-global": {
    why: "To introduce Uncommon.org to people abroad who’d never heard of it.",
    learned: "How to treat generated video as raw material: plan the frames, extract them, then make them small.",
  },
};
