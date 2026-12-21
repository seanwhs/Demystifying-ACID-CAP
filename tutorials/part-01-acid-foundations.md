# Part 01 — ACID Foundations

**Status:** Completed [Part 00] | Active: [Part 01] | Next: [Part 02]

---

## Learning Goals

- Implement a money-transfer service that is Atomic, Consistent, Isolated, and Durable.
- Prove each letter of ACID with runnable tests and a chaos script.
- Understand MVCC and WAL at a level that lets you reason about Postgres incidents.

## The Target

A Spring Boot 3.4 service + PostgreSQL 16 that exposes:

```
POST /api/transfers
{ "fromAccount": "ACCT-1001", "toAccount": "ACCT-1002", "amount": "50.00" }
```

and never loses or creates money, even under concurrent load or mid-transfer crashes.

## The Concept

### What is ACID?

ACID is four independent guarantees a transactional database makes about a unit of work (a transaction):

| Letter | Guarantee | Plain-English |
|--------|-----------|---------------|
| **A** Atomicity | All-or-nothing | Either every statement succeeds or none do. No half-done transfers. |
| **C** Consistency | Invariants preserved | The database never enters a state your schema and rules forbid (e.g. negative balance). |
| **I** Isolation | Concurrent = serial | Concurrent transfers look as if they ran one after another. |
| **D** Durability | Survives crash | Once the API returns 200, the write is on disk for good. |

### Why it matters

A transfer is two operations: debit A, credit B. If only the debit succeeds, money evaporates. That is how banks lose money at 3 a.m. Atomicity prevents it. Consistency prevents overdrafts. Isolation prevents two concurrent transfers from both seeing the same balance and both succeeding when only one should. Durability means a power cut after commit does not rewind the transfer.

### When to use it

Use full ACID for ledgers, inventory reservations, payment captures — anything where “almost correct” is unacceptable. Trade isolation strength for throughput only when you have measured the contention and accepted the anomalies.

## The Implementation

### Step 1 — Docker Compose for PostgreSQL 16

**Target file:** `code/banking-app/docker-compose.yml`

```yaml
version: "3.9"
services:
  postgres:
    image: postgres:16.1
    container_name: banking-postgres
    environment:
      POSTGRES_DB: nimbus
      POSTGRES_USER: nimbus
      POSTGRES_PASSWORD: nimbus-dev-password
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./init-db:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U nimbus -d nimbus"]
      interval: 5s
      timeout: 3s
      retries: 10
volumes:
  postgres-data:
```

### Step 2 — Schema with invariants

**Target file:** `code/banking-app/init-db/01-schema.sql`

```sql
CREATE TABLE IF NOT EXISTS accounts (
    account_id      VARCHAR(20)   PRIMARY KEY,
    customer_name   VARCHAR(100)  NOT NULL,
    balance         NUMERIC(18,2) NOT NULL DEFAULT 0,
    currency        CHAR(3)       NOT NULL DEFAULT 'SGD',
    version         BIGINT        NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT chk_balance_non_negative CHECK (balance >= 0),
    CONSTRAINT chk_currency_iso         CHECK (currency IN ('SGD','USD','EUR','GBP','JPY'))
);

CREATE TABLE IF NOT EXISTS transactions (
    txn_id          BIGSERIAL PRIMARY KEY,
    from_account    VARCHAR(20)  NOT NULL REFERENCES accounts(account_id),
    to_account      VARCHAR(20)  NOT NULL REFERENCES accounts(account_id),
    amount          NUMERIC(18,2) NOT NULL,
    currency        CHAR(3)      NOT NULL,
    status          VARCHAR(10)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_amount_positive     CHECK (amount > 0),
    CONSTRAINT chk_accounts_different  CHECK (from_account <> to_account)
);

CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    NEW.version    = OLD.version + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_accounts_touch
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

INSERT INTO accounts (account_id, customer_name, balance) VALUES
    ('ACCT-1001', 'Alice Tan',   1000.00),
    ('ACCT-1002', 'Bob Lim',      500.00),
    ('ACCT-1003', 'Charlie Wong', 2000.00)
ON CONFLICT DO NOTHING;
```

### Step 3 — TransferService (the heart)

**Target file:** `code/banking-app/src/main/java/com/nimbus/txn/TransferService.java`

Key points:

- `@Transactional` → Atomicity + automatic rollback on unchecked exception.
- `findByIdForUpdate` (SELECT … FOR UPDATE) → Isolation under concurrency.
- Canonical lock order (smaller account id first) → deadlock prevention.
- CHECK constraints + entity `debit()` → Consistency.
- COMMIT fsync of WAL → Durability.

(Full source is in the main book; copy it into the package structure.)

## The Verification

```bash
# Start
cd code/banking-app
docker compose up -d
# Wait for healthy
docker compose ps

# Happy path
curl -s -X POST localhost:8080/api/transfers \
  -H 'Content-Type: application/json' \
  -d '{"fromAccount":"ACCT-1001","toAccount":"ACCT-1002","amount":"50.00"}' | jq .

# Atomicity: transfer to missing account must not change Alice
curl -s -X POST localhost:8080/api/transfers \
  -H 'Content-Type: application/json' \
  -d '{"fromAccount":"ACCT-1001","toAccount":"ACCT-404","amount":"100.00"}'
curl -s localhost:8080/api/accounts/ACCT-1001 | jq .balance
# Expect still 950.00 (or original after previous transfer)

# Chaos: pause Postgres mid-transfer
# (see chaos/break-acid.sh in the main book)
```

## Deep Dive & Reference

| Isolation level (Spring) | What Postgres actually gives | Write skew possible? |
|--------------------------|------------------------------|----------------------|
| READ_COMMITTED | READ COMMITTED (default) | Yes |
| REPEATABLE_READ | Snapshot Isolation | Yes |
| SERIALIZABLE | SSI | No |

---

**Next:** [Part 02 — Isolation Levels](./part-02-isolation-levels.md)
