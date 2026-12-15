const os = require('node:os');
const fs = require('node:fs/promises');
const mysql = require('mysql2/promise');

let replica = null;
let previousCpu = null;

function cpuSnapshot() {
  let total = 0;
  let idle = 0;

  for (const cpu of os.cpus()) {
    for (const value of Object.values(cpu.times)) {
      total += value;
    }

    idle += cpu.times.idle;
  }

  return { total, idle };
}

function collectCpu() {
  const current = cpuSnapshot();
  let utilization = null;

  if (previousCpu) {
    const total = current.total - previousCpu.total;
    const idle = current.idle - previousCpu.idle;

    if (total > 0 && idle >= 0 && idle <= total) {
      utilization = Number(
        ((1 - idle / total) * 100).toFixed(2)
      );
    }
  }

  previousCpu = current;

  return {
    cpuUtilizationPercent: utilization,
    cpuLogicalCores: os.cpus().length,
    loadAverage1m: os.loadavg()[0]
  };
}

async function collectDisk() {
  try {
    const stats = await fs.statfs(
      process.env.MONITOR_DISK_PATH ||
      '/var/lib/mysql'
    );

    const used = stats.blocks - stats.bfree;
    const usable = used + stats.bavail;

    return {
      diskUsagePercent: usable > 0
        ? Number((used / usable * 100).toFixed(2))
        : null,

      diskAvailableGiB: Number(
        (stats.bavail * stats.bsize / 1024 ** 3)
          .toFixed(2)
      )
    };
  } catch {
    return {
      diskUsagePercent: null,
      diskAvailableGiB: null
    };
  }
}

async function collectReplica() {
  const unknown = {
    replicaStatus: 'disabled',
    replicaLagSeconds: null,
    replicaIoRunning: null,
    replicaSqlRunning: null
  };

  if (process.env.MONITOR_REPLICA_ENABLED !== 'true') {
    return unknown;
  }

  try {
    if (!replica) {
      replica = mysql.createPool({
        host: process.env.MONITOR_REPLICA_HOST,
        port: Number(
          process.env.MONITOR_REPLICA_PORT || 3308
        ),
        user: process.env.MONITOR_REPLICA_USER,
        password: process.env.MONITOR_REPLICA_PASSWORD,
        connectionLimit: 1,
        queueLimit: 2,
        connectTimeout: 2000
      });
    }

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

    if (rows.length !== 1) {
      return {
        ...unknown,
        replicaStatus: 'misconfigured'
      };
    }

    const row = rows[0];

    const lag = row.Seconds_Behind_Source == null
      ? null
      : Number(row.Seconds_Behind_Source);

    const validLag = Number.isFinite(lag) && lag >= 0
      ? lag
      : null;

    const io = row.Replica_IO_Running === 'Yes';
    const sql = row.Replica_SQL_Running === 'Yes';

    const healthy =
      Number(server.serverId) === 2 &&
      Number(server.readOnly) === 1 &&
      Number(server.superReadOnly) === 1 &&
      Number(row.Source_Server_Id) === 1 &&
      io && sql &&
      Number(row.Last_IO_Errno) === 0 &&
      Number(row.Last_SQL_Errno) === 0 &&
      validLag !== null;

    return {
      replicaStatus: !healthy
        ? 'degraded'
        : validLag > 2 ? 'lagging' : 'healthy',

      replicaLagSeconds: validLag,
      replicaIoRunning: io,
      replicaSqlRunning: sql
    };

  } catch {
    return {
      ...unknown,
      replicaStatus: 'unavailable'
    };
  }
}

async function collectInfrastructure() {
  const cpu = collectCpu();

  const [disk, replication] = await Promise.all([
    collectDisk(),
    collectReplica()
  ]);

  return {
    ...cpu,
    ...disk,
    ...replication
  };
}

async function stopInfrastructure() {
  if (replica) {
    await replica.end();
    replica = null;
  }

  previousCpu = null;
}

module.exports = {
  collectInfrastructure,
  stopInfrastructure
};
