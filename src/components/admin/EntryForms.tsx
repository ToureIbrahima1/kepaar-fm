"use client";

import { useActionState, useState } from "react";
import type { ImageAsset, AudioAsset, EmissionParticipant } from "@/lib/domain/types";
import { saveEmissionAction, saveIntervenantAction, saveRecordingAction, type FormState } from "@/app/admin/actions";
import { Icon } from "@/components/ui/Icon";
import { AudioField } from "./AudioField";
import { ActionForm, DraftPublishButtons, Field, FormMessage, TextArea, TextInput } from "./form-parts";
import { ImageField } from "./ImageField";
import { inputClass } from "./ui";

type Option = { id: string; label: string };
const initial: FormState = {};

/* ------------------------------ Émission ------------------------------ */

export type EmissionFormValues = {
  title: string;
  description?: string;
  schedule?: string;
  cover?: ImageAsset;
  participants: EmissionParticipant[];
  sortOrder?: number;
};

export function EmissionForm({ id, values, participants, canPublish }: { id?: string; values?: EmissionFormValues; participants: Option[]; canPublish: boolean }) {
  const [state, action, pending] = useActionState(saveEmissionAction, initial);
  const [uploading, setUploading] = useState(false);
  const [rows, setRows] = useState<{ key: number; participantId: string; role: string }[]>(
    (values?.participants ?? []).map((p, i) => ({ key: i, ...p })),
  );
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      {id && <input type="hidden" name="id" value={id} />}
      <FormMessage state={state} />
      <TextInput label="Titre de l’émission" name="title" defaultValue={values?.title} required maxLength={120} error={e.title} />
      <TextArea
        label="Présentation"
        name="description"
        defaultValue={values?.description}
        maxLength={3000}
        error={e.description}
        hint="Texte fourni par la radio. Laissez vide si aucune présentation n’a été communiquée : rien n’est ajouté à la place."
      />
      <TextInput
        label="Jours et horaires de diffusion"
        name="schedule"
        defaultValue={values?.schedule}
        maxLength={300}
        error={e.schedule}
        hint="Texte libre, par ex. « Chaque vendredi de 21 h à 22 h ». Laissez vide si l’information n’est pas confirmée."
      />
      <ImageField prefix="cover" label="Affiche de l’émission" initial={values?.cover} onUploading={setUploading} error={e.cover} />

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-semibold text-slate-800">Intervenants et rôles</legend>
        <p className="text-xs text-slate-500">Le rôle est propre à cette émission (ex. Cheikh, Présentateur, Présentatrice).</p>
        <ul className="mt-3 space-y-3">
          {rows.map((row, index) => (
            <li key={row.key} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div>
                <label htmlFor={`p-${row.key}`} className="text-xs font-semibold text-slate-700">Intervenant</label>
                <select id={`p-${row.key}`} name="participantId" defaultValue={row.participantId} className={`mt-1 ${inputClass}`}>
                  <option value="">— Choisir —</option>
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`r-${row.key}`} className="text-xs font-semibold text-slate-700">Rôle dans l’émission</label>
                <input id={`r-${row.key}`} name="participantRole" defaultValue={row.role} maxLength={60} className={`mt-1 ${inputClass}`} />
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label="Monter" disabled={index === 0} onClick={() => setRows((r) => { const c = [...r]; [c[index - 1], c[index]] = [c[index], c[index - 1]]; return c; })} className="min-h-11 rounded-lg px-3 text-slate-600 hover:bg-white disabled:opacity-30">↑</button>
                <button type="button" aria-label="Retirer" onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))} className="min-h-11 rounded-lg px-3 text-red-700 hover:bg-white">
                  <Icon name="trash" className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        {participants.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Aucun intervenant n’existe encore : créez-le d’abord dans « Intervenants ».</p>
        ) : (
          <button type="button" onClick={() => setRows((r) => [...r, { key: Date.now(), participantId: "", role: "" }])} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-semibold text-brand-blue hover:bg-slate-50">
            <Icon name="plus" className="size-4" />
            Ajouter un intervenant
          </button>
        )}
        {e.participants && <p className="mt-2 text-sm font-medium text-red-700">{e.participants}</p>}
      </fieldset>

      <TextInput label="Ordre d’affichage" name="sortOrder" type="number" defaultValue={values?.sortOrder} error={e.sortOrder} hint="Les émissions s’affichent du plus petit au plus grand nombre ; sans nombre, par ordre alphabétique." />
      <DraftPublishButtons canPublish={canPublish} uploading={uploading} />
    </ActionForm>
  );
}

/* ------------------------------ Intervenant ------------------------------ */

export type IntervenantFormValues = { title?: string; name: string; bio?: string; photo?: ImageAsset };

export function IntervenantForm({ id, values, canPublish }: { id?: string; values?: IntervenantFormValues; canPublish: boolean }) {
  const [state, action, pending] = useActionState(saveIntervenantAction, initial);
  const [uploading, setUploading] = useState(false);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      {id && <input type="hidden" name="id" value={id} />}
      <FormMessage state={state} />
      <div className="grid gap-6 sm:grid-cols-[12rem_1fr]">
        <TextInput label="Titre" name="personTitle" defaultValue={values?.title} maxLength={40} error={e.personTitle} hint="Ex. Dr, Oustaze, Sokhna." />
        <TextInput label="Nom" name="name" defaultValue={values?.name} required maxLength={120} error={e.name} />
      </div>
      <ImageField prefix="photo" label="Photo" initial={values?.photo} onUploading={setUploading} error={e.photo} />
      <TextArea label="Présentation" name="bio" defaultValue={values?.bio} maxLength={5000} rows={6} error={e.bio} hint="Texte fourni par la radio ou par la personne. Laissez vide si rien n’a été communiqué." />
      <DraftPublishButtons canPublish={canPublish} uploading={uploading} />
    </ActionForm>
  );
}

/* ------------------------------ Enregistrement (archives) ------------------------------ */

export type RecordingFormValues = {
  title: string;
  description?: string;
  broadcastDate: string;
  emissionId: string;
  participantIds: string[];
  topics?: string[];
  audio?: AudioAsset;
};

export function RecordingForm({
  id,
  values,
  emissions,
  participants,
  lineups,
  canPublish,
}: {
  id?: string;
  values?: RecordingFormValues;
  emissions: Option[];
  participants: Option[];
  /** Intervenants de chaque émission, pour pré-cocher à la création. */
  lineups: Record<string, string[]>;
  canPublish: boolean;
}) {
  const [state, action, pending] = useActionState(saveRecordingAction, initial);
  const [uploading, setUploading] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set(values?.participantIds ?? []));
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      {id && <input type="hidden" name="id" value={id} />}
      <FormMessage state={state} />
      <TextInput label="Titre de l’enregistrement" name="title" defaultValue={values?.title} required maxLength={200} error={e.title} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Émission" name="emissionId" required error={e.emissionId}>
          <select
            id="emissionId"
            name="emissionId"
            required
            defaultValue={values?.emissionId ?? ""}
            onChange={(ev) => {
              if (!id && checked.size === 0) setChecked(new Set(lineups[ev.target.value] ?? []));
            }}
            className={inputClass}
          >
            <option value="">— Choisir —</option>
            {emissions.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </Field>
        <TextInput label="Date de diffusion" name="broadcastDate" type="date" defaultValue={values?.broadcastDate} required error={e.broadcastDate} />
      </div>
      <AudioField initial={values?.audio} onUploading={setUploading} error={e.audio} />
      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-semibold text-slate-800">Intervenants de cet enregistrement <span className="font-normal text-slate-500">(facultatif)</span></legend>
        {participants.length === 0 ? (
          <p className="text-sm text-slate-600">Aucun intervenant n’existe encore.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {participants.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    name="participantIds"
                    value={p.id}
                    checked={checked.has(p.id)}
                    onChange={(ev) => setChecked((s) => { const n = new Set(s); if (ev.target.checked) n.add(p.id); else n.delete(p.id); return n; })}
                    className="size-5 accent-brand-blue"
                  />
                  <span className="text-sm text-slate-800">{p.label}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {e.participantIds && <p className="mt-2 text-sm font-medium text-red-700">{e.participantIds}</p>}
      </fieldset>
      <TextInput label="Thèmes" name="topics" defaultValue={values?.topics?.join(", ")} maxLength={500} error={e.topics} hint="Séparés par des virgules. Le filtre par thème n’apparaît sur le site que si des thèmes existent." />
      <TextArea label="Description" name="description" defaultValue={values?.description} maxLength={5000} error={e.description} />
      <DraftPublishButtons canPublish={canPublish} uploading={uploading} />
    </ActionForm>
  );
}
