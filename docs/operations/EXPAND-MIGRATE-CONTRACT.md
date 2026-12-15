# Expand–Migrate–Contract

## Expand

Add backward-compatible schema elements first.
Existing application versions must continue to work.

## Migrate

Deploy compatible application code.
Backfill existing data in controlled batches.
Maintain consistency between old and new representations.
Verify concurrent writes and rollback compatibility.

During a rolling deployment, old writers must also be
accounted for through synchronization or a controlled
transition. A single backfill is not sufficient.

## Contract

Retire all old application versions.
Complete consistency checks and the rollback window.
Only then remove obsolete schema elements.

After contraction, rolling back to old application code
may no longer be possible.

## Evidence

The isolated MySQL demonstration uses a product table
with title and display_name columns.

It verifies old reads and inserts, backfill, dual writes,
new reads, rollback compatibility and data preservation.

The demonstration does not simulate concurrent writers
or prove zero-downtime DDL on the full marketplace.

No shared marketplace tables are modified.
