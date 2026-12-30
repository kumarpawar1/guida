-- SPDX-License-Identifier: AGPL-3.0-or-later
-- 768 KiB per encrypted envelope, at most 500 channels per database.
CREATE TABLE channels (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=32),
 token_hash TEXT NOT NULL CHECK(length(token_hash)=64),
 payload TEXT NOT NULL CHECK(length(CAST(payload AS BLOB))<=786432),
 revision INTEGER NOT NULL CHECK(revision>=1),
 etag TEXT NOT NULL CHECK(length(etag)=66),
 updated INTEGER NOT NULL
) STRICT;
CREATE TABLE occupancy (
 id INTEGER PRIMARY KEY CHECK(id=1),
 channels INTEGER NOT NULL CHECK(channels BETWEEN 0 AND 500)
) STRICT;
INSERT INTO occupancy VALUES (1,0);
CREATE TRIGGER reserve_channel AFTER INSERT ON channels BEGIN
 UPDATE occupancy SET channels=channels+1 WHERE id=1;
END;
CREATE TRIGGER release_channel AFTER DELETE ON channels BEGIN
 UPDATE occupancy SET channels=channels-1 WHERE id=1;
END;
