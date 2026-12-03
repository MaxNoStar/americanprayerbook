import { asset } from "@/lib/base-path";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

/** What this book is, what becomes of your preferences, and the licences. */
export function Notices() {
  return (
    <>
      <p className="mt-6 text-xs text-muted leading-relaxed">
        The Daily Office according to the 1928 Book of Common Prayer. Psalms may be read from the
        Prayer Book Psalter or from the public-domain King James Version and World English Bible
        (with Apocrypha). This is an independent book of devotion, not an official publication of
        any church or denomination, and it is offered as is, without warranty of any kind.
      </p>
      <p className="mt-3 text-xs text-muted leading-relaxed">
        Preferences stay in this browser. Nothing is collected here: there is no account, no
        advertising and no analytics. GitHub, which hosts the site, logs visitors’ IP addresses
        for security, as its{" "}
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
        Set in EB Garamond and Source Sans 3, under the SIL Open Font License. The code is
        MIT-licensed, and the texts are in the public domain. See the{" "}
        <a
          href={asset("third-party-licenses.txt")}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          notices for the fonts and libraries
        </a>
        .
      </p>
    </>
  );
}
