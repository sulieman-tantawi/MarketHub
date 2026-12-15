# Database Experiments

Run experiments against an isolated restored database.
Never run experimental DDL against the shared database.

## T01 - Query Processing
Run final-workload.sql using the restored dataset.
Run measured-workload.sql to collect Performance Schema measurements.

## T02 - Indexing
Compare automatic and forced index plans.
Compare original and optimized Q08 join orders.
The proposed product index must exist for forced-index tests.

## T06 - Partitioning
Create the isolated partitioned events table.
Populate it from the restored events table.
Run verify-partitioning.sql after loading the data.

## T07 - Backup
Configure the markethub-backup MySQL login path.
Review the database name, server identity and retention policy.
The backup script runs against the designated primary server.

## Evidence
See docs/database-evidence for measured results and limitations.
