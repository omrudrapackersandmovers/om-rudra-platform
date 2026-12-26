-- Device opt-in only. No historical enquiries are backfilled or announced.
CREATE TABLE push_subscriptions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
 endpoint TEXT NOT NULL UNIQUE,
 p256dh TEXT NOT NULL,
 auth TEXT NOT NULL,
 wants_leads INTEGER NOT NULL DEFAULT 1 CHECK(wants_leads IN (0,1)),
 wants_support INTEGER NOT NULL DEFAULT 1 CHECK(wants_support IN (0,1)),
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 last_seen INTEGER NOT NULL DEFAULT (unixepoch()),
 expires_at INTEGER NOT NULL
);
CREATE INDEX push_devices_owner ON push_subscriptions(admin_id,expires_at);
CREATE TABLE push_outbox (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 subscription_id INTEGER NOT NULL REFERENCES push_subscriptions(id) ON DELETE CASCADE,
 event_key TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('lead','support','test')),
 entity_id INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','accepted','failed')),
 attempts INTEGER NOT NULL DEFAULT 0,
 next_attempt INTEGER NOT NULL DEFAULT (unixepoch()),
 lease_token TEXT,
 lease_until INTEGER,
 last_error TEXT,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 accepted_at INTEGER,
 UNIQUE(subscription_id,event_key)
);
CREATE INDEX push_outbox_due ON push_outbox(status,next_attempt);
CREATE TRIGGER push_enquiry_created AFTER INSERT ON leads
WHEN NEW.support_source<>'sample'
BEGIN
 INSERT INTO push_outbox(subscription_id,event_key,kind,entity_id)
 SELECT id,'enquiry:'||NEW.id,CASE WHEN NEW.move_type='Contact enquiry' THEN 'support' ELSE 'lead' END,NEW.id
 FROM push_subscriptions WHERE expires_at>unixepoch()
 AND ((NEW.move_type='Contact enquiry' AND wants_support=1) OR (NEW.move_type<>'Contact enquiry' AND wants_leads=1));
END;
