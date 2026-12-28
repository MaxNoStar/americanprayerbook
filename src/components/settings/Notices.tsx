import { Link } from "@tanstack/react-router";
import { asset } from "@/lib/base-path";
import { Section } from "./controls";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

/** The first-time guide link, what this book is, what becomes of your preferences, and the licenses. */
export function Notices({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Section title="About">
      <Link
        to="/guide"
        onClick={onNavigate}
        className="mt-2 flex min-h-11 w-full items-center justify-center rounded-full border border-rule/40 bg-paper-deep/50 px-4 font-ui text-sm text-ink transition-[background-color,border-color,transform] duration-150 hover:border-rule/75 hover:bg-paper-deep/80 active:scale-[0.98] md:border-rule/50"
      >
        Open the first-time guide
      </Link>
      <p className="mt-4 text-xs text-muted leading-relaxed">
        I made this app for all Anglicans, from Reformed to Anglo-Catholic, as a companion to the
        1928 and 1662 Books of Common Prayer. It is an independent book of devotion, not an official
        publication of any church or denomination. It is offered freely and as is, without warranty
        of any kind.
      </p>
      <p className="mt-3 text-xs text-muted leading-relaxed">
        Your preferences stay in this browser alone. Nothing is collected here: there’s no account,
        no advertising, and no analytics. GitHub Pages, which hosts the site, logs visitors’ IP
        addresses for security, as its{" "}
        <a
          href={GITHUB_PRIVACY}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          privacy statement
        </a>{" "}
        explains.
      </p>
      <p className="mt-3 text-xs text-muted leading-relaxed">
        Set in EB Garamond and Source Sans 3 under the SIL Open Font License. The code is
        MIT-licensed.{" "}
        <a
          href={asset("third-party-licenses.txt")}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          The notices for the fonts and libraries
        </a>{" "}
        are given in full.
      </p>
    </Section>
  );
}
