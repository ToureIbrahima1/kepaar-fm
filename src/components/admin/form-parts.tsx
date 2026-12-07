"use client";

import { createContext, startTransition, use, type ReactNode } from "react";
import type { FormState } from "@/app/admin/actions";
import { Notice, inputClass } from "./ui";

/** Champs et boutons des formulaires (composants client). */

const PendingContext = createContext(false);

/**
 * Formulaire relié à une action serveur. Contrairement à `<form action>` seul, la saisie
 * n'est PAS effacée après l'envoi : en cas d'erreur, la personne corrige sans tout retaper.
 * L'attribut `action` reste présent pour un envoi classique si JavaScript est indisponible.
 */
export function ActionForm({
  dispatch,
  pending,
  className,
  children,
}: {
  dispatch: (fd: FormData) => void;
  pending: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <PendingContext value={pending}>
      <form
        action={dispatch}
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return;
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const fd = new FormData(e.currentTarget, submitter);
          startTransition(() => dispatch(fd));
        }}
      >
        {children}
      </form>
    </PendingContext>
  );
}

export function Field({
  label,
  name,
  hint,
  error,
  children,
  required,
}: {
  label: string;
  name: string;
  hint?: ReactNode;
  error?: string;
  children?: ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold text-slate-800">
        {label}
        {required ? <span className="text-red-700"> *</span> : <span className="font-normal text-slate-500"> (facultatif)</span>}
      </label>
      {hint && <p id={`${name}-aide`} className="mt-0.5 text-xs leading-relaxed text-slate-500">{hint}</p>}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${name}-erreur`} className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

type InputProps = { label: string; name: string; defaultValue?: string | number; error?: string; hint?: ReactNode; required?: boolean; type?: string; maxLength?: number; autoComplete?: string; placeholder?: string };

export function TextInput({ label, name, defaultValue, error, hint, required, type = "text", maxLength, autoComplete, placeholder }: InputProps) {
  return (
    <Field label={label} name={name} hint={hint} error={error} required={required}>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint ? `${name}-aide` : "", error ? `${name}-erreur` : ""].filter(Boolean).join(" ") || undefined}
        className={inputClass}
      />
    </Field>
  );
}

export function TextArea({ label, name, defaultValue, error, hint, required, maxLength, rows = 5 }: InputProps & { rows?: number }) {
  return (
    <Field label={label} name={name} hint={hint} error={error} required={required}>
      <textarea
        id={name}
        name={name}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint ? `${name}-aide` : "", error ? `${name}-erreur` : ""].filter(Boolean).join(" ") || undefined}
        className={`${inputClass} leading-relaxed`}
      />
    </Field>
  );
}

/** Message renvoyé par une action (succès ou erreur). */
export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <Notice tone="error">{state.error}</Notice>;
  if (state.message) return <Notice tone="success">{state.message}</Notice>;
  return null;
}

export function SubmitButton({
  children,
  intent,
  variant = "primary",
  disabled,
  confirm,
}: {
  children: ReactNode;
  intent?: string;
  variant?: "primary" | "secondary" | "danger" | "publish";
  disabled?: boolean;
  confirm?: string;
}) {
  const pending = use(PendingContext);
  const style = {
    primary: "bg-brand-blue text-white hover:bg-brand-blue/90",
    publish: "bg-brand-green text-white hover:bg-brand-green/90",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    danger: "border border-red-300 bg-white text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      type="submit"
      name={intent ? "intent" : undefined}
      value={intent}
      disabled={pending || disabled}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame ${style}`}
    >
      {pending ? "Enregistrement…" : children}
    </button>
  );
}

/** Boutons « Enregistrer le brouillon » et « Publier » (ce dernier seulement si le rôle le permet). */
export function DraftPublishButtons({ canPublish, uploading }: { canPublish: boolean; uploading?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 flex flex-col gap-2 border-t border-slate-200 bg-white/95 px-5 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
      <SubmitButton intent="brouillon" variant="secondary" disabled={uploading}>
        Enregistrer le brouillon
      </SubmitButton>
      {canPublish && (
        <SubmitButton intent="publier" variant="publish" disabled={uploading}>
          Publier sur le site
        </SubmitButton>
      )}
      {uploading && <p className="self-center text-sm text-slate-600">Envoi du fichier en cours…</p>}
    </div>
  );
}
