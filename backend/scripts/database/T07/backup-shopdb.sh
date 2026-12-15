#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

export PATH=/usr/local/bin:/usr/bin:/bin

BACKUP_ROOT="$HOME/markethub-backups/automated"
LOG_DIR="$HOME/markethub-ops/logs"
STAMP=$(date +%Y%m%d_%H%M%S)
START=$(date +%s)
TMP_DIR=""

mkdir -p "$BACKUP_ROOT" "$LOG_DIR"

exec >> "$LOG_DIR/backup-$STAMP.log" 2>&1

cleanup() {
    local rc=$?

    if [[ -n "$TMP_DIR" && -d "$TMP_DIR" ]]; then
        rm -rf -- "$TMP_DIR"
    fi

    if (( rc != 0 )); then
        echo "FAIL: Backup exited with status $rc"
    fi
}

trap cleanup EXIT

echo "===== MARKETHUB AUTOMATED BACKUP ====="
date -Is

exec 9>"$BACKUP_ROOT/.backup.lock"

if ! flock -n 9; then
    echo "SKIP: Another backup is running"
    exit 1
fi

SERVER_ID=$(mysql \
    --login-path=markethub-backup \
    -N -e 'SELECT @@server_id')

if [[ "$SERVER_ID" != "1" ]]; then
    echo "FAIL: Unexpected MySQL server"
    exit 1
fi

echo "PASS: Primary server verified"

TMP_DIR=$(mktemp -d "$BACKUP_ROOT/.partial.XXXXXXXX")
FINAL_DIR="$BACKUP_ROOT/shopdb_full_$STAMP"

echo "Starting logical backup..."

mysqldump \
    --login-path=markethub-backup \
    --single-transaction \
    --quick \
    --no-tablespaces \
    --routines \
    --triggers \
    --events \
    --source-data=2 \
    --set-gtid-purged=OFF \
    shopdb_full \
    | gzip -1 > "$TMP_DIR/shopdb_full.sql.gz"

test -s "$TMP_DIR/shopdb_full.sql.gz"

echo "===== INTEGRITY VERIFICATION ====="

gzip -t "$TMP_DIR/shopdb_full.sql.gz"

(
    cd "$TMP_DIR"
    sha256sum shopdb_full.sql.gz > SHA256SUMS
    sha256sum -c SHA256SUMS
)

echo "PASS: GZIP and SHA-256 verification"

echo "===== RECOVERY COORDINATES ====="

(
    gzip -dc "$TMP_DIR/shopdb_full.sql.gz" |
        awk '/^-- CHANGE (REPLICATION SOURCE|MASTER) TO/ {
            print
            found=1
        }
        END {if (!found) exit 1}'
) > "$TMP_DIR/binlog-position.txt"

cat "$TMP_DIR/binlog-position.txt"

{
    echo "Database: shopdb_full"
    echo "Server ID: $SERVER_ID"
    echo "Created: $(date -Is)"
    echo "Backup type: Full logical"
    echo "Duration seconds: $(($(date +%s)-START))"
    echo "Integrity: PASS"
} > "$TMP_DIR/metadata.txt"

test ! -e "$FINAL_DIR"

mv -T -- "$TMP_DIR" "$FINAL_DIR"
TMP_DIR=""

echo "===== RETENTION ====="

while IFS= read -r -d '' OLD; do
    [[ "$OLD" != "$FINAL_DIR" ]] || continue

    if [[ -f "$OLD/SHA256SUMS" &&
          -f "$OLD/metadata.txt" &&
          -f "$OLD/shopdb_full.sql.gz" ]]; then

        echo "Removing expired automated backup: $OLD"
        rm -rf -- "$OLD"
    fi
done < <(
    find "$BACKUP_ROOT" \
        -regextype posix-extended \
        -mindepth 1 -maxdepth 1 \
        -type d \
        -regex '.*/shopdb_full_[0-9]{8}_[0-9]{6}' \
        -mmin +10080 \
        -print0
)

echo "===== BACKUP RESULTS ====="
du -sh "$FINAL_DIR"
ls -lh "$FINAL_DIR"

echo "Duration: $(($(date +%s)-START)) seconds"
echo "PASS: Automated backup completed"
date -Is
