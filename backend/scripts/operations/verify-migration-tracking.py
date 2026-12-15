import hashlib
import sqlite3
import time

db = sqlite3.connect(":memory:")

db.execute("""
CREATE TABLE schema_migrations (
    version TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    applied_by TEXT NOT NULL,
    applied_at TEXT DEFAULT CURRENT_TIMESTAMP,
    duration_ms INTEGER NOT NULL
)
""")

def apply(version, statement):
    checksum = hashlib.sha256(
        statement.encode("utf-8")
    ).hexdigest()

    existing = db.execute(
        "SELECT checksum FROM schema_migrations WHERE version=?",
        (version,)
    ).fetchone()

    if existing:
        if existing[0] != checksum:
            raise ValueError("Migration checksum mismatch")

        return "SKIPPED"

    start = time.monotonic()

    with db:
        db.execute(statement)

        db.execute("""
            INSERT INTO schema_migrations
            (version, checksum, applied_by, duration_ms)
            VALUES (?, ?, ?, ?)
        """, (
            version,
            checksum,
            "isolated-test",
            int((time.monotonic() - start) * 1000)
        ))

    return "APPLIED"

migration = """
CREATE TABLE migration_probe (
    id INTEGER PRIMARY KEY
)
"""

assert apply("001", migration) == "APPLIED"
print("PASS: New migration applied and recorded")

assert apply("001", migration) == "SKIPPED"
print("PASS: Repeated migration skipped")

try:
    apply("001", migration + " ")
except ValueError:
    print("PASS: Modified migration rejected")
else:
    raise AssertionError("Checksum validation failed")

try:
    apply("002", "INVALID SQL")
except sqlite3.Error:
    print("PASS: Invalid migration rejected")
else:
    raise AssertionError("Invalid migration accepted")

assert db.execute(
    "SELECT COUNT(*) FROM schema_migrations"
).fetchone()[0] == 1

print("PASS: Failed migration not recorded")

assert apply(
    "002",
    "ALTER TABLE migration_probe ADD COLUMN note TEXT"
) == "APPLIED"

print("PASS: New version applied")

assert db.execute(
    "SELECT COUNT(*) FROM schema_migrations"
).fetchone()[0] == 2

print("PASS: Migration history verified")

db.close()

print("===== 7 MIGRATION TRACKING CHECKS PASSED =====")
print("MODE: SQLite isolated logic demonstration")
print("MYSQL PRODUCTION CHANGES: NONE")
