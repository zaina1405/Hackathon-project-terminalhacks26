import { createFileRoute } from "@tanstack/react-router";
import { AuthForm, safeRedirect } from "@/components/app/AuthForm";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},
  head: () => ({
    meta: [
      { title: "Create your account — Quackback" },
      { name: "description", content: "Sign up for Quackback and start learning by teaching." },
      { property: "og:title", content: "Create your account — Quackback" },
      { property: "og:description", content: "Sign up for Quackback and start learning by teaching." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { redirect } = Route.useSearch();
  return <AuthForm mode="signup" redirect={safeRedirect(redirect)} />;
}
