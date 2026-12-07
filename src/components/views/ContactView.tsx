import { site } from "@/config/site";
import type { ContactData } from "@/lib/data/views";
import { hasPublicContact } from "@/lib/domain/contact";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

/**
 * Page Contact : coordonnées officielles, chacune avec un lien direct.
 * Aucun formulaire : le site n'envoie ni ne stocke aucun message.
 */
export function ContactView({ data }: { data: ContactData }) {
  const { contact } = data;
  return (
    <>
      <PageHero eyebrow="Contact" title="Nous contacter">
        {contact.introduction && <p>{contact.introduction}</p>}
      </PageHero>
      <Section labelledBy="coordonnees-title">
        <h2 id="coordonnees-title" className="text-2xl font-bold tracking-tight text-brand-blue sm:text-3xl">
          Coordonnées de {site.name}
        </h2>
        <div className="mt-8">
          {hasPublicContact(contact) ? (
            <ContactDetails contact={contact} />
          ) : (
            <div className="flex gap-4 rounded-2xl border border-brand-blue/10 bg-white p-5 sm:p-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blue/5 text-brand-blue">
                <Icon name="mapPin" className="size-5" />
              </span>
              <p className="text-sm text-brand-ink/75">
                {site.name} · {site.frequency} · {site.location.city}, {site.location.country}
              </p>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
