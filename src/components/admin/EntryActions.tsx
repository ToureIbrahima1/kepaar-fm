"use client";

import { useActionState, useState } from "react";
import { entryCommandAction, saveAppearancesAction, type FormState } from "@/app/admin/actions";
import type { EntryState } from "@/lib/admin/content";
import { Icon } from "@/components/ui/Icon";
import { ActionForm, FormMessage, SubmitButton } from "./form-parts";
import { inputClass } from "./ui";

const initial: FormState = {};

/** Publier, dépublier, abandonner les modifications, supprimer (selon l'état et les droits). */
export function EntryActions({
  type,
  id,
  state,
  canPublish,
  canDelete,
  label,
}: {
  type: "emission" | "intervenant" | "enregistrement";
  id: string;
  state: EntryState;
  canPublish: boolean;
  canDelete: boolean;
  label: string;
}) {
  const [result, action, pending] = useActionState(entryCommandAction, initial);
  if (!canPublish && !canDelete) return null;
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-3">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <FormMessage state={result} />
      <div className="flex flex-wrap gap-2">
        {canPublish && state !== "publie" && (
          <CommandButton command="publier" variant="publish">
            {state === "modifie" ? "Publier les modifications" : "Publier"}
          </CommandButton>
        )}
        {canPublish && state === "modifie" && (
          <CommandButton command="abandonner" variant="secondary" confirm="Abandonner les modifications non publiées ? La version en ligne est conservée.">
            Abandonner les modifications
          </CommandButton>
        )}
        {canPublish && state !== "brouillon" && (
          <CommandButton command="depublier" variant="secondary" confirm={`Retirer « ${label} » du site public ? Le contenu sera conservé en brouillon.`}>
            Retirer du site
          </CommandButton>
        )}
        {canDelete && (
          <CommandButton command="supprimer" variant="danger" confirm={`Supprimer définitivement « ${label} » ? Cette opération est irréversible.`}>
            Supprimer
          </CommandButton>
        )}
      </div>
    </ActionForm>
  );
}

function CommandButton({ command, children, variant, confirm }: { command: string; children: React.ReactNode; variant: "publish" | "secondary" | "danger"; confirm?: string }) {
  const style = {
    publish: "bg-brand-green text-white hover:bg-brand-green/90",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    danger: "border border-red-300 bg-white text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      type="submit"
      name="command"
      value={command}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${style}`}
    >
      {children}
    </button>
  );
}

/** Émissions et rôles d'un intervenant (modifie les émissions concernées). */
export function AppearancesForm({
  participantId,
  emissions,
  initialLinks,
  canPublish,
}: {
  participantId: string;
  emissions: { id: string; label: string }[];
  initialLinks: { emissionId: string; role: string }[];
  canPublish: boolean;
}) {
  const [state, action, pending] = useActionState(saveAppearancesAction, initial);
  const [rows, setRows] = useState(initialLinks.map((l, i) => ({ key: i, ...l })));
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-4">
      <input type="hidden" name="id" value={participantId} />
      <FormMessage state={state} />
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.key} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div>
              <label htmlFor={`ae-${row.key}`} className="text-xs font-semibold text-slate-700">Émission</label>
              <select id={`ae-${row.key}`} name="emissionId" defaultValue={row.emissionId} className={`mt-1 ${inputClass}`}>
                <option value="">— Choisir —</option>
                {emissions.map((e) => (
                  <option key={e.id} value={e.id}>{e.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`ar-${row.key}`} className="text-xs font-semibold text-slate-700">Rôle</label>
              <input id={`ar-${row.key}`} name="role" defaultValue={row.role} maxLength={60} className={`mt-1 ${inputClass}`} />
            </div>
            <button type="button" aria-label="Retirer" onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))} className="min-h-11 rounded-lg px-3 text-red-700 hover:bg-white">
              <Icon name="trash" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      {emissions.length > 0 && (
        <button type="button" onClick={() => setRows((r) => [...r, { key: Date.now(), emissionId: "", role: "" }])} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-semibold text-brand-blue hover:bg-slate-50">
          <Icon name="plus" className="size-4" />
          Associer à une émission
        </button>
      )}
      <div className="flex flex-wrap gap-2">
        <SubmitButton intent="brouillon" variant="secondary">Enregistrer en brouillon</SubmitButton>
        {canPublish && <SubmitButton intent="publier" variant="publish">Publier</SubmitButton>}
      </div>
    </ActionForm>
  );
}
