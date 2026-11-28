import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { API_BASE_URL } from "@/lib/config";
import { isServiceReachable } from "@/services/studyService";
import { cn } from "@/lib/utils";

export function ConnectionStatus() {
  const q = useQuery({ queryKey: ["study-service-health"], queryFn: () => isServiceReachable(true), staleTime: 30_000 });
  const live = q.data === true;
  return <div className="flex flex-wrap items-center justify-between gap-3 py-2">
    <div className="min-w-0">
      <p className="flex items-center gap-2 font-medium"><span className={cn("size-2.5 rounded-full", q.isPending ? "bg-muted-foreground" : live ? "bg-covered" : "bg-shaky")} aria-hidden />{q.isPending ? "Checking…" : live ? "Live AI" : "Demo mode"}</p>
      <p className="text-sm text-muted-foreground">{q.isPending ? "Contacting the study service." : live ? "Replies, quizzes and diagrams come from your study service." : API_BASE_URL ? "The study service isn't reachable, so scripted demo data is used." : "No study service is configured, so scripted demo data is used."}</p>
    </div>
    <Link to="/dev/study-service" className="text-sm font-medium underline underline-offset-4">Test the service</Link>
  </div>;
}
