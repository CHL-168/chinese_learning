# Resumable teacher authoring
Base: d62a7e5. Frontend retains the current site and RPC structure. No student data or provider credentials are in the changes.

- The finished text deck becomes immediately editable and previewable. Teachers request scenes by teaching phase, in bounded batches, and can inspect, replace or resume individual scenes. Existing reviewed images are not automatically replaced. This release retains the current inline-compatible media format, with budget checks; moving assets to private object storage is a separate migration.
- Self-study source parsing separates core words, place names and formal instructional grammar. Model responses can be partially ready; repair one flagged activity instead of throwing away the batch. Marked incomplete activities require correction before approval.
- TBCL fixed-pattern example checks stop clearly mismatched generated examples from being newly adopted. Surface checks do not certify meaning; existing teacher-adopted entries are not rewritten.
- Short assessment guards separate student questions from teacher audio scripts; answer validity still requires teacher review. The 20/50 teacher-only practice blueprints preserve batches independently and do not imply student publication or official exam equivalence. Reopen saved long papers under the approved material/version they were built from.
- Requests have deadlines and report blocked repeat clicks. An ambiguous write is not automatically retried; the teacher is prompted to check its result.
- Production prerequisite for the server gate: apply `supabase/huayu_slide_scene_readiness.sql` only after previous classroom-poll and slide-gloss migrations, then confirm the scene-dependent page is excluded from student payload and poll while other pages remain available. Do not alter existing classes or course records during testing.

Acceptance order: isolated A2/B2 authoring → teacher Safari smoke with a private draft → independent test student reading/listening/recording/feedback. A simulated backend proves the UI flow, not provider availability or a production student's attempt.
