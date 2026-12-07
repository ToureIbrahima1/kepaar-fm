"use client";

import { useActionState, useState } from "react";
import type { SiteTexts } from "@/lib/domain/site-texts";
import type { ContactSettings } from "@/lib/domain/contact";
import type { SupportSettings } from "@/lib/domain/donations";
import { discardSettingAction, saveContactAction, saveSupportAction, saveTextsAction, type FormState } from "@/app/admin/actions";
import { Icon } from "@/components/ui/Icon";
import { ActionForm, DraftPublishButtons, FormMessage, SubmitButton, TextArea, TextInput } from "./form-parts";
import { inputClass } from "./ui";

const initial: FormState = {};

export function TextsForm({ values, canPublish }: { values: SiteTexts; canPublish: boolean }) {
  const [state, action, pending] = useActionState(saveTextsAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      <FormMessage state={state} />
      <TextArea label="Présentation de la radio (page « À propos »)" name="presentation" defaultValue={values.presentation.join("\n\n")} required rows={12} maxLength={8000} error={e.presentation} hint="Texte officiel. Séparez les paragraphes par une ligne vide." />
      <TextArea label="Texte d’accueil (haut de la page d’accueil)" name="homeIntro" defaultValue={values.homeIntro} required rows={3} maxLength={600} error={e.homeIntro} />
      <TextInput label="Nature de la radio" name="nature" defaultValue={values.nature} required maxLength={120} error={e.nature} hint="Ex. « radio communautaire et islamique »." />
      <TextArea label="Introduction de la page « Émissions »" name="emissionsIntro" defaultValue={values.emissionsIntro} required rows={2} maxLength={600} error={e.emissionsIntro} />
      <TextArea label="Introduction de la page « Intervenants »" name="intervenantsIntro" defaultValue={values.intervenantsIntro} required rows={2} maxLength={600} error={e.intervenantsIntro} />
      <TextArea label="Introduction de la page « Archives »" name="archivesIntro" defaultValue={values.archivesIntro} required rows={2} maxLength={600} error={e.archivesIntro} />
      <TextArea label="Message quand aucun enregistrement n’est publié" name="archivesEmpty" defaultValue={values.archivesEmpty} required rows={2} maxLength={400} error={e.archivesEmpty} />
      <DraftPublishButtons canPublish={canPublish} />
    </ActionForm>
  );
}

export function ContactForm({ values, canPublish }: { values: ContactSettings; canPublish: boolean }) {
  const [state, action, pending] = useActionState(saveContactAction, initial);
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      <FormMessage state={state} />
      <TextArea label="Introduction de la page Contact" name="introduction" defaultValue={values.introduction} rows={3} maxLength={600} error={e.introduction} />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextInput label="Téléphone" name="phone" type="tel" defaultValue={values.phone ?? ""} maxLength={30} error={e.phone} hint="Format : +221 77 000 00 00." />
        <TextInput label="WhatsApp" name="whatsapp" type="tel" defaultValue={values.whatsapp ?? ""} maxLength={30} error={e.whatsapp} hint="Le lien WhatsApp est créé automatiquement." />
        <TextInput label="Adresse e-mail" name="email" type="email" defaultValue={values.email ?? ""} maxLength={254} error={e.email} />
        <TextInput label="Page Facebook" name="facebookUrl" type="url" defaultValue={values.facebookUrl ?? ""} maxLength={500} error={e.facebookUrl} hint="Adresse complète, commençant par https://www.facebook.com/." />
        <TextInput label="Telegram" name="telegramUrl" type="url" defaultValue={values.telegramUrl ?? ""} maxLength={300} error={e.telegramUrl} hint="Ex. https://t.me/nom-de-la-chaine." />
        <TextInput label="Adresse" name="address" defaultValue={values.address ?? ""} maxLength={300} error={e.address} />
      </div>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="addressVisible" defaultChecked={values.addressVisible} className="size-5 accent-brand-blue" />
        <span className="text-sm text-slate-800">Afficher l’adresse sur le site</span>
      </label>
      <p className="text-xs text-slate-500">Un champ vide n’apparaît pas sur le site.</p>
      <DraftPublishButtons canPublish={canPublish} />
    </ActionForm>
  );
}

export function SupportForm({ values, canPublish }: { values: SupportSettings; canPublish: boolean }) {
  const [state, action, pending] = useActionState(saveSupportAction, initial);
  const [numbers, setNumbers] = useState(values.numbers.map((n, i) => ({ key: i, ...n })));
  const e = state.errors ?? {};
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-6">
      <FormMessage state={state} />
      <TextArea label="Message de soutien (accueil, pied de page et page Soutenir)" name="message" defaultValue={values.message} rows={2} maxLength={400} error={e.message} />
      <TextArea label="Introduction de la page Soutenir" name="introduction" defaultValue={values.introduction} rows={3} maxLength={600} error={e.introduction} />
      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-semibold text-slate-800">Numéros de dons</legend>
        <ul className="space-y-3">
          {numbers.map((n, i) => (
            <li key={n.key} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
              <input name="donationNumber" defaultValue={n.number} aria-label={`Numéro ${i + 1}`} maxLength={30} className={inputClass} />
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={`donationWave${i}`} defaultChecked={n.wave} className="size-5 accent-brand-blue" /> Wave</label>
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={`donationOrange${i}`} defaultChecked={n.orangeMoney} className="size-5 accent-brand-blue" /> Orange Money</label>
              <button type="button" aria-label="Retirer ce numéro" onClick={() => setNumbers((list) => list.filter((x) => x.key !== n.key))} className="min-h-11 rounded-lg px-3 text-red-700 hover:bg-white">
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setNumbers((list) => [...list, { key: Date.now(), number: "", wave: true, orangeMoney: true }])} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-semibold text-brand-blue hover:bg-slate-50">
          <Icon name="plus" className="size-4" />
          Ajouter un numéro
        </button>
        {e.numbers && <p className="mt-2 text-sm font-medium text-red-700">{e.numbers}</p>}
      </fieldset>
      <TextArea label="Marche à suivre pour un don" name="instructions" defaultValue={values.instructions.join("\n")} rows={5} maxLength={3000} error={e.instructions} hint="Une étape par ligne." />
      <TextArea label="Confidentialité" name="privacy" defaultValue={values.privacy} rows={3} maxLength={1000} error={e.privacy} />
      <DraftPublishButtons canPublish={canPublish} />
    </ActionForm>
  );
}

export function DiscardSettingForm({ settingKey }: { settingKey: "textes" | "contact" | "soutien" }) {
  const [state, action, pending] = useActionState(discardSettingAction, initial);
  return (
    <ActionForm dispatch={action} pending={pending} className="space-y-3">
      <input type="hidden" name="key" value={settingKey} />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" confirm="Abandonner les modifications non publiées ? La version en ligne est conservée.">
        Abandonner les modifications
      </SubmitButton>
    </ActionForm>
  );
}
