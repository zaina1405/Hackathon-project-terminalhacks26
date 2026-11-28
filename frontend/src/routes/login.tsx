import { createFileRoute } from "@tanstack/react-router";
import { AuthForm, safeRedirect } from "@/components/app/AuthForm";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},
  head: () => ({
    meta: [
      { title: "Log in — Quackback" },
      { name: "description", content: "Log in to keep teaching Sam the duck." },
      { property: "og:title", content: "Log in — Quackback" },
      { property: "og:description", content: "Log in to keep teaching Sam the duck." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { redirect } = Route.useSearch();
  return <AuthForm mode="login" redirect={safeRedirect(redirect)} />;
}
