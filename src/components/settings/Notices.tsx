import { asset } from "@/lib/base-path";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

/** What this book is, what becomes of your preferences, and the licenses. */
export function Notices() {
  return (
    <>
      <p className="mt-6 text-xs text-muted leading-relaxed">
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
        MIT-licensed and all texts are in the public domain.{" "}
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
    </>
  );
}
