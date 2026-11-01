import { useOfficeStore } from "@/lib/office/settings";

export function Rubric({ children }: { children: React.ReactNode }) {
  const show = useOfficeStore((s) => s.showRubrics);
  if (!show) return null;
  return <p className="rubric my-4">¶ {children}</p>;
}
