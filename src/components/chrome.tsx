import Link from "next/link";
import { profile } from "../content/profile";
import Logo from "./logo";

export function Header() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Anesu Ndoro, home">
        <Logo on="light" className="logo-symbol" />
        <Logo on="light" wordmark className="logo-full" />
      </Link>
      <nav aria-label="Main">
        <Link href="/#story"><span className="roll"><span>Story</span></span></Link>
        <Link href="/work"><span className="roll"><span>Work</span></span></Link>
        <Link href="/invitations"><span className="roll"><span>Invitations</span></span></Link>
        <Link href="/hire"><span className="roll"><span>Hire me</span></span></Link>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <Logo on="dark" wordmark className="footer-logo" />
      <ul>
        <li><a href={profile.linkedin} rel="me">LinkedIn</a></li>
        <li><a href={profile.github} rel="me">GitHub</a></li>
        <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
        <li><a href={profile.cv}>CV (PDF)</a></li>
      </ul>
      <p className="footer-place">Made in {profile.place}</p>
    </footer>
  );
}
