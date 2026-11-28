import { useQuery } from "@tanstack/react-query";
import { listSessions } from "@/lib/api";
import { progressFrom } from "@/lib/duck";

/** XP and level from every finished session's score. */
export function useProgress() {
  const q = useQuery({ queryKey: ["sessions"], queryFn: listSessions });
  const scores = (q.data ?? []).flatMap((s) => (s.score ? [s.score.overall] : []));
  return { ...progressFrom(scores), sessions: scores.length };
}
