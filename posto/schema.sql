CREATE TABLE IF NOT EXISTS team(
 id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, kind TEXT NOT NULL, steps INTEGER NOT NULL,
 fields TEXT NOT NULL, printer TEXT NOT NULL DEFAULT '', dpi INTEGER NOT NULL DEFAULT 203
);
CREATE TABLE IF NOT EXISTS person(
 id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL UNIQUE,
 salt TEXT NOT NULL, digest TEXT NOT NULL, admin INTEGER NOT NULL, active INTEGER NOT NULL,
 temporary INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS grant_task(
 person INTEGER REFERENCES person, team INTEGER REFERENCES team, task TEXT,
 PRIMARY KEY(person,team,task)
);
CREATE TABLE IF NOT EXISTS item(
 id INTEGER PRIMARY KEY, team INTEGER NOT NULL REFERENCES team, ref TEXT NOT NULL COLLATE NOCASE,
 revision INTEGER NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL, changed TEXT NOT NULL,
 UNIQUE(team,ref)
);
CREATE TABLE IF NOT EXISTS edition(
 item INTEGER REFERENCES item, revision INTEGER NOT NULL, template TEXT NOT NULL, model TEXT NOT NULL, dpi INTEGER NOT NULL,
 contents TEXT NOT NULL, author INTEGER NOT NULL REFERENCES person, prepared TEXT NOT NULL,
 reviewer INTEGER REFERENCES person, released TEXT, reason TEXT NOT NULL,
 PRIMARY KEY(item,revision)
);
CREATE TABLE IF NOT EXISTS job(
 id INTEGER PRIMARY KEY AUTOINCREMENT, request TEXT NOT NULL UNIQUE, item INTEGER NOT NULL,
 revision INTEGER NOT NULL, operator INTEGER NOT NULL REFERENCES person, started TEXT NOT NULL,
 printer TEXT NOT NULL, dpi INTEGER NOT NULL, copies INTEGER NOT NULL, reason TEXT NOT NULL,
 result TEXT NOT NULL DEFAULT 'reserved', counted INTEGER, checked TEXT, checker INTEGER REFERENCES person,
 FOREIGN KEY(item,revision) REFERENCES edition
);
CREATE UNIQUE INDEX IF NOT EXISTS open_job ON job(item) WHERE checked IS NULL;
CREATE TABLE IF NOT EXISTS event(
 id INTEGER PRIMARY KEY, stamp TEXT NOT NULL, station TEXT NOT NULL,
 actor INTEGER REFERENCES person, action TEXT NOT NULL, team INTEGER REFERENCES team,
 item INTEGER REFERENCES item, revision INTEGER, info TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS immutable_event BEFORE UPDATE ON event BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER IF NOT EXISTS keep_event BEFORE DELETE ON event BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER IF NOT EXISTS keep_edition BEFORE UPDATE ON edition
 WHEN old.released IS NOT NULL OR new.released IS NULL OR new.reviewer IS NULL
 OR old.contents<>new.contents OR old.author<>new.author OR old.model<>new.model
 OR old.dpi<>new.dpi OR old.item<>new.item OR old.revision<>new.revision OR old.template<>new.template
 OR old.reason<>new.reason OR old.prepared<>new.prepared
 BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER IF NOT EXISTS keep_person BEFORE UPDATE OF login,name ON person BEGIN SELECT RAISE(ABORT,'immutable'); END;
PRAGMA user_version=5;
