# Databases and migrations

Read when: Designing a schema, writing or speeding up a query, protecting an invariant, or changing a schema that has data in it. Examples use PostgreSQL.

## Schema

Let the database reject wrong data. Application checks are for good messages; constraints are for truth.

| Fact | Constraint |
| --- | --- |
| Always present | `NOT NULL` |
| Points at something real | Foreign key, with a deliberate `ON DELETE` |
| One per customer | `UNIQUE (customer_id, kind)` |
| One active at a time | `CREATE UNIQUE INDEX ... WHERE status = 'active'` |
| Range or set of values | `CHECK` |
| No overlapping bookings | `EXCLUDE USING gist` with a range type |

Use `timestamptz` for moments and `date` for calendar days. Keep money in integer minor units or `numeric`, never floating point. Index foreign keys used in joins or deletes; PostgreSQL does not do it for you. `NULL` is not equal to `NULL`, so a unique constraint allows several of them unless declared `NULLS NOT DISTINCT`.

## Slow queries

```sql partial
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
```

Run it with realistic data and parameters. `ANALYZE` executes the statement, so wrap a write in a transaction and roll it back.

| In the plan | Means | Try |
| --- | --- | --- |
| Sequential scan on a large table, few rows returned | No usable index | Index on the filter columns: equality first, then range or sort |
| Estimated rows far from actual | Stale or missing statistics | `ANALYZE`; extended statistics for correlated columns |
| Nested loop with a high loop count | The inner side repeats | An index on the inner side, or a different join |
| Rows removed by filter: large | Index matches only part of the condition | A composite or partial index |
| Sort spilled to disk | Sorting too much | Index that already has the order; select fewer columns |

An index is skipped if the column is wrapped in a function (`lower(email)`) unless the index is on that expression, and for `LIKE '%x%'` without a trigram index. Each index slows writes. Drop unused ones after checking statistics over a full business cycle.

**N+1:** one query for the list and one more per row. Turn on query logging and load the page once. If the count grows with the rows, load the related records in one query.

## Concurrency

| Situation | Use |
| --- | --- |
| Decrement or claim if allowed | One conditional `UPDATE ... WHERE ... RETURNING` |
| Insert or update by key | `INSERT ... ON CONFLICT DO UPDATE` |
| Read, compute, write back | `SELECT ... FOR UPDATE` inside a transaction |
| Two people editing one record | A version column: `UPDATE ... WHERE id = $1 AND version = $2`; no row means it changed |
| Workers sharing a queue table | `FOR UPDATE SKIP LOCKED` |
| Rule across many rows | `SERIALIZABLE` with a retry on error 40001 |

Keep transactions short and touch tables in the same order everywhere, which prevents most deadlocks. Never wait for a network call inside one.

## Migrations on a live system

During a deploy, old and new code run at the same time against one schema. Every step must work with both. That turns most changes into several releases:

| Change | Steps |
| --- | --- |
| Rename a column | Add the new one; write to both; copy old rows in batches; read the new one; stop writing the old; drop it |
| Make a column required | Add it nullable; write it from code; backfill; add `CHECK (col IS NOT NULL) NOT VALID`; `VALIDATE`; then `SET NOT NULL` |
| Drop a column | Stop using it in code and release; drop it in a later one |
| Add an index | `CREATE INDEX CONCURRENTLY`, outside a transaction. If it fails, drop the invalid index and retry |
| Add a foreign key | `NOT VALID` first, then `VALIDATE CONSTRAINT` |
| Change a type | Usually as for a rename; many type changes rewrite the whole table under a lock |

```sql
SET lock_timeout = '3s';
SET statement_timeout = '15min';
ALTER TABLE shipment ADD COLUMN carrier_code text;
```

`lock_timeout` matters even for instant changes: while `ALTER TABLE` waits for one long query, everything behind it waits too.

Backfill in batches with a pause between them:

```sql partial
UPDATE shipment SET carrier_code = 'UNKNOWN'
WHERE id IN (SELECT id FROM shipment WHERE carrier_code IS NULL ORDER BY id LIMIT 5000);
```

Read generated migrations before running them. ORMs turn a rename into a drop and an add, which deletes the data. Destructive steps need a verified backup and the owner's explicit approval.

## Connections

Serverless functions open many connections. Use a pooler or the provider's serverless driver, and check what it supports: transaction-mode pooling breaks session settings, advisory locks held across statements, and sometimes prepared statements. Create one client per process, not per request. In development, keep it on `globalThis` so that hot reload does not leak connections.
