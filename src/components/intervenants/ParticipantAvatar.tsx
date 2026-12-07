import type { Participant } from "@/lib/domain/types";
import { MediaImage } from "@/components/ui/MediaImage";

/** Initiales du nom (sans le titre) : « Prénom Nom » → « PN ». */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => w.charAt(0).toLocaleUpperCase("fr")).join("");
}

type ParticipantAvatarProps = {
  participant: Pick<Participant, "name" | "photo">;
  sizes: string;
  className?: string;
  textClassName?: string;
};

/**
 * Photo du participant, ou ses initiales aux couleurs de la radio tant
 * qu'aucune photo individuelle n'a été fournie (aucun visage n'est extrait
 * des affiches d'émission).
 */
export function ParticipantAvatar({
  participant,
  sizes,
  className = "",
  textClassName = "text-xl",
}: ParticipantAvatarProps) {
  if (participant.photo) {
    return <MediaImage image={participant.photo} fallbackIcon="users" sizes={sizes} className={`rounded-full ${className}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-blue to-brand-frame font-semibold tracking-wide text-white ${className} ${textClassName}`}
    >
      {initials(participant.name)}
    </span>
  );
}
