import { useNameCopy } from "@/lib/companion-name";
import type * as React from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { Duck, DuckMark } from "./Duck";
import { cn } from "@/lib/utils";
import { signIn, signUp, startGuest, validateSignIn, validateSignUp, type FieldErrors } from "@/lib/auth";

export function safeRedirect(r: unknown): string {
  return typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? r : "/app";
}

export function AuthForm({ mode, redirect }: { mode: "login" | "signup"; redirect: string }) {
  const nameCopy = useNameCopy();
  const navigate = useNavigate();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = isSignup ? validateSignUp({ name, email, password }) : validateSignIn({ email, password });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setPending(true);
    try {
      if (isSignup) await signUp({ name, email, password });
      else await signIn({ email, password });
      navigate({ to: redirect });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setPending(false);
    }
  };

  return (
    <div data-theme="water" className="landing-editorial grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,.8fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" className="flex items-center gap-2.5 self-start">
          <DuckMark className="size-9" /><span className="font-display text-xl font-semibold">QuackBack</span>
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-semibold">{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-muted-foreground">{isSignup ? nameCopy("Sam's been waiting to learn something.") : nameCopy("Sam missed you. Pick up where you left off.")}</p>

          <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
            {isSignup && (
              <Field id="name" label="Your name" error={errors.name ? nameCopy(errors.name) : undefined}>
                <input id="name" autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setErrors(({ name: _n, ...r }) => r); }} placeholder="Alex Rivera"
                  aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} className={inputCls(errors.name)} />
              </Field>
            )}
            <Field id="email" label="Email" error={errors.email}>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrors(({ email: _e, ...r }) => r); }} placeholder="you@school.edu"
                aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} className={inputCls(errors.email)} />
            </Field>
            <Field id="password" label="Password" error={errors.password} hint={isSignup ? "At least 8 characters, with a number." : undefined}>
              <div className="relative">
                <input id="password" type={show ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password} onChange={(e) => { setPassword(e.target.value); setErrors(({ password: _p, ...r }) => r); }} placeholder="••••••••"
                  aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} className={cn(inputCls(errors.password), "pr-12")} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            {formError && <p role="alert" className="rounded-md bg-destructive/15 px-4 py-3 text-sm text-destructive">{formError}</p>}

            <button disabled={pending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3.5 font-semibold text-primary-foreground  transition hover:brightness-105 disabled:opacity-60">
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {pending ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Create account" : "Log in"}
              {!pending && <ArrowRight className="size-4" />}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          <button type="button" onClick={() => { startGuest(); navigate({ to: redirect }); }}
            className="w-full rounded-md border border-border bg-card px-5 py-3 font-medium transition hover:bg-secondary">
            Try the demo without an account
          </button>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to QuackBack? "}
            <Link to={isSignup ? "/login" : "/signup"} search={{ redirect }} className="font-semibold text-foreground underline underline-offset-4">
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>

      <div className="relative hidden items-center justify-center overflow-hidden border-l border-border bg-secondary/40 lg:flex">
        <div className="max-w-sm text-center">
          <div className="mx-auto max-w-xs text-lg font-medium leading-relaxed">
            {isSignup ? "Ooh, a new teacher! What will we learn first?" : "Wait… you were explaining something. Keep going?"}
          </div>
          <Duck mood={isSignup ? "talking" : "idle"} className="mx-auto mt-6 w-64" />
          <p className="mt-6 text-muted-foreground">If you can teach it to a duck, you can ace it on the exam.</p>
        </div>
      </div>
    </div>
  );
}

function inputCls(err?: string) {
  return cn("w-full rounded-md border bg-card px-4 py-3 outline-hidden transition placeholder:text-muted-foreground/60 focus:ring-3",
    err ? "border-destructive focus:ring-destructive/30" : "border-input focus:ring-ring/40");
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string | undefined; hint?: string | undefined; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">{error}</p>
        : hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
