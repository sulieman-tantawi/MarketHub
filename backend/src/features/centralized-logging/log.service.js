const client = require('../../config/elasticsearch');
const { INDEX_PREFIX, ensureLogTemplate } = require('./log.mapping');

const MAX_QUEUE_SIZE = 5000;
const BATCH_SIZE = 100;

const queue = [];

let flushing = false;
let templateReady = false;
let timer = null;
let dropped = 0;

function writeLog(log) {
  if (queue.length >= MAX_QUEUE_SIZE) {
    dropped++;
    console.warn('[LOGGING] Queue full. Dropped:', dropped);
    return;
  }

  queue.push({
    '@timestamp': new Date().toISOString(),
    service: 'markethub-backend',
    ...log
  });
}

async function flushLogs() {
  if (flushing || queue.length === 0) return;

  flushing = true;

  try {
    if (!templateReady) {
      await ensureLogTemplate();
      templateReady = true;
    }

    const batch = queue.slice(0, BATCH_SIZE);

    const operations = batch.flatMap(log => {
      const date = log['@timestamp']
        .slice(0, 10)
        .replace(/-/g, '.');

      return [
        {
          index: {
            _index: `${INDEX_PREFIX}-${date}`,
            _id: log.request_id
          }
        },
        log
      ];
    });

    const result = await client.bulk({
      operations
    });

    const failed = batch.filter((log, index) =>
      result.items[index]?.index?.error
    );

    queue.splice(0, batch.length);
    queue.unshift(...failed);

    if (failed.length > 0) {
      console.error(
        '[LOGGING] Failed documents:',
        failed.length
      );
    }

  } catch (error) {
    templateReady = false;
    console.error('[LOGGING] Delivery failed:', error.message);
  } finally {
    flushing = false;
  }
}

function startLogging() {
  if (timer) return;

  timer = setInterval(flushLogs, 2000);
  timer.unref();

  console.log('[LOGGING] Service started');
}

async function stopLogging(timeoutMs = 15000) {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  const deadline = Date.now() + timeoutMs;

  while ((queue.length > 0 || flushing) &&
         Date.now() < deadline) {

    if (!flushing) {
      void flushLogs();
    }

    await new Promise(r => setTimeout(r, 200));
  }

  console.log('[LOGGING] Remaining logs:', queue.length);
  return queue.length === 0 && !flushing;
}

module.exports = {
  stopLogging,
  writeLog,
  startLogging,
  flushLogs
};
