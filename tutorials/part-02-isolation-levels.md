# Part 02 — Isolation Levels & Write Skew

**Status:** Completed [Part 01] | Active: [Part 02] | Next: [Part 03]

---

## Learning Goals

- Measure the throughput cost of READ_COMMITTED vs REPEATABLE_READ vs SERIALIZABLE.
- Reproduce write skew under Snapshot Isolation and prevent it with SERIALIZABLE.
- Choose optimistic vs pessimistic locking based on measured contention.

## The Target

Extend the banking-app with:

1. An isolation benchmark service.
2. An optimistic-lock transfer path (`@Version` + `@Retryable`).
3. A write-skew demo that breaks under REPEATABLE_READ and holds under SERIALIZABLE.

## The Concept

### Three classic read anomalies

- **Dirty read** — reading uncommitted data that later rolls back.
- **Non-repeatable read** — re-reading a row and getting a different value.
- **Phantom read** — re-running a predicate query and getting a different set of rows.

### Write skew (the one Snapshot Isolation misses)

Two transactions read overlapping data, both decide to write based on what they saw, both write to *disjoint* rows, and the combination violates a business invariant (e.g. “at least one doctor on call”, “at most one account overdrawn”). Because the writes do not conflict on the same row, SI does not abort either transaction.

Only SERIALIZABLE (SSI in PostgreSQL) detects the dangerous dependency and aborts one of them.

## The Implementation

See the main book Chapter 2 for the full `IsolationLevelTestService`, `OptimisticLockService`, and `WriteSkewDemo` classes. Key verification:

```bash
# Under REPEATABLE_READ both overdraws succeed → invariant broken
curl -X POST "localhost:8080/api/concurrency/write-skew?isolation=REPEATABLE_READ"

# Under SERIALIZABLE one aborts → invariant holds
curl -X POST "localhost:8080/api/concurrency/write-skew?isolation=SERIALIZABLE"
```

## The Verification

Run the benchmark and record:

| Isolation        | ops/s (illustrative) | Notes                          |
|------------------|----------------------|--------------------------------|
| READ_COMMITTED   | highest              | Default; permits anomalies     |
| REPEATABLE_READ  | medium               | SI; still permits write skew   |
| SERIALIZABLE     | lowest under contention | SSI aborts dangerous cycles |

## Deep Dive

PostgreSQL mappings that trip people up:

1. `READ UNCOMMITTED` is silently upgraded to `READ COMMITTED`.
2. `REPEATABLE READ` is Snapshot Isolation (stronger than ANSI RR, still weaker than serializable).
3. `SERIALIZABLE` is true serializability via SSI, not global locking.

---

**Next:** [Part 03 — CAP Theorem](./part-03-cap-theorem.md)
