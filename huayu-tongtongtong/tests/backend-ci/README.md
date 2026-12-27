# R94 isolated backend acceptance
This is **not** a deployment workflow. It provisions a disposable local Supabase Docker stack on a clean Linux runner; no project link, production credentials, remote SQL, AI calls, or actual learner/teacher data are used. All users and classroom data are synthetic. Auth, Storage, Edge Runtime and PostgREST are actual services; the application migrations are exact source extracts plus full R94 deck and class seat migrations. The missing historical base-table DDL, teacher-role registry and legacy publisher/audio helpers are fixture-only contracts, not a replica of production, so acceptance must not be represented as full production-backend parity. The fixture never replaces Supabase Auth or Storage. No logs or credential artifacts are retained.
    
Run on an ephemeral Linux machine with Docker, Python, Node 22+ and psql:
    
    bash huayu-tongtongtong/tests/backend-ci/run.sh
    
The workflow runs when the harness is included in a pull request; it does not push/merge/deploy anything. A pass checks real account creation, magic-link and opaque login, class and teacher scope, copied deck content, actual private Storage bytes and denied foreign media, study/exam result persistence, reset/renewal and closure. Any error fails the job. A successful workflow remains prerequisite evidence only; a real run has not yet been observed where Docker is unavailable.
