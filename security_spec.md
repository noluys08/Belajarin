# Belajarin Security Specification

## Data Invariants
1. Only verified tutor/admin accounts (`noluys08@gmail.com` with `email_verified == true` or listed in `admins/{uid}`) may read/write financial collections (`tuition_plans`, `billing_records`, `payment_transactions`, `payment_reminders`), `tutor_notes`, `report_records`, and `ai_generations`.
2. Students can only read and list academic records scoped to their own `studentAuthUid` or `assignedStudentAuthUids`.
3. Students cannot alter their `role` or `studentId` in `/profiles/{uid}` or create records on behalf of another student.
4. `parent_access/{token}` prohibits `list` queries; `get` is permitted only when `isActive == true` and `expiresAt > request.time`.
5. All IDs are validated with `isValidId()`, strings have `.size()` caps, arrays have `.size()` caps, and timestamps match `request.time`.

## Dirty Dozen Adversarial Payloads
1. Student attempts `list` on `/billing_records` -> PERMISSION_DENIED.
2. Student attempts `create` on `/payment_transactions` -> PERMISSION_DENIED.
3. Student attempts `read` on `/tutor_notes/{id}` -> PERMISSION_DENIED.
4. Student updates own `/profiles/{uid}` with `role: "tutor"` -> PERMISSION_DENIED.
5. Unverified email spoofing `noluys08@gmail.com` with `email_verified: false` -> PERMISSION_DENIED.
6. Public user attempts `list` on `/parent_access` -> PERMISSION_DENIED.
7. Public user attempts `get` on revoked `/parent_access/{token}` (`isActive: false`) -> PERMISSION_DENIED.
8. Public user attempts `get` on expired `/parent_access/{token}` -> PERMISSION_DENIED.
9. Student A reads Student B's `/grades/{id}` -> PERMISSION_DENIED.
10. Shadow update injects extra field `isAdmin: true` into `/learning_journals/{id}` -> PERMISSION_DENIED.
11. Poisoned 1500-char doc ID written to `/subjects/{badId}` -> PERMISSION_DENIED.
12. Client submits forged `createdAt` timestamp != `request.time` -> PERMISSION_DENIED.
