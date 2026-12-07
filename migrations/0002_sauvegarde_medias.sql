-- Suivi de la sauvegarde de chaque fichier téléversé (renseigné par le service de
-- sauvegarde, services/sauvegarde). Aucune donnée existante n'est modifiée.
ALTER TABLE media ADD COLUMN sha256 TEXT;            -- empreinte de l'original (calculée à la première copie)
ALTER TABLE media ADD COLUMN backup_state TEXT NOT NULL DEFAULT 'a_sauvegarder'
  CHECK (backup_state IN ('a_sauvegarder', 'verifie', 'echec'));
ALTER TABLE media ADD COLUMN backup_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE media ADD COLUMN backup_error TEXT;
ALTER TABLE media ADD COLUMN backed_up_at TEXT;      -- dernière copie vérifiée
ALTER TABLE media ADD COLUMN b2_sha256 TEXT;         -- empreinte relue dans B2
ALTER TABLE media ADD COLUMN verified_at TEXT;       -- dernière relecture complète de la copie B2
CREATE INDEX media_backup_state ON media (backup_state);
