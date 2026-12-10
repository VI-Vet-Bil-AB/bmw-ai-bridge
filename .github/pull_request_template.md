## What and why

<!-- What does this change and why? Link the issue. -->

## Risk

- [ ] Touches ECU write paths or the safety layer (SafetyGate, arbiter, orchestrator, worker guards, allowlists, Zero-Write UI)
- [ ] A new write path has a matching invariant in `tests/test_invariant_matrix.py`
- [ ] Changes `setup.ps1`, dependencies or CI

## Data hygiene

- [ ] No real VINs, plates, customer data, vehicle exports or logs, BMW proprietary files, FSC codes or keys

## Tests run

<!-- Commands and results, for example `python -m pytest -q` (77 passed). Say if anything was tested on a real vehicle, which chassis and how. -->
