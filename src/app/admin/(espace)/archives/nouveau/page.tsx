import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { can } from "@/lib/admin/permissions";
import { recordingOptions } from "@/lib/admin/recording-options";
import { RecordingForm } from "@/components/admin/EntryForms";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nouvel enregistrement" };

export default async function NewRecordingPage() {
  const { user, allowed } = await userWith("enregistrement", "brouillon");
  if (!allowed) return <Denied />;
  const options = await recordingOptions();
  return (
    <>
      <PageTitle title="Nouvel enregistrement" description="Importez le fichier audio, puis complétez les informations. La durée est lue dans le fichier lui-même." />
      {options.emissions.length === 0 ? (
        <Notice tone="warning">Créez d’abord une émission : chaque enregistrement est rattaché à une émission.</Notice>
      ) : (
        <Card>
          <RecordingForm {...options} canPublish={can(user.role, "enregistrement", "publier")} />
        </Card>
      )}
    </>
  );
}
