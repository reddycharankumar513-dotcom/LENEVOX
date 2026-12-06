# Learnova Security Rules Specification

## Data Invariants
1. A user account document `/users/{userId}` can only be created by the authenticated user matching `userId` with `role` restricted to `'student'` or `'employer'` (never `'super_admin'` or admin roles via client).
2. Private PII `/users/{userId}/private/{docId}` is readable and writable exclusively by the owner (`userId`) or verified platform administrators.
3. Student-owned records (`studentProfiles`, `learningPaths`, `enrollments`, `codingSubmissions`, `jobVerifications`, `applications`, `resumeReports`, `interviewSessions`, `assessments`, `projects`, `portfolios`, `aiConversations`, `notifications`, `entitlements`) enforce `ownerId == request.auth.uid` on create, read, list (`resource.data.ownerId == request.auth.uid`), update, and delete.
4. `plans` are readable publicly (catalog pricing) and writable exclusively by verified administrators.
5. `employerProfiles` can be created by the owning employer with `verificationStatus == 'pending'`; only verified administrators can change `verificationStatus` to `'approved'`.
6. `jobListings` can only be created/updated by an employer whose `/employerProfiles/{uid}` has `verificationStatus == 'approved'`, or by an administrator.
7. `auditLogs` are immutable once written and readable/writable only by verified administrators.

## Dirty Dozen Adversarial Payloads
1. Client attempts to register `/users/{uid}` with `role: "super_admin"` -> DENIED.
2. Client attempts to update `/users/{uid}` `role` field from `"student"` to `"finance_admin"` -> DENIED.
3. Unauthenticated user attempts to read `/users/{uid}/private/info` -> DENIED.
4. Authenticated Student A attempts to `get` or `list` Student B's `/resumeReports` -> DENIED.
5. Client injects ghost field `isVerified: true` into `/employerProfiles/{uid}` -> DENIED (`hasOnly` check).
6. Client attempts to set `verificationStatus: "approved"` on own `/employerProfiles/{uid}` -> DENIED.
7. Unapproved employer attempts to publish a document in `/jobListings/{jobId}` -> DENIED.
8. Student attempts to create `/learningPaths/{id}` with `ownerId: "victim_uid"` -> DENIED.
9. Client sends 2KB junk string as `{roadmapId}` document ID -> DENIED (`isValidId`).
10. Client attempts to modify `createdAt` or `ownerId` on an existing `/applications/{id}` -> DENIED.
11. Unverified email (`email_verified: false`) attempts to spoof admin email -> DENIED.
12. Client attempts to tamper with `/plans/{planId}` pricing -> DENIED.
