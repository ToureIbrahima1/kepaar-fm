"use client";

import { useActionState, useState } from "react";
import {
  changePasswordAction,
  cleanupOrphansAction,
  createUserAction,
  deleteUserAction,
  loginAction,
  resetLinkAction,
  setPasswordWithTokenAction,
  updateUserAction,
  type FormState,
} from "@/app/admin/actions";
import { ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, type Role } from "@/lib/admin/permissions";
import { PASSWORD_MIN_LENGTH } from "@/lib/admin/password";
import { ActionForm, Field, FormMessage, SubmitButton, TextInput } from "./form-parts";
import { Notice, inputClass } from "./ui";

const initial: FormState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-5">
      <FormMessage state={state} />
      <TextInput label="Adresse e-mail" name="email" type="email" required autoComplete="username" maxLength={254} />
      <PasswordInput label="Mot de passe" name="password" autoComplete="current-password" />
      <SubmitButton>Se connecter</SubmitButton>
    </ActionForm>
  );
}

function PasswordInput({ label, name, autoComplete, error, hint }: { label: string; name: string; autoComplete: string; error?: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} name={name} required error={error} hint={hint}>
      <div className="flex gap-2">
        <input id={name} name={name} type={visible ? "text" : "password"} required autoComplete={autoComplete} maxLength={200} className={inputClass} />
        <button type="button" onClick={() => setVisible((v) => !v)} className="min-h-11 shrink-0 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-pressed={visible}>
          {visible ? "Masquer" : "Afficher"}
        </button>
      </div>
    </Field>
  );
}

const PASSWORD_HINT = `Au moins ${PASSWORD_MIN_LENGTH} caractères. Une phrase de plusieurs mots est facile à retenir et difficile à deviner.`;

export function SetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(setPasswordWithTokenAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <PasswordInput label="Nouveau mot de passe" name="password" autoComplete="new-password" error={e.password} hint={PASSWORD_HINT} />
      <PasswordInput label="Confirmer le mot de passe" name="confirm" autoComplete="new-password" error={e.confirm} />
      <SubmitButton>Enregistrer mon mot de passe</SubmitButton>
    </ActionForm>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-5">
      <FormMessage state={state} />
      <PasswordInput label="Mot de passe actuel" name="current" autoComplete="current-password" error={e.current} />
      <PasswordInput label="Nouveau mot de passe" name="password" autoComplete="new-password" error={e.password} hint={PASSWORD_HINT} />
      <PasswordInput label="Confirmer le nouveau mot de passe" name="confirm" autoComplete="new-password" error={e.confirm} />
      <SubmitButton>Changer le mot de passe</SubmitButton>
    </ActionForm>
  );
}

function RoleSelect({ defaultValue, error }: { defaultValue?: Role; error?: string }) {
  return (
    <Field label="Rôle" name="role" required error={error}>
      <select id="role" name="role" required defaultValue={defaultValue ?? ""} className={inputClass}>
        <option value="" disabled>— Choisir —</option>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]} — {ROLE_DESCRIPTIONS[r]}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Lien à usage unique, affiché une seule fois, avec un bouton pour le copier. */
function OneTimeLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  return (
    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-950">Lien à usage unique — il ne sera plus affiché après avoir quitté cette page :</p>
      <input readOnly value={url} onFocus={(e) => e.target.select()} className={`${inputClass} font-mono text-xs`} aria-label="Lien à transmettre" />
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}
        className="min-h-11 rounded-xl border border-amber-400 bg-white px-4 text-sm font-semibold text-amber-950 hover:bg-amber-100"
      >
        {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-5">
      <FormMessage state={state} />
      {state.link && <OneTimeLink path={state.link} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Nom de la personne" name="displayName" required maxLength={80} error={e.displayName} />
        <TextInput label="Adresse e-mail" name="email" type="email" required maxLength={254} error={e.email} autoComplete="off" />
      </div>
      <RoleSelect error={e.role} />
      <Notice>Aucun mot de passe n’est créé ici : la personne choisit le sien avec le lien d’invitation que vous lui transmettez.</Notice>
      <SubmitButton>Créer le compte</SubmitButton>
    </ActionForm>
  );
}

export function UpdateUserForm({ user, isSelf }: { user: { id: string; displayName: string; role: Role; active: boolean }; isSelf: boolean }) {
  const [state, action, pending] = useActionState(updateUserAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-5">
      <input type="hidden" name="id" value={user.id} />
      <FormMessage state={state} />
      <TextInput label="Nom de la personne" name="displayName" defaultValue={user.displayName} required maxLength={80} error={e.displayName} />
      <RoleSelect defaultValue={user.role} error={e.role} />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="active" defaultChecked={user.active} className="size-5 accent-brand-blue" />
        <span className="text-sm text-slate-800">Compte actif {isSelf && "(vous ne pouvez pas retirer le dernier administrateur)"}</span>
      </label>
      <SubmitButton>Enregistrer</SubmitButton>
    </ActionForm>
  );
}

export function ResetLinkForm({ userId, hasPassword }: { userId: string; hasPassword: boolean }) {
  const [state, action, pending] = useActionState(resetLinkAction, initial);
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-4">
      <input type="hidden" name="id" value={userId} />
      <FormMessage state={state} />
      {state.link && <OneTimeLink path={state.link} />}
      <SubmitButton variant="secondary" confirm="Générer un nouveau lien ? Les liens envoyés auparavant ne fonctionneront plus.">
        {hasPassword ? "Générer un lien de réinitialisation" : "Générer un nouveau lien d’invitation"}
      </SubmitButton>
    </ActionForm>
  );
}

export function DeleteUserForm({ userId, name }: { userId: string; name: string }) {
  const [state, action, pending] = useActionState(deleteUserAction, initial);
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-3">
      <input type="hidden" name="id" value={userId} />
      <FormMessage state={state} />
      <SubmitButton variant="danger" confirm={`Supprimer le compte de ${name} ? Son historique reste visible dans le journal.`}>
        Supprimer le compte
      </SubmitButton>
    </ActionForm>
  );
}

export function CleanupForm() {
  const [state, action, pending] = useActionState(cleanupOrphansAction, initial);
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-3">
      <FormMessage state={state} />
      <SubmitButton variant="secondary" confirm="Supprimer les fichiers téléversés depuis plus de 24 heures et utilisés par aucun contenu ?">
        Supprimer les fichiers inutilisés
      </SubmitButton>
    </ActionForm>
  );
}
