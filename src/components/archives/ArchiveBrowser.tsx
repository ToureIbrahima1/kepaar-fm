"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  EMPTY_FILTERS,
  filterArchive,
  groupByMonth,
  hasActiveFilters,
  parseArchiveFilters,
  serializeArchiveFilters,
  type ArchiveData,
  type ArchiveFilters,
} from "@/lib/archives/filter";
import { RecordingCard } from "@/components/recordings/RecordingCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";

/**
 * Archives audio : recherche, filtres et tri dans le navigateur.
 * Les filtres sont repris dans l'adresse (?q=…&emission=…&intervenant=…&theme=…&tri=ancien),
 * ce qui rend chaque recherche partageable et conservée au rechargement.
 */
export function ArchiveBrowser({ data, emptyText }: { data: ArchiveData; emptyText: string }) {
  return (
    // useSearchParams impose une frontière Suspense : la page reste pré-rendue,
    // et les filtres de l'adresse sont appliqués dès le chargement dans le navigateur.
    <Suspense fallback={<ArchiveExplorer data={data} urlFilters={EMPTY_FILTERS} emptyText={emptyText} />}>
      <ArchiveFromUrl data={data} emptyText={emptyText} />
    </Suspense>
  );
}

function ArchiveFromUrl({ data, emptyText }: { data: ArchiveData; emptyText: string }) {
  const params = useSearchParams();
  const urlFilters = useMemo(() => parseArchiveFilters(params, data), [params, data]);
  return <ArchiveExplorer data={data} urlFilters={urlFilters} emptyText={emptyText} />;
}

function ArchiveExplorer({ data, urlFilters, emptyText }: { data: ArchiveData; urlFilters: ArchiveFilters; emptyText: string }) {
  const [filters, setFilters] = useState<ArchiveFilters>(urlFilters);
  const [panelOpen, setPanelOpen] = useState(false);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const ids = useId();

  // Adresse modifiée de l'extérieur (ex. lien « Archives » du menu) : on suit l'adresse.
  // Les adresses que nous venons d'écrire nous-mêmes sont ignorées : elles peuvent
  // arriver en retard (transition) pendant la saisie et ne doivent pas l'écraser.
  const urlKey = serializeArchiveFilters(urlFilters);
  const [seenKey, setSeenKey] = useState(urlKey);
  const [written, setWritten] = useState<string[]>([]);
  if (urlKey !== seenKey) {
    setSeenKey(urlKey);
    if (urlKey === serializeArchiveFilters(filters)) setWritten([]);
    else if (!written.includes(urlKey)) setFilters(urlFilters);
  }

  const apply = (next: ArchiveFilters) => {
    setFilters(next);
    const query = serializeArchiveFilters(next);
    setWritten((w) => [...w.slice(-30), query]);
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", url);
  };
  const set = (patch: Partial<ArchiveFilters>) => apply({ ...filters, ...patch });

  const results = useMemo(() => filterArchive(data.items, filters), [data.items, filters]);
  const groups = useMemo(() => groupByMonth(results), [results]);
  const active = hasActiveFilters(filters);
  const activeCount = [filters.emission, filters.intervenant, filters.theme].filter(Boolean).length;

  const label = (list: { slug: string; title?: string; name?: string }[], slug: string) =>
    list.find((x) => x.slug === slug)?.title ?? list.find((x) => x.slug === slug)?.name ?? slug;

  const showEmission = (slug: string) => {
    apply({ ...EMPTY_FILTERS, tri: filters.tri, emission: slug });
    resultsRef.current?.scrollIntoView({ block: "start" });
    resultsRef.current?.focus({ preventScroll: true });
  };

  if (data.items.length === 0) {
    return (
      <>
        <EmptyState
          icon="archive"
          title={emptyText}
          action={
            <Link
              href="/emissions"
              className="inline-flex items-center gap-2 rounded-full border border-brand-blue/20 px-5 py-2.5 text-sm font-semibold text-brand-blue hover:bg-brand-blue/5"
            >
              Découvrir nos émissions
              <Icon name="arrowRight" className="size-4" />
            </Link>
          }
        />
        <ByEmission data={data} onShow={showEmission} />
      </>
    );
  }

  const selectClass =
    "w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2.5 text-sm text-brand-ink focus-visible:outline-2 focus-visible:outline-brand-frame";

  return (
    <>
      <div className="rounded-2xl border border-brand-blue/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex gap-3">
          <label htmlFor={`${ids}-q`} className="sr-only">
            Rechercher un enregistrement
          </label>
          <div className="relative flex-1">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-brand-ink/45">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" strokeLinecap="round" />
            </svg>
            <input
              id={`${ids}-q`}
              type="search"
              value={filters.q}
              maxLength={100}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Titre, mot-clé, intervenant…"
              className="w-full rounded-xl border border-brand-blue/15 py-2.5 pl-10 pr-3 text-sm text-brand-ink placeholder:text-brand-ink/45 focus-visible:outline-2 focus-visible:outline-brand-frame"
            />
          </div>
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            aria-controls={`${ids}-panel`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-brand-blue/15 px-3 text-sm font-semibold text-brand-blue md:hidden"
          >
            Filtres{activeCount > 0 && <span className="rounded-full bg-brand-blue px-1.5 text-xs text-white">{activeCount}</span>}
          </button>
        </div>

        <div
          id={`${ids}-panel`}
          className={`${panelOpen ? "grid" : "hidden"} mt-3 gap-3 sm:grid-cols-2 md:grid ${data.topics.length > 0 ? "md:grid-cols-4" : "md:grid-cols-3"}`}
        >
          <Field id={`${ids}-emission`} label="Émission">
            <select id={`${ids}-emission`} value={filters.emission} onChange={(e) => set({ emission: e.target.value })} className={selectClass}>
              <option value="">Toutes les émissions</option>
              {data.emissions.map((e) => (
                <option key={e.slug} value={e.slug}>{e.title}</option>
              ))}
            </select>
          </Field>
          <Field id={`${ids}-intervenant`} label="Intervenant">
            <select id={`${ids}-intervenant`} value={filters.intervenant} onChange={(e) => set({ intervenant: e.target.value })} className={selectClass}>
              <option value="">Tous les intervenants</option>
              {data.participants.map((p) => (
                <option key={p.slug} value={p.slug}>{p.name}</option>
              ))}
            </select>
          </Field>
          {data.topics.length > 0 && (
            <Field id={`${ids}-theme`} label="Thème">
              <select id={`${ids}-theme`} value={filters.theme} onChange={(e) => set({ theme: e.target.value })} className={selectClass}>
                <option value="">Tous les thèmes</option>
                {data.topics.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
          )}
          <Field id={`${ids}-tri`} label="Ordre">
            <select id={`${ids}-tri`} value={filters.tri} onChange={(e) => set({ tri: e.target.value === "ancien" ? "ancien" : "recent" })} className={selectClass}>
              <option value="recent">Plus récents d’abord</option>
              <option value="ancien">Plus anciens d’abord</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <h2 ref={resultsRef} tabIndex={-1} id="resultats" className="scroll-mt-24 text-sm font-semibold text-brand-ink/80 focus:outline-none">
          <span aria-live="polite">
            {results.length === 0
              ? "Aucun enregistrement"
              : `${results.length} enregistrement${results.length > 1 ? "s" : ""}`}
          </span>
        </h2>
        {filters.emission && <Chip onRemove={() => set({ emission: "" })}>{label(data.emissions, filters.emission)}</Chip>}
        {filters.intervenant && <Chip onRemove={() => set({ intervenant: "" })}>{label(data.participants, filters.intervenant)}</Chip>}
        {filters.theme && <Chip onRemove={() => set({ theme: "" })}>{filters.theme}</Chip>}
        {filters.q.trim() && <Chip onRemove={() => set({ q: "" })}>{`« ${filters.q.trim()} »`}</Chip>}
        {active && (
          <button type="button" onClick={() => apply({ ...EMPTY_FILTERS, tri: filters.tri })} className="text-sm font-semibold text-brand-blue underline-offset-4 hover:underline">
            Tout effacer
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon="archive"
          title="Aucun enregistrement ne correspond à votre recherche"
          className="mt-4"
          action={
            <button
              type="button"
              onClick={() => apply({ ...EMPTY_FILTERS, tri: filters.tri })}
              className="rounded-full border border-brand-blue/20 px-5 py-2.5 text-sm font-semibold text-brand-blue hover:bg-brand-blue/5"
            >
              Effacer la recherche et les filtres
            </button>
          }
        >
          Essayez un autre mot-clé, ou élargissez les filtres.
        </EmptyState>
      ) : (
        <div className="mt-4 space-y-8">
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`${ids}-${group.key}`}>
              <h3 id={`${ids}-${group.key}`} className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-green">
                {group.label}
              </h3>
              <ul className="grid gap-4">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <RecordingCard item={item} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <ByEmission data={data} onShow={showEmission} />
    </>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-brand-ink/70">
        {label}
      </label>
      {children}
    </div>
  );
}

function Chip({ children, onRemove }: { children: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-blue/5 py-1 pl-3 pr-1 text-sm text-brand-blue">
      {children}
      <button type="button" onClick={onRemove} aria-label={`Retirer le filtre : ${children}`} className="rounded-full p-0.5 hover:bg-brand-blue/10">
        <Icon name="close" className="size-3.5" />
      </button>
    </span>
  );
}

/** Accès par émission : nombres réels d'enregistrements publiés, liens vers l'émission. */
function ByEmission({ data, onShow }: { data: ArchiveData; onShow: (slug: string) => void }) {
  if (data.emissions.length === 0) return null;
  return (
    <section aria-labelledby="par-emission" className="mt-14">
      <h2 id="par-emission" className="text-2xl font-bold tracking-tight text-brand-blue">
        Parcourir par émission
      </h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.emissions.map((emission) => (
          <li key={emission.slug} className="flex flex-col rounded-2xl border border-brand-blue/10 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-blue/[0.07] via-white to-brand-green/[0.07] p-1.5">
                {emission.cover?.width && emission.cover.height ? (
                  <Image
                    src={emission.cover.src}
                    unoptimized
                    alt=""
                    width={emission.cover.width}
                    height={emission.cover.height}
                    className="h-auto max-h-full w-auto max-w-full rounded"
                  />
                ) : (
                  <Icon name="mic" className="size-6 text-brand-blue" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-brand-blue">{emission.title}</p>
                <p className="text-sm text-brand-ink/65">
                  {emission.count === 0
                    ? "Aucun enregistrement publié"
                    : `${emission.count} enregistrement${emission.count > 1 ? "s" : ""}`}
                </p>
              </div>
            </div>
            {emission.lineup.length > 0 && (
              <p className="mt-3 text-sm text-brand-ink/70">
                {emission.lineup.map((l) => `${l.name} (${l.role})`).join(" · ")}
              </p>
            )}
            <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-4 text-sm font-semibold">
              <Link href={`/emissions/${emission.slug}`} className="inline-flex items-center gap-1.5 text-brand-blue hover:underline">
                Voir l’émission
                <Icon name="arrowRight" className="size-4" />
              </Link>
              {emission.count > 0 && (
                <button type="button" onClick={() => onShow(emission.slug)} className="text-brand-green hover:underline">
                  Ses archives
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
