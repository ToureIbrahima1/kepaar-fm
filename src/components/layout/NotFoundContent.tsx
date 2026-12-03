import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";

export function NotFoundContent() {
  return (
    <Container className="flex flex-col items-center py-24 text-center sm:py-32">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-green">Erreur 404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-brand-blue sm:text-4xl">
        Page introuvable
      </h1>
      <p className="mt-4 max-w-md text-brand-ink/70">
        La page demandée n’existe pas ou n’est plus disponible.
      </p>
      <ButtonLink href="/" variant="primary" className="mt-8">
        Retour à l’accueil
      </ButtonLink>
    </Container>
  );
}
