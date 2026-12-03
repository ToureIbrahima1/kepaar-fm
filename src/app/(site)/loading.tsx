/** Affiché pendant le chargement d'une page (navigation vers un contenu non encore prêt). */
export default function Loading() {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 py-32">
      <span
        aria-hidden="true"
        className="size-10 animate-spin rounded-full border-4 border-brand-blue/15 border-t-brand-blue motion-reduce:animate-none"
      />
      <span className="text-sm text-brand-ink/70">Chargement…</span>
    </div>
  );
}
