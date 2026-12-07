import type { Metadata } from "next";
import Link from "next/link";
import { findValidToken } from "@/lib/admin/users";
import { SetPasswordForm } from "@/components/admin/AccountForms";
import { AuthFrame } from "@/components/admin/AuthFrame";
import { Notice } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Choisir un mot de passe", referrer: "no-referrer" };

/** Lien à usage unique (invitation ou réinitialisation) : la personne choisit elle-même son mot de passe. */
export default async function SetPasswordPage({ params }: PageProps<"/admin/reinitialisation/[jeton]">) {
  const { jeton } = await params;
  const found = await findValidToken(jeton);
  if (!found) {
    return (
      <AuthFrame title="Lien non valable">
        <Notice tone="warning">Ce lien a déjà été utilisé ou a expiré. Demandez un nouveau lien à un administrateur de la radio.</Notice>
        <Link href="/admin/login" className="mt-6 inline-block text-sm font-semibold text-brand-blue hover:underline">Aller à la connexion</Link>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={found.purpose === "invitation" ? "Bienvenue" : "Nouveau mot de passe"}>
      <p className="mb-6 text-sm leading-relaxed text-slate-700">
        {found.purpose === "invitation" ? "Choisissez le mot de passe de votre compte" : "Choisissez un nouveau mot de passe pour le compte"}{" "}
        <strong>{found.user.email}</strong>.
      </p>
      <SetPasswordForm token={jeton} />
    </AuthFrame>
  );
}
