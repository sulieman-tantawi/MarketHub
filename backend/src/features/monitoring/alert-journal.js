const fs = require('node:fs');
const path = require('node:path');

function createAlertJournal(directory) {
  if (!path.isAbsolute(directory)) {
    throw new Error('Alert journal requires an absolute path');
  }

  fs.mkdirSync(directory, {
    recursive: true,
    mode: 0o700
  });

  function append(event) {
    const timestamp = new Date(event.timestamp);

    if (!Number.isFinite(timestamp.getTime())) {
      throw new Error('Invalid event timestamp');
    }

    const date = timestamp.toISOString().slice(0, 10);

    const file = path.join(
      directory,
      `alerts-${date}.jsonl`
    );

    fs.appendFileSync(
      file,
      JSON.stringify(event) + '\n',
      { encoding: 'utf8', mode: 0o600 }
    );
  }

  function prune(now = Date.now(), retentionDays = 30) {
    const cutoff = now - retentionDays * 86400000;

    let removed = 0;

    for (const entry of fs.readdirSync(
      directory,
      { withFileTypes: true }
    )) {
      if (!entry.isFile()) continue;

      const match = /^alerts-(\d{4}-\d{2}-\d{2})\.jsonl$/
        .exec(entry.name);

      if (!match) continue;

      const day = Date.parse(match[1] + 'T00:00:00Z');

      if (
        Number.isFinite(day) &&
        day + 86400000 <= cutoff
      ) {
        fs.unlinkSync(
          path.join(directory, entry.name)
        );

        removed++;
      }
    }

    return removed;
  }

  return { append, prune };
}

module.exports = { createAlertJournal };
