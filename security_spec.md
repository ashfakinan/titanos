# Security Specification: TITAN Fitness & Workout OS

## 1. Data Invariants

1. **Strict Ownership**: Every document in `/users/{userId}`, `/training_states/{userId}`, and `/wellness_states/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **No Cross-User Reads or Listing**: `allow list` is `false` on all collections; `allow get` requires `isValidId(userId) && isOwner(userId)`.
3. **Immutable Ownership & Creation Time**: `uid` and `createdAt` cannot be changed after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Field Allowlisting**: Extra/shadow keys are rejected on both `create` and `update` via `keys().hasAll(...) && keys().hasOnly(...)` and `diff(existing()).affectedKeys().hasOnly(...)`.
5. **Bounded Maps, Arrays & Strings**: Every string, map, and list enforces type and `.size()` bounds.

## 2. Dirty Dozen Adversarial Payloads (All Expected: PERMISSION_DENIED)

1. **Unauthenticated read** on `/users/user_1` -> Denied (`request.auth == null`).
2. **Unverified email write** (`email_verified: false`) on `/users/user_1` -> Denied.
3. **Cross-user get** as `user_2` on `/training_states/user_1` -> Denied.
4. **Collection list scraping** on `/users` or `/training_states` -> Denied (`allow list: if false`).
5. **Identity spoofing on create**: `user_1` writes `/training_states/user_1` with `{ uid: "user_2", ... }` -> Denied.
6. **Shadow field injection on create**: `/users/user_1` with extra `{ isAdmin: true }` -> Denied.
7. **Shadow field injection on update**: updating `/wellness_states/user_1` with `{ role: "admin" }` -> Denied.
8. **Immutable field tampering**: updating `createdAt` or `uid` on `/training_states/user_1` -> Denied.
9. **Client timestamp forgery**: creating `/users/user_1` with client-supplied past `createdAt` (`!= request.time`) -> Denied.
10. **ID Poisoning**: accessing `/users/bad$id..with..chars` -> Denied by `isValidId()`.
11. **Value/Type Poisoning**: updating `viewingDay: "1"` (string instead of int) or `viewingDay: 99` -> Denied.
12. **Array/Map Exhaustion**: writing `weightEntries` with non-map element or > 1000 items, or `units: "furlongs"` -> Denied.
