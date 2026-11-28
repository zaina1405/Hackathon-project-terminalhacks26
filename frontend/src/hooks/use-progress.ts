import { useQuery } from "@tanstack/react-query";
import { listSessions } from "@/lib/api";
import { useEarnedProgress } from "@/lib/earned-progress";

/** XP and level from every finished session's score. */
export function useProgress() {
  useQuery({ queryKey: ["sessions"], queryFn: listSessions });
  return useEarnedProgress();
}
