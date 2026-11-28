import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { getSession, keyPoints, startSession, usingMock, type Gap } from "@/lib/api";
import { gapLearningInput } from "@/lib/study-tools";
import { getSettings } from "@/lib/settings";
import { assignNotebook, useNotebooks } from "@/lib/notebooks";

export function useGapLesson(sessionId: string) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const notebooks = useNotebooks();
  return useMutation({
    mutationFn: async (gaps: Gap[]) => {
      const session = await getSession(sessionId);
      const { personality, level } = getSettings();
      const reply = await startSession({ ...gapLearningInput(session, gaps), personality, level });
      if (usingMock) {
        reply.lesson = {
          title: `Gap revision: ${session.topic}`,
          points: [...gaps.map((gap) => gap.fix), ...keyPoints(session.source_material ?? "")],
        };
      }
      if (!reply.lesson?.points.length) throw new Error("A lesson wasn't returned. Please try again.");
      return reply;
    },
    onSuccess: (reply) => {
      sessionStorage.setItem(`opening:${reply.session_id}`, reply.student_message);
      sessionStorage.setItem(`lesson:${reply.session_id}`, JSON.stringify(reply.lesson));
      assignNotebook(reply.session_id, notebooks.assigned[sessionId] ?? null);
      void qc.invalidateQueries({ queryKey: ["sessions"] });
      void navigate({ to: "/teach/$sessionId", params: { sessionId: reply.session_id } });
    },
  });
}