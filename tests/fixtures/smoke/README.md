# Smoke-test fixtures

These are fictional, public test notes and passwords. Never put real secrets here.

`expectations.json` holds the passwords, hints and texts the desktop smoke
scenarios type into a fresh disposable vault for each run. The scenarios create
all encrypted content themselves; this fork reads only the v3 format, so there
are no legacy fixtures.

`tests/test-vault` remains for manual testing and is never read or changed by
the automated harness.
