"""Rank schema-local statement time over one measured workload."""
import csv
import sys

COLUMNS = ('executions', 'picoseconds', 'examined', 'sent',
           'temporary_tables', 'disk_tables', 'sorted_rows')


def read_snapshot(path):
    with open(path, encoding='utf-8', newline='') as source:
        return {row['digest']: row for row in csv.DictReader(source, delimiter='\t')}


before, after = map(read_snapshot, sys.argv[1:3])
if before.keys() - after.keys():
    sys.exit('Some baseline digests disappeared. Check reset or eviction and rerun.')
ranking = []
for digest, row in after.items():
    baseline = before.get(digest, {})
    delta = [int(row[name]) - int(baseline.get(name, 0)) for name in COLUMNS]
    if min(delta) < 0:
        sys.exit('Counters reset. Recollect both snapshots.')
    if delta[0]:
        ranking.append((delta[1], digest, row['statement_shape'], delta))
writer = csv.writer(sys.stdout, delimiter='\t', lineterminator='\n')
writer.writerow(('digest', 'shape', 'executions', 'total_ms', 'mean_ms', *COLUMNS[2:]))
for elapsed, digest, shape, (executions, _, *counters) in sorted(ranking, reverse=True)[:10]:
    total_ms = elapsed / 1e9
    writer.writerow((digest, shape, executions, round(total_ms, 4), round(total_ms / executions, 4), *counters))
