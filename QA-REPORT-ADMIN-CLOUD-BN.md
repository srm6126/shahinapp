SHAHIN APP Admin Cloud Sync Update — QA

Automated checks completed:
- app.js JavaScript syntax: PASS (node --check)
- ZIP archive integrity: checked after packaging
- Cloud pull and login payload normalization now consistently preserves all top-level app data and nested settings.
- Local pre-cloud Admin data snapshot is preserved on the device before Cloud login can replace localStorage.
- Admin-only explicit Local Snapshot -> Cloud migration action added; it downloads the current Cloud payload as JSON before replacing it.
- Existing automatic cloud save and 2.5-second revision polling retained.

Not performed:
- No live Supabase credentials/session were used to execute the SQL or validate RPC calls.
- No real two-device browser test was possible in this environment.


Dealer PIN sync patch:
- Dealer PIN validation now strictly requires 6–12 numeric digits and rejects the Admin PIN.
- Creating/editing/deleting a Dealer account now requires an Admin Cloud session for cross-device availability.
- Dealer mutations explicitly wait for Cloud write completion and show a clear success/failure message.
- Immediate Cloud write retries while a pull/write is in progress.
- PIN-only SQL login now checks Dealer records stored as either a JSON object or array, plus the legacy single-dealer field.
- Live Supabase SQL execution and real two-device login remain unverified; run the updated SQL migration before deployment testing.
