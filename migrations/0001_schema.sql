-- Kepaar FM — schéma de la base D1 (contenus, comptes, journal).
--
-- Brouillon / publié : chaque contenu garde DEUX versions JSON.
--   published : version visible du public (NULL = jamais publiée ou dépubliée) ;
--   draft     : modifications en préparation (NULL = aucune modification en attente).
-- Une modification d'un contenu publié est donc préparée dans `draft` sans changer
-- ce que voit le public, jusqu'à la publication.

CREATE TABLE entries (
  type TEXT NOT NULL CHECK (type IN ('emission', 'intervenant', 'enregistrement')),
  id TEXT NOT NULL,
  slug TEXT NOT NULL,              -- adresse publique, fixée à la création
  published TEXT,                  -- JSON de la version publiée
  draft TEXT,                      -- JSON du brouillon en cours
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  published_at TEXT,
  published_by TEXT,
  PRIMARY KEY (type, id),
  UNIQUE (type, slug)
);
CREATE INDEX entries_published ON entries (type) WHERE published IS NOT NULL;

-- Contenus uniques : textes du site, coordonnées, rubrique « Soutenir ».
CREATE TABLE settings (
  key TEXT PRIMARY KEY CHECK (key IN ('textes', 'contact', 'soutien')),
  published TEXT,
  draft TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  published_at TEXT,
  published_by TEXT
);

-- Fichiers téléversés (stockés dans R2).
CREATE TABLE media (
  key TEXT PRIMARY KEY,            -- ex. audio/<uuid>.mp3, images/<uuid>.jpg
  kind TEXT NOT NULL CHECK (kind IN ('audio', 'image')),
  filename TEXT NOT NULL,          -- nom d'origine (affichage dans l'administration seulement)
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  uploaded_by TEXT,
  uploaded_at TEXT NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('administrateur', 'editeur', 'contributeur', 'soutien', 'contacts')),
  password_hash TEXT,              -- NULL tant que la personne n'a pas choisi son mot de passe
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  created_by TEXT,
  last_login_at TEXT,
  password_changed_at TEXT
);

-- Sessions : seul le SHA-256 du jeton est stocké (le jeton brut reste dans le cookie).
CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

-- Liens à usage unique : invitation (premier mot de passe) et réinitialisation.
CREATE TABLE account_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('invitation', 'reinitialisation')),
  created_at INTEGER NOT NULL,
  created_by TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

-- Protection contre les tentatives répétées de connexion (par adresse e-mail et par adresse IP).
CREATE TABLE login_throttle (
  key TEXT PRIMARY KEY,
  failures INTEGER NOT NULL,
  window_start INTEGER NOT NULL,
  locked_until INTEGER
);

-- Journal des opérations : qui a fait quoi, et quand (y compris les refus).
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  user_id TEXT,
  user_label TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  summary TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok', 'refuse', 'echec'))
);
CREATE INDEX audit_log_at ON audit_log (at);

-- État des sauvegardes, renseigné par le futur service de sauvegarde (vide tant qu'il n'existe pas).
CREATE TABLE backup_status (
  target TEXT PRIMARY KEY,         -- ex. 'base', 'audio'
  last_success_at TEXT,
  last_attempt_at TEXT,
  last_error TEXT,
  details TEXT
);

-- Marqueurs internes (ex. contenu initial déjà inséré).
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
