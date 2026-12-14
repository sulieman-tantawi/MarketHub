const replica = require('./replica');

const MAX_LAG_SECONDS = 2;
const CACHE_MS = 1000;

let cached = false;
let checkedAt = 0;
let pending = null;

async function checkHealth() {
    if (!replica) return false;

    try {
        const [[server]] = await replica.query({
            sql: `
                SELECT @@server_id AS serverId,
                       @@read_only AS readOnly,
                       @@super_read_only AS superReadOnly
            `,
            timeout: 2000
        });

        const [rows] = await replica.query({
            sql: 'SHOW REPLICA STATUS',
            timeout: 2000
        });

        const status = rows[0];

        return Boolean(
            Number(server.serverId) === 2 &&
            Number(server.readOnly) === 1 &&
            Number(server.superReadOnly) === 1 &&
            rows.length === 1 &&
            status &&
            status.Replica_IO_Running === 'Yes' &&
            status.Replica_SQL_Running === 'Yes' &&
            Number(status.Last_IO_Errno) === 0 &&
            Number(status.Last_SQL_Errno) === 0 &&
            status.Seconds_Behind_Source != null &&
            Number(status.Seconds_Behind_Source) >= 0 &&
            Number(status.Seconds_Behind_Source) <= MAX_LAG_SECONDS
        );

    } catch {
        return false;
    }
}

async function isReplicaHealthy() {
    if (!replica) return false;

    if (Date.now() - checkedAt < CACHE_MS) {
        return cached;
    }

    if (!pending) {
        pending = checkHealth()
            .then(result => {
                cached = result;
                checkedAt = Date.now();
                return result;
            })
            .finally(() => {
                pending = null;
            });
    }

    return pending;
}

function invalidateReplicaHealth() {
    cached = false;
    checkedAt = Date.now();
}

module.exports = {
    isReplicaHealthy,
    invalidateReplicaHealth
};
