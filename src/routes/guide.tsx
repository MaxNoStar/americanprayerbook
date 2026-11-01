import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GuideView } from "@/components/guide/GuideView";
import { useOfficeStore } from "@/lib/office/settings";

export const Route = createFileRoute("/guide")({ component: Guide });

function Guide() {
  const navigate = useNavigate();
  const markGuideSeen = useOfficeStore((s) => s.markGuideSeen);
  return (
    <GuideView
      onBegin={() => {
        markGuideSeen();
        void navigate({ to: "/office" });
      }}
    />
  );
}
