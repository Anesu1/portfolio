-- The private office. One owner, versioned records and a history nothing can rewrite.
CREATE TABLE owner (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  totp TEXT,
  totp_step INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE sessions (token TEXT PRIMARY KEY, created INTEGER NOT NULL, seen INTEGER NOT NULL, device TEXT NOT NULL DEFAULT '');
CREATE TABLE attempts (ip TEXT PRIMARY KEY, count INTEGER NOT NULL, since INTEGER NOT NULL);
CREATE TABLE events (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, kind TEXT NOT NULL, device TEXT NOT NULL DEFAULT '');

CREATE TABLE records (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  version INTEGER NOT NULL,
  data TEXT NOT NULL,
  voided INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (collection, id)
) WITHOUT ROWID;

CREATE TABLE history (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  voided INTEGER NOT NULL,
  data TEXT NOT NULL,
  reason TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX history_record ON history (collection, record_id);

CREATE TRIGGER record_added AFTER INSERT ON records BEGIN
  INSERT INTO history (collection, record_id, version, voided, data, reason, at) VALUES (NEW.collection, NEW.id, NEW.version, NEW.voided, NEW.data, NEW.reason, NEW.updated_at);
END;
CREATE TRIGGER record_changed AFTER UPDATE ON records BEGIN
  INSERT INTO history (collection, record_id, version, voided, data, reason, at) VALUES (NEW.collection, NEW.id, NEW.version, NEW.voided, NEW.data, NEW.reason, NEW.updated_at);
END;
-- Each change has to build on the version it was made from.
CREATE TRIGGER record_conflict BEFORE UPDATE ON records WHEN NEW.version <> OLD.version + 1 BEGIN SELECT RAISE(ABORT, 'version conflict'); END;
CREATE TRIGGER record_kept BEFORE DELETE ON records BEGIN SELECT RAISE(ABORT, 'records are voided, not deleted'); END;
CREATE TRIGGER history_fixed BEFORE UPDATE ON history BEGIN SELECT RAISE(ABORT, 'history is permanent'); END;
CREATE TRIGGER history_kept BEFORE DELETE ON history BEGIN SELECT RAISE(ABORT, 'history is permanent'); END;
