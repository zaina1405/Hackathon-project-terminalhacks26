import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { getSession, startSession } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { assignNotebook, useNotebooks } from "@/lib/notebooks";

/** Starts a fresh teach-mode attempt on the same topic and notes, keeping its notebook. */
export function useTeachAgain(sessionId: string) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const notebooks = useNotebooks();
  return useMutation({
    mutationFn: async () => {
      const s = await getSession(sessionId);
      const { personality, level } = getSettings();
      return startSession({ topic: s.topic, ...(s.source_material ? { notes: s.source_material } : {}), mode: "teach", personality, level });
    },
    onSuccess: (reply) => {
      sessionStorage.setItem(`opening:${reply.session_id}`, reply.student_message);
      assignNotebook(reply.session_id, notebooks.assigned[sessionId] ?? null);
      void qc.invalidateQueries({ queryKey: ["sessions"] });
      void navigate({ to: "/teach/$sessionId", params: { sessionId: reply.session_id } });
    },
  });
}
