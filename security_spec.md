# Security Specification & Test Payloads (QuantForge Firestore)

## Data Invariants
1. `UserProfile`: Document ID must match `request.auth.uid`. Only authenticated user can read or write their own profile.
2. `TradeSimulation`: A simulation must specify `userId == request.auth.uid`. Users cannot read or modify other users' simulations.
3. `DecisionLog`: Must have `userId == request.auth.uid`. Users can only list and create their own journal/decision records.
4. `ChatSession`: Must belong to `request.auth.uid`.

## The Dirty Dozen Payloads (Hardened Gate Testing)
1. Impersonation create: User A attempts to write a `UserProfile` with `userId = userB`. Expected: REJECT.
2. Shadow update: Attacking `TradeSimulation` with extra injected key `isAdmin: true`. Expected: REJECT.
3. Denial-of-wallet string bomb: Creating simulation with a 1MB symbol string. Expected: REJECT (`symbol.size() <= 32`).
4. Non-owner read: User B querying `users/{userA}`. Expected: REJECT.
5. Blanket list query leak: Client querying `/simulations` without filtering `userId == request.auth.uid`. Expected: REJECT.
6. Negative order sizing: Creating simulation with `orderSizeUsd <= 0`. Expected: REJECT.
7. Unverified email write: Write attempt with unverified email. Expected: REJECT.
8. Status tampering: Modifying terminal outcome without ownership. Expected: REJECT.
9. Cross-tenant decision log creation: Logging committee notes under someone else's ID. Expected: REJECT.
10. Junk document ID poisoning: Attempting path `/simulations/$$$INVALID!!!%%%`. Expected: REJECT.
11. Unauthenticated read: Anonymous or unauthenticated access to user records. Expected: REJECT.
12. Timestamp spoofing: Overriding `createdAt` in future/past. Expected: REJECT.
