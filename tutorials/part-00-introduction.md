# Part 00 — Introduction & Blueprint Orientation

**Status:** Completed [Part 00] | Active: [Part 00] | Next: [Part 01]

---

## 1. Product & Learning Outcomes

By the end of this multi-part tutorial series you will have built, on a single 16 GB laptop, a complete data platform that embodies every major concept in modern data integrity and distributed systems:

- A single-node PostgreSQL + Spring Boot service that moves money under full ACID guarantees.
- A three-node key-value store that demonstrates CAP by flipping a real network partition.
- A saga orchestrator that compensates correctly when any step fails.
- A Raft cluster that elects a leader in under three seconds.
- A CRDT store that converges after arbitrary partitions.
- Full OpenTelemetry tracing across services.
- A TCO model that shows why “cheaper infrastructure” is often more expensive.
- A RAG-powered AI assistant that refuses to answer when its embeddings are stale.
- A Cedar policy gateway that evaluates every request against identity *and* system health.
- A unified platform (`make up` / `make chaos`) that ties everything together.

You will not just read about these ideas — you will implement them, break them, and watch them heal.

## 2. Target Audience & Prerequisites

**You will get the most from this series if you:**

- Have written code that talks to a database in any language.
- Have heard the words “transaction” and “consistency” without fully knowing what they meant.
- Have been paged because something was eventually consistent in a way nobody planned for.
- Want to decide, with evidence, between Postgres, CockroachDB, DynamoDB, and a vector store.

**You do *not* need:**

- A computer-science degree (every term is defined on first use).
- Production distributed-systems experience (the series gives you a controlled one).
- Kubernetes experience (mentioned only where a real platform would use it).

**Prerequisites to install before Part 01:**

```bash
# Java 21 (LTS)
java -version
# Maven 3.9+
mvn -version
# Python 3.12
python3 --version
# Docker 24+ with Compose v2
docker --version
docker compose version
# curl + jq
curl --version | head -1
jq --version
# Git
git --version
```

## 3. End-to-End System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Overalls Data Platform (Capstone)                     │
├─────────────┬─────────────┬─────────────┬─────────────┬─────────────────────┤
│  L5 Policy  │ Cedar Gateway + mTLS + SOC health                              │
├─────────────┼───────────────────────────────────────────────────────────────┤
│  L4 AI      │ Atlas RAG (pgvector / Qdrant) + freshness + injection defence  │
├─────────────┼───────────────────────────────────────────────────────────────┤
│  L3 Obs     │ OpenTelemetry → Jaeger / Prometheus / Grafana / Loki           │
├─────────────┼───────────────────────────────────────────────────────────────┤
│  L2 Workflow│ Saga Orchestrator + Transactional Outbox + RabbitMQ            │
├─────────────┼───────────────────────────────────────────────────────────────┤
│  L1 Storage │ Postgres (ACID) │ Raft │ CRDT store │ Distributed KV (CAP)     │
├─────────────┼───────────────────────────────────────────────────────────────┤
│  L0 Compute │ Firecracker microVMs (or gVisor shadow on non-Linux)           │
└─────────────┴───────────────────────────────────────────────────────────────┘
```

Mermaid equivalent:

```mermaid
flowchart TB
  subgraph L5["L5 — Policy"]
    Cedar[Cedar Gateway + mTLS]
  end
  subgraph L4["L4 — AI"]
    Atlas[Atlas RAG + Freshness]
  end
  subgraph L3["L3 — Observability"]
    OTel[OpenTelemetry Collector]
  end
  subgraph L2["L2 — Workflow"]
    Saga[Saga + Outbox]
  end
  subgraph L1["L1 — Storage"]
    PG[(PostgreSQL ACID)]
    Raft[Raft Cluster]
    CRDT[CRDT Store]
    KV[Distributed KV]
  end
  subgraph L0["L0 — Compute"]
    FC[Firecracker / gVisor]
  end
  Cedar --> Atlas
  Atlas --> OTel
  OTel --> Saga
  Saga --> PG
  Saga --> Raft
  Saga --> CRDT
  Saga --> KV
  PG --> FC
```

## 4. Series Roadmap & Milestones

| Part | Title | What you build | Milestone |
|------|-------|----------------|-----------|
| 00 | Introduction | Orientation | Ready to start |
| 01 | ACID Foundations | Banking transfer service | Money moves safely |
| 02 | Isolation Levels | Benchmarks + write-skew demo | Isolation spectrum mastered |
| 03 | CAP Theorem | 3-node KV + partition controller | CAP demonstrated live |
| 04 | BASE, PACELC, Sagas | 4-service order platform | Compensating transactions |
| 05 | Raft | 3-node consensus cluster | Leader election < 3 s |
| 06 | CRDTs | Convergent store | Deterministic merge |
| 07 | Observability | OTel + Jaeger end-to-end | Full request waterfall |
| 08 | Isolation (Firecracker) | MicroVM host | True isolation |
| 09 | TCO & SLOs | Cost model + Excel | Economics of CAP |
| 10 | Vector Consistency | Atlas RAG | Freshness + injection defence |
| 11 | Zero-Trust Cedar | Policy gateway | Context-aware allow/deny |
| 12 | Capstone | Unified platform | `make chaos` all green |

## 5. Workspace Directory Tree & Setup

```text
demystifying-acid-cap/
├── books/
│   ├── main-book.docx
│   └── companion-workbook.docx
├── tutorials/                  ← you are here
│   ├── part-00-introduction.md
│   ├── part-01-acid-foundations.md
│   └── ...
├── code/                       ← created as you progress
│   ├── banking-app/
│   ├── distributed-store/
│   ├── microservices/
│   ├── raft-cluster/
│   ├── crdt-store/
│   ├── observability-stack/
│   ├── microvm-host/
│   ├── tco-model/
│   ├── vector-platform/
│   └── cedar-gateway/
├── chaos/
├── adrs/
├── runbooks/
├── docker-compose.yml          ← unified (Part 12)
├── Makefile
└── website/                    ← interactive portal + 3D sim
```

Clone or create the workspace, then proceed to Part 01.

---

**Next:** [Part 01 — ACID Foundations](./part-01-acid-foundations.md)
