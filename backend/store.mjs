import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function openStore(path = 'data/rawcraft.sqlite') {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS players (
      uuid TEXT PRIMARY KEY, nickname TEXT NOT NULL, rank TEXT NOT NULL,
      balance INTEGER NOT NULL, play_seconds INTEGER NOT NULL DEFAULT 0,
      kills INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS challenges (
      token_hash TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, nickname TEXT NOT NULL,
      expires_at INTEGER NOT NULL, uuid TEXT, FOREIGN KEY(uuid) REFERENCES players(uuid)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, uuid TEXT NOT NULL, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL,
      FOREIGN KEY(uuid) REFERENCES players(uuid)
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, uuid TEXT NOT NULL, request_key TEXT NOT NULL,
      amount INTEGER NOT NULL, items TEXT NOT NULL, status TEXT NOT NULL,
      transaction_id TEXT UNIQUE, payment_url TEXT, created_at INTEGER NOT NULL,
      paid_at INTEGER, fulfilled_at INTEGER, receipt TEXT,
      UNIQUE(uuid, request_key), FOREIGN KEY(uuid) REFERENCES players(uuid)
    );
    CREATE TABLE IF NOT EXISTS service_state (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS core_accounts (
      account_id TEXT PRIMARY KEY, uuid TEXT NOT NULL, nickname TEXT NOT NULL,
      rank TEXT NOT NULL, balance INTEGER NOT NULL, money INTEGER NOT NULL,
      play_seconds INTEGER NOT NULL, updated_at INTEGER NOT NULL, retired_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS core_sessions (
      token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id)
    );
    CREATE TABLE IF NOT EXISTS core_skins (
      account_id TEXT PRIMARY KEY, texture TEXT NOT NULL, model TEXT NOT NULL, updated_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id)
    );
    CREATE TABLE IF NOT EXISTS core_rawcoins (
      account_id TEXT PRIMARY KEY, balance INTEGER NOT NULL, days TEXT NOT NULL, history TEXT NOT NULL, updated_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS core_spending_positions (
      account_id TEXT PRIMARY KEY, place INTEGER, observed_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS news_likes (
      post_id TEXT NOT NULL, account_id TEXT NOT NULL, created_at INTEGER NOT NULL,
      PRIMARY KEY(post_id,account_id), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS news_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, post_id TEXT NOT NULL, account_id TEXT NOT NULL,
      nickname TEXT NOT NULL, content TEXT NOT NULL, request_key TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'visible' CHECK(status IN ('visible','hidden','deleted')),
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      UNIQUE(account_id,request_key), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS news_comment_page ON news_comments(post_id,status,id DESC);
    CREATE INDEX IF NOT EXISTS news_comment_author ON news_comments(account_id,created_at DESC);
    CREATE TABLE IF NOT EXISTS notification_publications (
      post_id TEXT PRIMARY KEY, published_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS account_notification_reads (
      account_id TEXT NOT NULL, notification_key TEXT NOT NULL, read_at INTEGER NOT NULL,
      PRIMARY KEY(account_id,notification_key),
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account_notification_dismissals (
      account_id TEXT NOT NULL, notification_key TEXT NOT NULL, deleted_at INTEGER NOT NULL,
      PRIMARY KEY(account_id,notification_key), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account_event_reminders (
      account_id TEXT NOT NULL, event_key TEXT NOT NULL, event_id TEXT NOT NULL, event_type TEXT NOT NULL,
      title TEXT NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, seasonal INTEGER NOT NULL,
      created_at INTEGER NOT NULL, notified_at INTEGER,
      PRIMARY KEY(account_id,event_key), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS event_reminder_pending ON account_event_reminders(notified_at,ends_at);
    CREATE TABLE IF NOT EXISTS account_event_notifications (
      account_id TEXT NOT NULL, notification_key TEXT NOT NULL, event_id TEXT NOT NULL, title TEXT NOT NULL,
      starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, created_at INTEGER NOT NULL,
      PRIMARY KEY(account_id,notification_key), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS core_login_contexts (
      token_hash TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS core_account_owners (
      account_id TEXT PRIMARY KEY, discord_id TEXT NOT NULL, verified_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES core_accounts(account_id)
    );
    CREATE TABLE IF NOT EXISTS core_discord_states (
      state_hash TEXT PRIMARY KEY, browser_hash TEXT NOT NULL, verifier TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS core_discord_proofs (
      token_hash TEXT PRIMARY KEY, discord_id TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS core_topup_orders (
      id TEXT PRIMARY KEY, account_id TEXT NOT NULL, uuid TEXT NOT NULL, nickname TEXT NOT NULL,
      request_key TEXT NOT NULL, amount INTEGER NOT NULL, bonus INTEGER NOT NULL, total INTEGER NOT NULL,
      status TEXT NOT NULL, transaction_id TEXT UNIQUE, payment_url TEXT, created_at INTEGER NOT NULL,
      paid_at INTEGER, fulfilled_at INTEGER, receipt TEXT, test_mode INTEGER NOT NULL CHECK(test_mode IN (0,1)),
      attempts INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0,
      UNIQUE(account_id,request_key)
    );
    CREATE TABLE IF NOT EXISTS core_topup_consents (
      order_id TEXT PRIMARY KEY, document_version TEXT NOT NULL, accepted_at INTEGER NOT NULL,
      documents_copy TEXT NOT NULL, immediate_copy TEXT NOT NULL, terms_text TEXT NOT NULL, privacy_text TEXT NOT NULL,
      FOREIGN KEY(order_id) REFERENCES core_topup_orders(id)
    );
    CREATE INDEX IF NOT EXISTS core_topup_status ON core_topup_orders(status,retry_at);
    CREATE INDEX IF NOT EXISTS core_topup_history ON core_topup_orders(account_id,created_at DESC,id DESC);
    CREATE TABLE IF NOT EXISTS order_list_removals (
      order_id TEXT PRIMARY KEY, removed_at INTEGER NOT NULL, actor TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_consents (
      order_id TEXT PRIMARY KEY, document_version TEXT NOT NULL, accepted_at INTEGER NOT NULL,
      documents_accepted INTEGER NOT NULL, immediate_requested INTEGER NOT NULL,
      documents_copy TEXT NOT NULL, immediate_copy TEXT NOT NULL,
      terms_text TEXT NOT NULL, privacy_text TEXT NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id)
    );
    CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS order_status ON orders(status, created_at);
    CREATE INDEX IF NOT EXISTS order_history ON orders(uuid,created_at DESC,id DESC);
  `);
  try {
    migratePaymentModes(db);
    migratePaymentOwners(db);
    migrateAccountArchive(db);
    db.exec(`    CREATE TABLE IF NOT EXISTS guest_checkout_sessions (
      token_hash TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS guest_checkout_orders (
      order_id TEXT PRIMARY KEY, visitor_hash TEXT NOT NULL, request_key TEXT NOT NULL,
      fingerprint TEXT NOT NULL, created_at INTEGER NOT NULL,
      UNIQUE(visitor_hash,request_key),
      FOREIGN KEY(order_id) REFERENCES core_topup_orders(id)
    );
`);
    transaction(db,()=>{
      for(const [table,owner,index] of [['core_sessions','account_id','core_session_account'],['sessions','uuid','session_player']]){
        if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='index' AND name=?").get(index))continue;
        db.exec(`DELETE FROM ${table} WHERE rowid IN (SELECT rowid FROM (SELECT rowid,ROW_NUMBER() OVER(PARTITION BY ${owner} ORDER BY expires_at DESC,rowid DESC) AS position FROM ${table}) WHERE position>1);
          CREATE UNIQUE INDEX ${index} ON ${table}(${owner});`);
      }
    });
  } catch(error) { db.close(); throw error; }
  return db;
}

// Profil jest odtwarzalnym cache Core. Potwierdzenia platnosci zachowuja jego
// niezmienny account_id nawet po skasowaniu konta; UUID nie przenosi historii.
function migratePaymentOwners(db) {
  if(!db.prepare('PRAGMA foreign_key_list(core_topup_orders)').all().some(key=>key.table==='core_accounts'))return;
  db.exec('PRAGMA foreign_keys=OFF');
  try {
    transaction(db,()=>{
      db.exec(`CREATE TABLE core_topup_orders_owners (
        id TEXT PRIMARY KEY, account_id TEXT NOT NULL, uuid TEXT NOT NULL, nickname TEXT NOT NULL,
        request_key TEXT NOT NULL, amount INTEGER NOT NULL, bonus INTEGER NOT NULL, total INTEGER NOT NULL,
        status TEXT NOT NULL, transaction_id TEXT UNIQUE, payment_url TEXT, created_at INTEGER NOT NULL,
        paid_at INTEGER, fulfilled_at INTEGER, receipt TEXT, test_mode INTEGER NOT NULL CHECK(test_mode IN (0,1)),
        attempts INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0,
        UNIQUE(account_id,request_key)
      );
      INSERT INTO core_topup_orders_owners SELECT id,account_id,uuid,nickname,request_key,amount,bonus,total,status,transaction_id,payment_url,created_at,paid_at,fulfilled_at,receipt,test_mode,attempts,retry_at FROM core_topup_orders;
      DROP TABLE core_topup_orders;
      ALTER TABLE core_topup_orders_owners RENAME TO core_topup_orders;
      CREATE INDEX core_topup_status ON core_topup_orders(status,retry_at);
      CREATE INDEX core_topup_history ON core_topup_orders(account_id,created_at DESC,id DESC);`);
      if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Migracja wlascicieli platnosci narusza powiazania danych.');
    });
  } finally { db.exec('PRAGMA foreign_keys=ON'); }
}

// Ponowna rejestracja w Core to nowe konto: stare rekordy finansowe zachowuja
// wlasciciela account_id. Tylko jedno niearchiwalne konto moze uzywac danego UUID.
function migrateAccountArchive(db){
  const migrated=db.prepare('PRAGMA table_info(core_accounts)').all().some(column=>column.name==='retired_at');
  if(!migrated){
    db.exec('PRAGMA foreign_keys=OFF');
    try{transaction(db,()=>{
      db.exec(`CREATE TABLE core_accounts_archive_schema (
        account_id TEXT PRIMARY KEY,uuid TEXT NOT NULL,nickname TEXT NOT NULL,
        rank TEXT NOT NULL,balance INTEGER NOT NULL,money INTEGER NOT NULL,
        play_seconds INTEGER NOT NULL,updated_at INTEGER NOT NULL,retired_at INTEGER);
        INSERT INTO core_accounts_archive_schema(account_id,uuid,nickname,rank,balance,money,play_seconds,updated_at)
          SELECT account_id,uuid,nickname,rank,balance,money,play_seconds,updated_at FROM core_accounts;
        DROP TABLE core_accounts;
        ALTER TABLE core_accounts_archive_schema RENAME TO core_accounts;`);
      if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Archiwizacja kont narusza powiazania danych.');
    });}finally{db.exec('PRAGMA foreign_keys=ON');}
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS core_account_active_uuid ON core_accounts(uuid) WHERE retired_at IS NULL');
}

// SQLite nie zmienia CHECK przez ALTER COLUMN. Przebudowa jest atomowa, a stare
// identyfikatory, zgody, FK i indeksy pozostaja zachowane. Bez kasowania historii.
function migratePaymentModes(db) {
  const schema=db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='core_topup_orders'").get()?.sql||'';
  if(!/CHECK\s*\(\s*test_mode\s*=\s*1\s*\)/i.test(schema))return;
  db.exec('PRAGMA foreign_keys=OFF');
  try {
    transaction(db,()=>{
      db.exec(`CREATE TABLE core_topup_orders_modes (
        id TEXT PRIMARY KEY, account_id TEXT NOT NULL, uuid TEXT NOT NULL, nickname TEXT NOT NULL,
        request_key TEXT NOT NULL, amount INTEGER NOT NULL, bonus INTEGER NOT NULL, total INTEGER NOT NULL,
        status TEXT NOT NULL, transaction_id TEXT UNIQUE, payment_url TEXT, created_at INTEGER NOT NULL,
        paid_at INTEGER, fulfilled_at INTEGER, receipt TEXT, test_mode INTEGER NOT NULL CHECK(test_mode IN (0,1)),
        attempts INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0,
        UNIQUE(account_id,request_key), FOREIGN KEY(account_id) REFERENCES core_accounts(account_id)
      );
      INSERT INTO core_topup_orders_modes SELECT id,account_id,uuid,nickname,request_key,amount,bonus,total,status,transaction_id,payment_url,created_at,paid_at,fulfilled_at,receipt,test_mode,attempts,retry_at FROM core_topup_orders;
      DROP TABLE core_topup_orders;
      ALTER TABLE core_topup_orders_modes RENAME TO core_topup_orders;
      CREATE INDEX core_topup_status ON core_topup_orders(status,retry_at);
      CREATE INDEX core_topup_history ON core_topup_orders(account_id,created_at DESC,id DESC);`);
      if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Migracja płatności narusza powiązania danych.');
    });
  } finally { db.exec('PRAGMA foreign_keys=ON'); }
}

export function transaction(db, callback) {
  db.exec('BEGIN IMMEDIATE');
  try { const value = callback(); db.exec('COMMIT'); return value; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
