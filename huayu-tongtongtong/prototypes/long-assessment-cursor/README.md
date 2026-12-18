# Independent 20/50 assessment cursor (isolated proof)

Do not deploy. This folder is a reduced, standalone cursor proof using synthetic attempts and question data, not a production migration. There are no learner IDs from the live site, credentials, or user-provided teaching materials. It does not edit the 12-question exam path.

Run against a disposable local PostgreSQL database: `psql -v ON_ERROR_STOP=1 -f cursor-proof.sql`. The fixture rolls back all changes. This particular reduced file reproduces the algorithm; the previous richer PGlite prototype was run separately, not shipped here. It uses 20 and 50 as classroom combined lengths, not official TOCFL specs.

Before release: wire fixed authenticated learner identities, actual class/assignment scoping, a teacher-sealed immutable version, private image/audio/video authorization, validated response media, scoring and release of teacher feedback. Test in Safari, including microphone, reloads, and link expiration. Never expose this primitive directly as an authenticated or anonymous RPC: its learner argument is not session authentication.
