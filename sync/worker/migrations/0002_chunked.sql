-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Additive, preserving every legacy envelope and revision.
ALTER TABLE channels ADD COLUMN kind TEXT NOT NULL DEFAULT 'legacy' CHECK(kind IN ('legacy','pending','chunked'));
ALTER TABLE channels ADD COLUMN generation TEXT;
ALTER TABLE channels ADD COLUMN manifest TEXT;
ALTER TABLE channels ADD COLUMN backup_bytes INTEGER NOT NULL DEFAULT 0 CHECK(backup_bytes BETWEEN 0 AND 5242880);
CREATE TABLE sync_uploads (
 channel TEXT PRIMARY KEY REFERENCES channels(id) ON DELETE CASCADE,
 generation TEXT NOT NULL CHECK(length(generation)=32),
 lease TEXT NOT NULL CHECK(length(lease)=66),
 base_etag TEXT NOT NULL CHECK(length(base_etag)=66),
 manifest TEXT NOT NULL CHECK(length(manifest)<=4096),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 5242880),
 ciphertext_bytes INTEGER NOT NULL CHECK(ciphertext_bytes BETWEEN 24 AND 5242880),
 parts INTEGER NOT NULL CHECK(parts BETWEEN 1 AND 20),
 expires INTEGER NOT NULL
) STRICT;
CREATE INDEX sync_upload_expiry ON sync_uploads(expires);
CREATE TABLE sync_chunks (
 channel TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
 generation TEXT NOT NULL CHECK(length(generation)=32),
 ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 0 AND 19),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 4 AND 262144),
 data TEXT NOT NULL CHECK(length(data)=bytes),
 PRIMARY KEY(channel,generation,ordinal)
) STRICT;
CREATE TABLE sync_storage (
 id INTEGER PRIMARY KEY CHECK(id=1),
 committed INTEGER NOT NULL CHECK(committed>=0),
 reserved INTEGER NOT NULL CHECK(reserved>=0),
 CHECK(committed+reserved<=419430400)
) STRICT;
INSERT INTO sync_storage SELECT 1,COALESCE(SUM(length(CAST(payload AS BLOB))),0),0 FROM channels;
CREATE TRIGGER sync_channel_insert AFTER INSERT ON channels BEGIN
 UPDATE sync_storage SET committed=committed+length(CAST(NEW.payload AS BLOB))+NEW.backup_bytes WHERE id=1;
END;
CREATE TRIGGER sync_stage_add AFTER INSERT ON sync_uploads BEGIN
 UPDATE sync_storage SET reserved=reserved+NEW.bytes WHERE id=1;
END;
CREATE TRIGGER sync_stage_drop AFTER DELETE ON sync_uploads BEGIN
 UPDATE sync_storage SET reserved=reserved-OLD.bytes WHERE id=1;
 DELETE FROM sync_chunks WHERE channel=OLD.channel AND generation=OLD.generation
  AND NOT EXISTS(SELECT 1 FROM channels WHERE id=OLD.channel AND kind='chunked' AND generation=OLD.generation);
 DELETE FROM channels WHERE id=OLD.channel AND kind='pending' AND etag=OLD.base_etag;
END;
CREATE TRIGGER sync_channel_change AFTER UPDATE OF payload,backup_bytes,generation,kind ON channels BEGIN
 DELETE FROM sync_uploads WHERE channel=NEW.id AND ((generation=NEW.generation AND NEW.kind='chunked') OR base_etag<>NEW.etag);
 DELETE FROM sync_chunks WHERE channel=NEW.id AND generation=OLD.generation AND OLD.kind='chunked' AND OLD.generation IS NOT NEW.generation;
 UPDATE sync_storage SET committed=committed-length(CAST(OLD.payload AS BLOB))-OLD.backup_bytes+length(CAST(NEW.payload AS BLOB))+NEW.backup_bytes WHERE id=1;
END;
CREATE TRIGGER sync_channel_delete AFTER DELETE ON channels BEGIN
 UPDATE sync_storage SET committed=committed-length(CAST(OLD.payload AS BLOB))-OLD.backup_bytes WHERE id=1;
END;
