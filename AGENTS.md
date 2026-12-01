# Project Architecture Rules

- Route operational failures through `reportAppError`; keep diagnostic context allowlisted and free of patient, clinical, credential, or token data so support telemetry remains LGPD-safe.
- Persist authenticated failures in `app_error_logs` and queue pre-auth failures locally for upload after sign-in, because logging must never block clinical workflows.
- Keep detailed-report rules (annual/quarterly quantity, CBD dose, interruption risks, suggested texts, keyword checks) as pure functions in `src/lib/laudoRules.ts` with tests, so PDFs, screens and history share one source of truth.
- Renewing a prescription inserts a new `prescriptions` row copying the original data (marked `issueType: "renovacao"`, `renewedFromId`) and never edits the original.
- Store detailed-report structured data (treatments, SUS items, alternatives, scales, conflict declaration) as a versioned `laudo` object inside `prescription_data`, next to the legacy string `anamneseAnswers`; PDFs fall back to legacy text when `laudo` is absent, so old records still render.
- Internal laudo review access uses `user_roles` + `has_role` (`laudo_reviewer`) checked server-side; generated laudo snapshots are copied by a DB trigger and review findings are derived in SQL (`laudo_review_findings`, mirroring `reviewFindings`), so the client never supplies status or OK.
- Detailed-report PDFs are archived in the private `laudos` bucket at `{doctor_id}/{laudo_id}.pdf` and opened only via short-lived signed URLs; archive failures are logged and never block the doctor's download.
