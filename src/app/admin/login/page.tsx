import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { LoginForm } from "@/components/admin/AccountForms";
import { AuthFrame } from "@/components/admin/AuthFrame";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <AuthFrame title="Connexion">
      <LoginForm />
      <p className="mt-6 text-sm leading-relaxed text-slate-600">
        Mot de passe oublié ? Demandez à un administrateur de la radio un lien de réinitialisation, valable 24 heures.
      </p>
    </AuthFrame>
  );
}
