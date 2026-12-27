import { profile } from "../../content/profile";
import { studies } from "../../content/work";
import { SITE_ORIGIN } from "../../lib/site";

export const dynamic = "force-static";

export function GET() {
  const body = `# ${profile.name}

> ${profile.description}

- [Hire](${SITE_ORIGIN}/hire): experience, skills, availability
- [Work](${SITE_ORIGIN}/work): all projects
- [Digital invitations](${SITE_ORIGIN}/invitations): wedding and lobola invitations
- [GitHub](${profile.github})
- [LinkedIn](${profile.linkedin})

## Case studies

${studies.map((w) => `- [${w.title}](${SITE_ORIGIN}/work/${w.slug}): ${w.summary}`).join("\n")}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
