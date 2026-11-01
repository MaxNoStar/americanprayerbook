import { marianAnthem } from "@/data/marian";
import { Rubric } from "./Rubric";

export function MarianAnthem({ date }: { date: Date }) {
  const anthem = marianAnthem(date);
  if (!anthem) {
    return (
      <Rubric>
        The anthem of the Blessed Virgin Mary is not said from Maundy Thursday until Easter Day.
      </Rubric>
    );
  }
  return (
    <section className="my-8" id="marian-anthem">
      <Rubric>{anthem.season}</Rubric>
      <h3 className="mb-3 text-center font-display text-lg">{anthem.title}</h3>
      <p className="drop whitespace-pre-wrap">{anthem.text}</p>
      <div className="my-4">
        <p>V. {anthem.versicle}</p>
        <p className="mt-1 italic text-ink-soft">R. {anthem.response}</p>
      </div>
      <p className="my-3">Let us pray.</p>
      <p className="drop whitespace-pre-wrap">{anthem.collect}</p>
    </section>
  );
}
