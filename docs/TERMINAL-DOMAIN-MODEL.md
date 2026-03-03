# Terminal Domain Model — Port Logistics

This document describes the **domain model for a logistics terminal**: entities, lifecycle states, relationships, and operational traceability. The model supports real port operations (discharge, load, relocate, gate-in/out) rather than simple CRUD.

---

## 1. Entity Overview and Relationships

```
                    ┌──────────────┐
                    │   Vessel     │
                    │ (call/visit) │
                    └──────┬───────┘
                           │ 1
                           │
                    ┌──────▼───────┐       N
              ┌─────│ Assignment   │◄──────────┐
              │     └──────┬───────┘            │
              │            │ 1                  │
              │            │                    │
    N         │ 1          │ 1         N        │ 1
┌───▼───┐  ┌──▼────────────▼──┐  ┌────────▼─────▼──┐
│Movement│  │    Container     │  │  LocationSlot   │
└───┬───┘  └──┬───────────────┘  └────────▲────────┘
    │         │ 1                         │ 0..1
    │         │ current position          │ (yard)
    │         └───────────────────────────┘
    │  from/to (optional slot refs)
    └─────────────────────────────────────┘
```

- **Container**: Physical unit (TEU) at the terminal. Has a **current** LocationSlot (yard position) and zero or more **Assignments** (to a vessel or delivery). Its history is traced via **Movements**.
- **Movement**: One physical move of a container (from A → B, or to/from vessel/gate). Links one Container, optional from/to LocationSlot, and optionally the Vessel for load/discharge. **Primary source of operational traceability.**
- **Vessel**: A vessel call (ship at berth). Has many Assignments (containers to load or discharge).
- **Assignment**: Operational commitment: “this container is to be loaded onto this vessel” or “discharged from this vessel” or “delivered by truck.” Links Container (and optionally Vessel) and progresses through lifecycle until completed or cancelled.
- **LocationSlot**: A yard position (zone, stack, tier, row) used for simulation and planning. Holds at most one Container at a time; status FREE / OCCUPIED / BLOCKED / MAINTENANCE.

---

## 2. Lifecycle States

### 2.1 Container

Tracks the container’s operational state at the terminal from receipt to departure.

| State | Description |
|-------|-------------|
| **RECEIVED** | Just arrived (gate-in or discharged from vessel); not yet placed in yard. |
| **IN_YARD** | In the yard; has a current LocationSlot. |
| **ASSIGNED** | Has an active Assignment (load, discharge, or delivery). |
| **LOADED** | Loaded onto a vessel (assignment completed). |
| **DISCHARGED** | Discharged from vessel; may move to RECEIVED/IN_YARD. |
| **GATED_OUT** | Left the terminal (delivery or loaded vessel departed). |

Flow (simplified):  
`RECEIVED → IN_YARD ⇄ ASSIGNED → LOADED | DISCHARGED → … → GATED_OUT`

Traceability: current state + **Movements** (and optionally Assignment history) give full operational history.

---

### 2.2 Movement

Represents a single physical move. Used for audit trail and planning (e.g. crane sequences).

| State | Description |
|-------|-------------|
| **PLANNED** | Move is planned, not yet started. |
| **IN_PROGRESS** | Move is being executed. |
| **COMPLETED** | Move finished successfully. |
| **CANCELLED** | Move was cancelled. |
| **FAILED** | Execution failed (e.g. equipment issue). |

Flow:  
`PLANNED → IN_PROGRESS → COMPLETED | FAILED`  
or `PLANNED | IN_PROGRESS → CANCELLED`.

**Movement types**: LOAD (to vessel), DISCHARGE (from vessel), RELOCATE (yard-to-yard), GATE_IN, GATE_OUT.

Traceability: each Movement records container, from/to (slot or logical “vessel”/“gate”), type, timestamps (planned, started, completed), and optionally equipment.

---

### 2.3 Vessel

Represents a vessel call at the terminal (one visit).

| State | Description |
|-------|-------------|
| **EXPECTED** | ETA set; not yet arrived. |
| **ARRIVED** | Arrived at port (ATA recorded). |
| **BERTHED** | At berth; ready for operations. |
| **OPERATIONS_IN_PROGRESS** | Load/discharge in progress. |
| **OPERATIONS_COMPLETED** | All planned moves done. |
| **DEPARTED** | Left the terminal (ATD recorded). |

Flow:  
`EXPECTED → ARRIVED → BERTHED → OPERATIONS_IN_PROGRESS → OPERATIONS_COMPLETED → DEPARTED`

Traceability: ETA/ATA/ETD/ATD, berth, and linked Assignments/Movements.

---

### 2.4 Assignment

Links a container to an operation (load, discharge, or delivery). One container can have multiple assignments over time; typically one “active” assignment per purpose at a time.

| State | Description |
|-------|-------------|
| **PENDING** | Created, not yet confirmed. |
| **CONFIRMED** | Confirmed; waiting for execution. |
| **IN_PROGRESS** | Execution started (e.g. movement created). |
| **COMPLETED** | Assignment fulfilled. |
| **CANCELLED** | Cancelled before completion. |

Flow:  
`PENDING → CONFIRMED → IN_PROGRESS → COMPLETED`  
or any → `CANCELLED`.

**Assignment types**: LOAD (onto vessel), DISCHARGE (from vessel), DELIVERY (gate-out by truck).

Traceability: type, status, planned time, completed time, priority, and related Movements.

---

### 2.5 LocationSlot

Represents a yard position. Lifecycle is the **slot status**, not the container.

| State | Description |
|-------|-------------|
| **FREE** | Available for stacking. |
| **OCCUPIED** | Holds one container (reference set). |
| **BLOCKED** | Temporarily not usable (e.g. equipment). |
| **MAINTENANCE** | Under maintenance. |

Flow:  
`FREE ⇄ OCCUPIED` (container move in/out), and `FREE | OCCUPIED → BLOCKED | MAINTENANCE → FREE`.

Traceability: slot code (unique), zone/stack/tier/row, status history can be derived from Movements that use this slot.

---

## 3. Entity Relationships (Detail)

| From | To | Relationship | Description |
|------|----|--------------|-------------|
| Container | LocationSlot | N → 1 (current) | Container’s current yard position; nullable when on vessel or at gate. |
| Container | Assignment | 1 → N | All assignments (load/discharge/delivery) for this container. |
| Container | Movement | 1 → N | Every physical move of this container (traceability). |
| Movement | Container | N → 1 | The container being moved. |
| Movement | LocationSlot | N → 1 (from) | Origin slot; null for discharge/gate-in. |
| Movement | LocationSlot | N → 1 (to) | Destination slot; null for load/gate-out. |
| Movement | Vessel | N → 1 (optional) | For LOAD/DISCHARGE movements. |
| Assignment | Container | N → 1 | The container assigned. |
| Assignment | Vessel | N → 1 (optional) | For LOAD/DISCHARGE; null for DELIVERY. |
| Vessel | Assignment | 1 → N | All load/discharge assignments for this call. |
| LocationSlot | Container | 1 → 0..1 (current) | Current occupant; at most one. |

---

## 4. Operational Traceability

- **Authoritative history**: **Movement** is the record of “what moved, when, from where, to where.” Queries by container, slot, vessel, or time range give full operational traceability.
- **Current state**: **Container** (status + current LocationSlot), **Assignment** (status), **LocationSlot** (status + current Container), **Vessel** (status + times) hold current operational state.
- **Audit**: Use `createdAt`/`updatedAt` (and, if needed, `completedAt` on Movement/Assignment) plus Movement type and status for auditing and reporting.

---

## 5. Implementation Notes

- **operations-service** owns these entities (domain + JPA in infrastructure).
- Enums for lifecycles live in the **domain** package; JPA entities and repositories in **infrastructure.persistence**.
- Use optimistic locking (`@Version`) and JPA auditing (`@CreatedDate`, `@LastModifiedDate`) on entities that change over their lifecycle.
- For “current” slot: Container holds `currentLocationSlot`; LocationSlot holds `currentContainer`; both updated when a Movement of type RELOCATE/DISCHARGE/GATE_IN completes (or by a small domain service that applies movement results).

This design supports real terminal operations (discharge, load, relocate, gate-in/out) with clear lifecycles and full operational traceability.
