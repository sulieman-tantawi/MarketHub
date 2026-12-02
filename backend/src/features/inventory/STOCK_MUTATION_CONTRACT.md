# MarketHub Stock Mutation Contract

## Purpose

Provide a shared stock mutation function for Inventory
Management and Checkout while maintaining transactional
consistency and preventing overselling.

## Import

const { mutateStock } = require('../inventory/stock-mutation');

## Usage

const result = await mutateStock(connection, {
  tenantId,
  storeId,
  productId,
  quantityChange: -quantity,
  reason: `Checkout order ${orderId}`,
  requireActive: true
});

## Parameters

- connection: Existing MySQL transactional connection.
- tenantId: Positive tenant identifier.
- storeId: Positive store identifier.
- productId: Positive product identifier.
- quantityChange: Non-zero signed integer.
- reason: Required movement description, maximum 255 characters.
- requireActive: Optional boolean, defaults to false.

Positive quantities increase stock.
Negative quantities decrease stock.

## Return Value

- movementId
- productId
- quantityBefore
- quantityAfter
- quantityChange

## Transaction Ownership

The caller must begin the transaction and handle commit,
rollback and connection release.

The shared function must not create or commit an independent
transaction.

Checkout must replace its existing stock deduction with
mutateStock rather than execute both operations.

For multi-product orders, acquire product locks in ascending
product ID order to reduce deadlock risk.

## Guarantees

- Product row locking using SELECT FOR UPDATE.
- Tenant and store scoped stock updates.
- Prevention of negative stock and integer overflow.
- Inventory movement recording in the same transaction.
- Optional active product validation.
- Compatible error.status and error.statusCode properties.

## Error Handling

- 400: Invalid input or stock quantity outside allowed range.
- 404: Product not found in the specified tenant and store.
- 409: Unavailable product, insufficient checkout stock,
  or failed stock update.

The caller must roll back the transaction on failure.

## Elasticsearch Integration

Product updates automatically generate outbox events when
migration 002_product_sync_outbox.sql is installed.

The synchronization worker processes committed events.
Rolled-back stock changes do not produce committed events.

Elasticsearch synchronization is eventually consistent.

## Requirements

- MySQL with InnoDB tables.
- Migration 001_inventory_movements.sql.
- Migration 002_product_sync_outbox.sql for search synchronization.
- Running Elasticsearch synchronization worker for live indexing.

## Verification

Manual integration checks completed:

- Functional and rollback checks: 9/9.
- Concurrency and outbox checks: 10/10.
- Live Elasticsearch synchronization checks: 6/6.

Total: 25/25 passed.

Temporary test products and movements were removed.

Full checkout integration and end-to-end testing remain
pending until the Checkout feature adopts this contract.
