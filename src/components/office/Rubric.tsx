export function Rubric({ children, closing }: { children: React.ReactNode; closing?: boolean }) {
  return (
    <p className={closing ? "rubric my-4 print-keep-prev" : "rubric my-4 print-keep-next"}>
      ¶ {children}
    </p>
  );
}
