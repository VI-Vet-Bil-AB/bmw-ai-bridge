# Security policy

## Reporting a vulnerability

Report security issues privately through [GitHub private vulnerability reporting](../../security/advisories/new). Do not open a public issue.

Please include:

- what is affected (component, tool name, file) and the version or commit,
- how to reproduce it with synthetic data,
- the impact, for example a way to bypass `SafetyGate`, the `plan_hash` confirmation or the DME/DDE lock, or a write path reachable from the Zero-Write UI.

Do not include real VINs, vehicle exports, logs from customer cars, keys or proprietary BMW files in the report.

## Scope

In scope: the Python package, the MCP server, the web UI, the ISTA and E-Sys workers, `setup.ps1` and the CI configuration in this repository.

Out of scope: vulnerabilities in BMW software (ISTA+, E-Sys, PSdZ, EDIABAS) itself. Report those to BMW.
