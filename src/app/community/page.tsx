import Link from "next/link";
import { publicRouteMetadata } from "@/lib/seo";
import { demandMapVisible } from "@/lib/demand-map-server";
import styles from "./community.module.css";

export const metadata = publicRouteMetadata({
  title: "Community in Paris, Ontario",
  description: "Try local trivia, find things to do, and learn how to share a tip with Paris Pulse.",
  path: "/community",
});

const starters = [
  { title: "A first afternoon in Paris", prompt: "What’s the one stop you’d take a first-time visitor to, and why?", href: "/explore/visiting", label: "See the visitor guide" },
  { title: "A walk worth repeating", prompt: "Which local walk would you do again, and where would you stop along the way?", href: "/explore/trails", label: "Browse trails and river guides" },
  { title: "What should be on the calendar?", prompt: "Which public club, drop-in or local event would you tell a new neighbour about?", href: "/events", label: "Find local events" },
];

const trivia = [
  { question: "Which river does the Lions Park winter walking loop follow?", answer: "The Nith River. The loop starts at the playground and passes the baseball diamonds.", url: "https://www.brant.ca/recreation-and-parks/outdoor-courts-sports-and-trails/winter-outdoor-activities/", source: "County of Brant" },
  { question: "Which street is the Paris Branch library on?", answer: "William Street. You’ll find the branch at number 12.", url: "https://brantlibrary.ca/about/hours-locations", source: "County of Brant Public Library" },
];
const intake = [
  { href: "/share-update", label: "Share a local tip" },
  { href: "/submit-event", label: "Suggest a public event" },
  { href: "/suggest-correction", label: "Suggest a correction" },
];

export const dynamic = "force-dynamic";

export default function CommunityPage() {
  return (
    <div className="page-wrap revamp-page">
      <header><p className="section-kicker">Neighbours & visitors</p>
        <h1>Paris community</h1>
        <p>Get to know the town and find something to do together.</p>
      </header>
      {demandMapVisible() && <section className="panel" aria-labelledby="community-demand">
        <h2 id="community-demand">What does Paris need?</h2>
        <p>Tell us what businesses, services and amenities you’d like closer to home, and explore neighbourhood priorities.</p>
        <Link className="button primary" href="/community/demand-map">Have your say</Link>
      </section>}
      <section aria-labelledby="community-trivia">
        <h2 id="community-trivia">How well do you know Paris?</h2>
        <div className="explore-grid">
          {trivia.map(({ question, answer, url, source }) => (
            <details key={question} className={`panel explore-entry ${styles.trivia}`}>
              <summary>{question}</summary>
              <p>{answer}</p>
              <a className="text-link" href={url}>Source: {source}</a>
            </details>
          ))}
        </div>
      </section>
      <section aria-labelledby="community-starters">
        <h2 id="community-starters">Conversation starters</h2>
        <p>Questions from Paris Pulse, not posts from residents. Public replies aren’t open.</p>
        <div className="explore-grid">
          {starters.map(({ title, prompt, href, label }) => (
            <article key={href} className="panel explore-entry">
              <h3>{title}</h3><p>{prompt}</p>
              <Link className="text-link" href={href}>{label}</Link>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="community-share">
        <h2 id="community-share">Help improve Paris Pulse</h2>
        <p>When private submissions are open, tips go to an editor for review, not a public feed. Share only public details and an original source.</p>
        <ul className={styles.actions}>
          {intake.map(({ href, label }) => <li key={href}><Link className="button outline" href={href}>{label}</Link></li>)}
        </ul>
      </section>
      <section aria-labelledby="community-privacy">
        <h2 id="community-privacy">No public real name</h2>
        <p>Reading doesn’t require an account. If community posting opens, the plan is to show a nickname instead of your real name and review posts before they appear. Please don’t share home addresses, contact details or accusations about other people.</p>
        <Link className="text-link" href="/privacy">Read the privacy policy</Link>
      </section>
    </div>
  );
}
