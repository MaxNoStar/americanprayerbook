import { asset } from "@/lib/base-path";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

/** What this book is, what becomes of your preferences, and the licenses. */
export function Notices() {
  return (
    <>
      <p className="mt-6 text-xs text-muted leading-relaxed">
        This is the Daily Office according to the Book of Common Prayer of 1928. The psalms may be
        read from the Prayer Book Psalter, or from the King James Version or the World English Bible,
        both in the public domain and both with the Apocrypha. It is an independent book of devotion,
        not an official publication of any church or denomination. It is offered freely and as is,
        without warranty of any kind.
      </p>
      <p className="mt-3 text-xs text-muted leading-relaxed">
        Preferences are kept in this browser alone. Nothing is collected here: there is no account, no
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
        The book is set in EB Garamond and Source Sans 3, under the SIL Open Font License. The code
        is under the MIT License, and the texts are in the public domain.{" "}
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
