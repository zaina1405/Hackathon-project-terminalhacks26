// Shared class recipes so every screen uses the same buttons, cards, labels and links.
export const ui = {
  eyebrow: "text-xs font-medium text-muted-foreground",
  h1: "mt-2 text-3xl font-semibold leading-tight md:text-4xl",
  h2: "text-xl font-semibold",
  h3: "text-base font-semibold",
  lead: "mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground",
  card: "rounded-lg border border-border bg-card p-5",
  hero: "border-y border-border",
  link: "font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground",
  label: "text-sm font-medium",
  hint: "text-sm text-muted-foreground",
};

export const btn = {
  primary: "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-105 disabled:opacity-40",
  secondary: "inline-flex items-center justify-center gap-2 rounded-md bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition hover:bg-muted disabled:opacity-40",
  outline: "inline-flex items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-medium transition hover:bg-secondary disabled:opacity-40",
  ghost: "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-40",
  icon: "grid size-9 place-items-center rounded-md bg-secondary text-muted-foreground transition hover:text-foreground disabled:opacity-40",
};
