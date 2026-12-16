# MarketHub - Pre-final Database Schema

Status: PRE-FINAL - pending complete team integration.

## Files

- schema-pre-final.sql: schema-only MySQL export.
- erd-metadata.tsv: column and foreign key metadata.
- markethub-pre-final-erd.dot: editable Graphviz source.
- markethub-pre-final-erd.svg: scalable ERD.
- markethub-pre-final-erd.pdf: printable detailed ERD.

## Verified Structure

- 18 application tables.
- 137 columns.
- 19 foreign key constraints.
- 5 triggers.
- 1 stored procedure.
- 1 disabled scheduled event.
- Benchmark tables excluded.

## Important Limitations

- Exported from markethub_test_restore.
- Contains DROP TABLE statements.
- Contains root@localhost definers.
- Not approved for deployment to the shared database.
- Schema-only export excludes initialization records.
- Events synchronization state requires initialization.
- Fresh database restoration has not yet been tested.
- ERD arrows represent physical foreign keys only.
- Logical synchronization relationships are not shown.
- Final schema and ERD must be reviewed after team integration.
