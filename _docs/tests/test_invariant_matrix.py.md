<!-- METADATA: {"source_path": "tests/test_invariant_matrix.py", "source_sha": "3d5005d7e52f67c5ac7903d665af981de1a9e00d", "extraction_quality": "full_ast", "model": "gpt-5-mini", "generated_at": "2026-12-30T04:14:32Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "tests/test_invariant_matrix.py",
  "source_hash": "a8b9cb4c2e9944543968ebcf20155b45a193ef2341d694ca69db172590147816",
  "last_updated": "2026-12-30T04:14:32.458071+00:00",
  "git_sha": "3d5005d7e52f67c5ac7903d665af981de1a9e00d",
  "tokens_used": 35896,
  "complexity_score": 10,
  "estimated_review_time_minutes": 60,
  "external_dependencies": [
    "__future__",
    "ast",
    "copy",
    "inspect",
    "json",
    "os",
    "re",
    "struct",
    "subprocess",
    "sys",
    "time",
    "datetime",
    "pathlib",
    "typing",
    "pytest",
    "bmw_ai_bridge.arbiter",
    "bmw_ai_bridge.config",
    "bmw_ai_bridge.orchestrator",
    "bmw_ai_bridge.safety",
    "bmw_ai_bridge.server",
    "shutil",
    "starlette.testclient",
    "bmw_ai_bridge.bmw_dictionaries",
    "bmw_ai_bridge.cheatsheets",
    "bmw_ai_bridge.diagnostics",
    "bmw_ai_bridge.opencafdmap",
    "bmw_ai_bridge.ui_server",
    "xml.etree.ElementTree",
    "bmw_ai_bridge.mcp_helpers",
    "bmw_ai_bridge.ui_events",
    "gzip",
    "bmw_ai_bridge.clients.ista_client",
    "bmw_ai_bridge.clients.esys_java_client",
    "bmw_ai_bridge",
    "bmw_ai_bridge.clients.esys_client",
    "zlib",
    "bmw_ai_bridge.clients.ista_kb",
    "asyncio",
    "bmw_ai_bridge.presets"
  ]
}
```

</details>

[Documentation Home](../README.md) > [tests](./README.md) > **test_invariant_matrix**

---

# test_invariant_matrix.py

> **File:** `tests/test_invariant_matrix.py`

![Complexity: High](https://img.shields.io/badge/Complexity-High-red) ![Review Time: 60min](https://img.shields.io/badge/Review_Time-60min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module is a comprehensive automated test suite that encodes a large invariant matrix for the project: it enforces safety, security and static-source invariants across all registered MCP tools (40 tools), multiple vehicle entrypoints, and a range of regression waves. The file contains many pytest test functions covering classification and contract checks for every tool, mutating-entrypoint blocking rules, vehicle-state and VIN/IP invariants, a long series of wave-specific regression and audit suites (waves 22–39 and earlier waves), and special-case end-to-end happy-path and real-binary offline smoke tests. The module supplies helper utilities such as a fake subprocess runner, isolated environment setup, and builders for canonical sets like mutating vehicle entrypoints and tool classification sets; it also defines test stub/fake classes used by tests to emulate networked components and worker processes.

## Dependencies

### External Dependencies

| Module | Usage |
| --- | --- |
| `__future__` | from __future__ import annotations |
| `ast` | import ast |
| `copy` | import copy |
| `inspect` | import inspect |
| `json` | import json |
| `os` | import os |
| `re` | import re |
| `struct` | import struct |
| `subprocess` | import subprocess |
| `sys` | import sys |
| `time` | import time |
| `datetime` | from datetime import datetime, timezone |
| `pathlib` | from pathlib import Path |
| `typing` | from typing import Any |
| `pytest` | import pytest |
| `bmw_ai_bridge.arbiter` | import bmw_ai_bridge.arbiter as _arb_mod |
| `bmw_ai_bridge.config` | from bmw_ai_bridge.config import load_config |
| `bmw_ai_bridge.orchestrator` | from bmw_ai_bridge.orchestrator import ExecutionOrchestrator |
| `bmw_ai_bridge.safety` | from bmw_ai_bridge.safety import SafetyGate, sha256_file |
| `bmw_ai_bridge.server` | from bmw_ai_bridge.server import create_server |
| `shutil` |     import shutil |
| `starlette.testclient` |     from starlette.testclient import TestClient |
| `bmw_ai_bridge.bmw_dictionaries` |     from bmw_ai_bridge.bmw_dictionaries import edit_svt_xml |
| `bmw_ai_bridge.cheatsheets` |     from bmw_ai_bridge.cheatsheets import CheatsheetPatch |
| `bmw_ai_bridge.diagnostics` |     from bmw_ai_bridge.diagnostics import EdiabasScanner |
| `bmw_ai_bridge.opencafdmap` |     from bmw_ai_bridge.opencafdmap import OpenCafdMapStore, norm_mask_bin |
| `bmw_ai_bridge.ui_server` |     from bmw_ai_bridge.ui_server import create_ui_app |
| `xml.etree.ElementTree` |     import xml.etree.ElementTree as ET |
| `bmw_ai_bridge.mcp_helpers` |     from bmw_ai_bridge.mcp_helpers import parse_dtc_hex, validate_test_automation_target_binding |
| `bmw_ai_bridge.ui_events` |     from bmw_ai_bridge.ui_events import McpUiEventBus, check_ai_priority_shield |
| `gzip` |         import gzip |
| `bmw_ai_bridge.clients.ista_client` |             from bmw_ai_bridge.clients.ista_client import IstaDotNetClient |
| `bmw_ai_bridge.clients.esys_java_client` |             from bmw_ai_bridge.clients.esys_java_client import EsysJavaWorkerClient |
| `bmw_ai_bridge` |     from bmw_ai_bridge import arbiter as arb_mod |
| `bmw_ai_bridge.clients.esys_client` |     from bmw_ai_bridge.clients.esys_client import EsysClient, SAFE_AUX_PARAM_FLAGS |
| `zlib` |     import zlib |
| `bmw_ai_bridge.clients.ista_kb` |     from bmw_ai_bridge.clients.ista_kb import (
        _assess_model_validity,
        _decompress_capped,
        _detect_replace_bolt,
        _extract_doc_meta,
        _unique_doc_slug,
    ) |
| `asyncio` |     import asyncio |
| `bmw_ai_bridge.presets` |     from bmw_ai_bridge.presets import resolve_bmw_platform |

## 📁 Directory

This file is part of the **tests** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Comprehensive pytest-based test coverage organized as many focused test functions representing matrix rows and regression waves.
- Use of small fake/stub classes within tests to emulate networked or worker behavior for deterministic unit test execution.
- Defines canonical frozen sets and constants (tool classification sets, VIN/IP samples) used across many tests to ensure consistent test inputs.
- Integration with project runtime components via imports from bmw_ai_bridge (arbiter, orchestrator, safety, server, config) indicating tests exercise orchestration and safety APIs.

## Maintenance Notes

- Verify that all 40 tools are classified and that their contracts meet project invariants (test_matrix_01_all_40_tools_classified_and_contracts_valid).
- Assert that mutating vehicle entrypoints are blocked appropriately when preconditions (plan hash, vehicle state, VIN/IP drift, unresolved latches) are not satisfied (tests such as test_matrix_02_every_mutating_tool_blocks_live_without_valid_plan_hash and test_matrix_04_unsafe_vehicle_state_blocks_every_mutating_entrypoint).
- Provide wave-specific regression and audit test suites that lock fixes and invariants across multiple languages and subsystems (e.g. test_wave25_all_fixes_regression through test_wave33_to_39_part2_audit_fixes).
- Support test infrastructure needs with helpers and fakes: isolated environment setup, placeholder E-Sys.bat injection, canonical mutating entrypoint construction, and a fake subprocess runner for deterministic tasklist/netstat outputs.
- Include end-to-end and real-binary smoke tests that validate coding contracts and offline locking behavior for real BMW binaries and tools (e.g. test_coding_happy_path_esys2510_contract and test_real_binary_offline_e2e_golden_paths).


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `OFFLINE_READ_ONLY_TOOLS` | — | `frozenset({'bridge_doctor', 'ediabas_sgbd_catalog', 'ediabas_sgbd_inspect_deep', 'esys_ca…` |
| `LOCAL_WRITE_TOOLS` | — | `frozenset({'bridge_setup', 'esys_fdl_patch_ncd', 'ista_measures_plan', 'ista_test_automat…` |
| `LIVE_READ_ONLY_TOOLS` | — | `frozenset({'ediabas_live_telemetry', 'ista_vehicle_test', 'vehicle_connect', 'vehicle_dis…` |
| `MUTATING_VEHICLE_TOOLS` | — | `frozenset({'ediabas_clear_faults', 'ediabas_run_job', 'esys_coding_execute', 'esys_ecu_ad…` |
| `VIN_A` | — | `'WBA5R1C07LFH12345'` |
| `VIN_B` | — | `'WBXHT3C30G5E48324'` |
| `IP_A` | — | `'169.254.1.10'` |
| `IP_B` | — | `'169.254.2.99'` |



---

## Functions and Classes


### _make_isolated_env

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _make_isolated_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> tuple[ExecutionOrchestrator, dict[str, Any], dict[str, Path]]:
```

#### Description

Create and configure an isolated execution environment for tests: it prepares an ExecutionOrchestrator instance and associated configuration/state mappings in a temporary filesystem location, applying any monkeypatches needed for isolation.

This helper centralizes test setup so tests can run against a controlled, isolated environment.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Returns

**Type:** `tuple[ExecutionOrchestrator, dict[str, Any], dict[str, Path]]`

—

#### Complexity

Not analyzed

---



### _ensure_esys_bat_for_dry_run

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _ensure_esys_bat_for_dry_run(orch: ExecutionOrchestrator, tmp_path: Path) -> None:
```

#### Description

Create a placeholder E-Sys.bat file at a dry-run E-Sys path when no real E-Sys installation is available (such as on CI runners).

This ensures dry-run checks that only verify the existence of E-Sys.bat and construct commands succeed, while leaving real installations and real-binary checks that read esys_home unchanged.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `orch` | `ExecutionOrchestrator` | ✅ | — |
| `tmp_path` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### _build_mutating_entrypoints

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _build_mutating_entrypoints(files: dict[str, Path], *, vin: str = VIN_A, ip: str = IP_A) -> list[tuple[str, str, dict[str, Any]]]:
```

#### Description

Constructs a canonical list (matrix) of all 15 mutating live vehicle entrypoints used by the 11 mutating MCP tools.

Each entry encodes an entrypoint name, a target identifier, and a payload dict, built from the provided files and optional identifiers.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `files` | `dict[str, Path]` | ✅ | — |
| `vin` = `VIN_A` | `str` | ❌ | — |
| `ip` = `IP_A` | `str` | ❌ | — |

#### Returns

**Type:** `list[tuple[str, str, dict[str, Any]]]`

—

#### Complexity

Not analyzed

---



### test_matrix_01_all_40_tools_classified_and_contracts_valid

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_01_all_40_tools_classified_and_contracts_valid():
```

#### Description

This test verifies that the entire matrix of tools (all 40 entries) are properly classified and that their associated contracts are valid.

It ensures the invariant that every tool in the matrix has a classification and a valid contract representation.

#### Complexity

Not analyzed

---



### test_matrix_02_every_mutating_tool_blocks_live_without_valid_plan_hash

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_02_every_mutating_tool_blocks_live_without_valid_plan_hash(tmp_path, monkeypatch):
```

#### Description

This test verifies that every mutating tool in the invariant matrix prevents live execution when there is no valid plan hash.

It ensures the system blocks or refuses mutation operations in the absence of a correct plan validation token.


tmp_path is a pytest-provided temporary filesystem path for creating files or directories used during the test; monkeypatch is the pytest fixture used to modify or stub environment, settings, or functions during the test run.

This test function does not return a value; it asserts expected behavior and will raise an assertion error if the invariant is violated.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_03_unresolved_bus_latch_blocks_every_live_tool_and_allows_offline

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_03_unresolved_bus_latch_blocks_every_live_tool_and_allows_offline(tmp_path, monkeypatch):
```

#### Description

This test verifies the invariant behavior that an unresolved bus latch condition prevents all live tools from proceeding while still permitting offline operations.

It exercises the code path in tests/test_invariant_matrix.py to ensure unresolved bus latch state is handled correctly according to the matrix rules.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_04_unsafe_vehicle_state_blocks_every_mutating_entrypoint

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_04_unsafe_vehicle_state_blocks_every_mutating_entrypoint(tmp_path, monkeypatch, scenario, speed, gear, rpm):
```

#### Description

A parameterized pytest that verifies an 'unsafe vehicle' state prevents any mutating entrypoints from executing in the invariant matrix.

It runs the test across combinations provided by the decorators and asserts that every mutating operation is blocked given the provided scenario and vehicle state (speed, gear, rpm).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |
| `scenario` | `Unknown` | ✅ | — |
| `speed` | `Unknown` | ✅ | — |
| `gear` | `Unknown` | ✅ | — |
| `rpm` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_05_dual_dme_0x12_0x13_and_engine_sgbd_blocked_everywhere

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_05_dual_dme_0x12_0x13_and_engine_sgbd_blocked_everywhere(tmp_path, monkeypatch):
```

#### Description

This is a pytest test function that exercises an invariant matrix scenario involving two DME components (addresses 0x12 and 0x13) together with an engine named 'sgbd' that is blocked everywhere.

It sets up the test environment, likely using temporary filesystem state and monkeypatching, and verifies the system behavior or invariants for that specific configuration.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_06_foreign_vin_and_ip_drift_blocked_everywhere

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_06_foreign_vin_and_ip_drift_blocked_everywhere(tmp_path, monkeypatch):
```

#### Description

This test verifies the invariant behavior for scenario 06 where a foreign VIN combined with IP address drift should be blocked in all locations.

It exercises the system under those conditions and asserts that access or actions are denied everywhere as expected.


tmp_path is a pytest-provided temporary filesystem path used to create isolated files or directories for the test; monkeypatch is used to modify or stub out environment, configuration, or network behaviors required to simulate foreign VIN and IP drift conditions.

This is a test function and does not return a value (implicitly returns None).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_07_unknown_from_worker_auto_latches_every_live_ro_tool

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_07_unknown_from_worker_auto_latches_every_live_ro_tool(tmp_path, monkeypatch):
```

#### Description

This is a pytest test function that verifies that when an unknown value is received from a worker, the system automatically latches (locks) every live read-only tool in the matrix invariant implementation under test.

It exercises the relevant code paths and assertions to ensure the invariant behavior is correct.


This test does not return a value; it will pass or fail by raising assertion errors as part of the pytest framework (i.e., effectively returns None).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_08_static_source_and_java11_bytecode_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_08_static_source_and_java11_bytecode_invariants():
```

#### Description

This is a test function that verifies invariants for the test matrix named '08' which involves static source analysis combined with Java 11 bytecode.

It exercises checks or assertions to ensure the expected properties hold for that specific combination of static source and Java 11 bytecode inputs.

#### Complexity

Not analyzed

---



### test_matrix_09_findings_60_to_66_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_09_findings_60_to_66_invariants(tmp_path, monkeypatch):
```

#### Description

This is a pytest test function that verifies invariant behavior for findings numbered 60 through 66 in the matrix_09 test set.

It sets up a temporary filesystem environment and uses monkeypatching to replace or tamper with portions of the verification flow via two nested helpers (_fake_idr_java and _tamper_idr_after_verify) to exercise the desired conditions.


tmp_path is a pytest-provided temporary directory path used to create files and directories for the test; monkeypatch is the pytest fixture used to stub or replace functions and objects during the test (used here to inject the nested helper behaviors).

None (typical for pytest test functions — success is indicated by no exceptions).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### _fake_idr_java

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_idr_java(cmd, p=None, **kw):
```

#### Description

Simulates or fakes an invocation of an IDR-related Java command for use in tests.

The function stands in for a real Java/IDR invocation, producing a fake response or behavior that test code can use to validate invariant-matrix logic.


cmd is the command or invocation to simulate; p is an optional parameter (defaults to None) that may control aspects of the fake invocation; kw captures any additional keyword options passed to the fake runner.

Returns a simulated result of the fake Java/IDR invocation (e.g., fake output or result object) for use by the calling test code.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `Unknown` | ✅ | — |
| `p` = `None` | `Unknown` | ❌ | — |
| `kw` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### _tamper_idr_after_verify

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _tamper_idr_after_verify(*a, **kw):
```

#### Description

In a test context, this helper intentionally tampers with an IDR (identity/identifier) object after a verify step to simulate post-verification modification and exercise invariants related to such tampering.

It is used to create conditions where invariants should detect or respond to changes made after verification.


Accepts arbitrary positional and keyword arguments (*a, **kw) which allow callers to pass in the specific objects or context (such as the IDR to modify and any related test fixtures); the exact expected arguments are determined by the test that invokes it.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `a` | `Unknown` | ❌ | — |
| `kw` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### test_matrix_10_strict_mypy_ruff_and_guarded_plan_spec_kw_only

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_10_strict_mypy_ruff_and_guarded_plan_spec_kw_only():
```

#### Description

This is a unit test function that verifies the behavior of the invariant matrix scenario number 10 under strict mypy and ruff checks while exercising a guarded plan specification that uses keyword-only arguments.

It ensures the code paths and validations for that specific combination of linting/type-checking settings and guarded plan spec work as expected.

#### Complexity

Not analyzed

---



### test_matrix_11_findings_67_to_72_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_11_findings_67_to_72_invariants(tmp_path, monkeypatch):
```

#### Description

This is a pytest function that verifies the invariants for findings 67 through 72 in the test matrix 11.

It exercises the code path using two nested fake Java helpers (_fake_java and _fake_java_r71) to simulate external Java behavior and asserts the expected invariant outcomes.


tmp_path is the pytest-provided temporary filesystem path used to create files/directories for the test, and monkeypatch is used to replace or mock external calls and behavior (for example to inject the _fake_java helpers).

This test does not return a value; it passes if assertions succeed and fails by raising an assertion error.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### _fake_java

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_java(cmd: str, payload: dict[str, Any] | None = None, **kw: Any) -> dict[str, Any]:
```

#### Description

A test helper that simulates or dispatches a fake Java-like command for the invariant matrix tests.

It accepts a command string and an optional payload and returns a dictionary result used by the test suite.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `payload` = `None` | `dict[str, Any] | None` | ❌ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _fake_java_r71

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_java_r71(cmd: str, payload: dict[str, Any] | None = None, **kw: Any) -> dict[str, Any]:
```

#### Description

This helper function simulates or fakes a Java runtime/response for tests in test_invariant_matrix.test_matrix_11_findings_67_to_72_invariants.

It accepts a command string and optional payload and returns a dictionary representing the simulated response used by the test harness.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `payload` = `None` | `dict[str, Any] | None` | ❌ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### test_matrix_12_wave22_general_audit_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_12_wave22_general_audit_invariants(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs the Wave 22 set of general audit invariant tests across multiple subsystems including safety, server, OpenCAFDMap, cheatsheets, diagnostics, and the Web UI.

It sets up any needed test fixtures (including a nested _fake_tal_batch helper) and verifies that the various invariants for the matrix test 12 hold.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _fake_tal_batch

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_tal_batch(args: list[str], **kw: Any) -> dict[str, Any]:
```

#### Description

Constructs and returns a synthetic TAL (Target Acquisition List) batch structure for use in tests.

This helper accepts a list of string arguments and optional keyword data to build a dictionary that mimics the real batch payload used by the test suite.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _DummyIstaNet

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

Dummy implementation of an IstaNet-like callable used in tests to stand in for a real network implementation.

Serves as a test double inside tests/test_invariant_matrix.py, supporting the matrix invariants tests in test_matrix_12_wave22_general_audit_invariants by replacing the real network with a simplified, test-controlled object.

Responsibilities:
- Expose a callable interface via the call method so test code can invoke the dummy network.
- Act as a lightweight stand-in for the actual IstaNet implementation to isolate invariants being tested.
- Provide predictable, controllable behavior for use in audit-style unit tests within the module.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `call` | instance | Method call.<br>**Signature:** `def call(self, cmd: str, params: dict[str, Any] | None = None, **kw: Any) -> dict[str, Any]:` |

---



### call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def call(self, cmd: str, params: dict[str, Any] | None = None, **kw: Any) -> dict[str, Any]:
```

#### Description

This method issues a command to the dummy IstaNet instance (or simulates such an invocation) using a command string and optional parameters, collecting any additional keyword arguments.

It performs the operation associated with the given cmd and returns the resulting response as a dictionary.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` = `None` | `dict[str, Any] | None` | ❌ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### test_matrix_13_wave23_general_audit_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_13_wave23_general_audit_invariants(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs a suite of regression invariant checks for Wave 23 that verify consistent behavior across the C# worker, Python core, client libraries, data engines, the MCP server, and the Web UI.

It exercises cross-component scenarios to ensure the specified invariants hold after changes.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_matrix_14_wave24_freeze_invariants

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_matrix_14_wave24_freeze_invariants(tmp_path, monkeypatch):
```

#### Description

This is a pytest unit test that verifies invariant properties for a specific configuration labeled 'matrix 14 wave24' when the system is in a frozen state.

It sets up the necessary temporary filesystem and runtime environment, applies any required monkeypatches, runs the invariant checks for that matrix/wave combination, and asserts the expected outcomes.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Unknown` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### test_wave25_all_fixes_regression

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave25_all_fixes_regression(tmp_path: Path, monkeypatch):
```

#### Description

Runs the Wave 25 regression suite (W25-01..W25-08) across multiple targets including Java 11 PSdZ, the C# Worker, Core Python, Clients, and the Web UI.

It sets up any required test doubles (via the nested _fake_esys_java) and executes the grouped regression checks for this wave.


This test function does not return a value; it performs assertions as part of the test run.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### _FakeStat

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

Fake helper class used in the test suite to construct a simple stand-in statistic object.

Within tests/test_invariant_matrix.py, this class acts as a test fixture component to create predictable stat objects used by the tests in the test_wave25_all_fixes_regression suite. It helps isolate the behavior under test by replacing real statistic implementations with a lightweight fake.

Responsibilities:
- Provide a minimal, controllable statistic-like object that can be instantiated in tests.
- Expose an __init__ constructor that sets up the object for use in test scenarios.
- Serve as a deterministic substitute for more complex statistic objects to simplify test setup and assertions.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `__init__` | instance | Method __init__.<br>**Signature:** `def __init__(self, attrs: int, tag: int):` |

---



### __init__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __init__(self, attrs: int, tag: int):
```

#### Description

Constructor for the _FakeStat helper object that initializes a new instance with the provided integer attributes and tag values.

It stores the given attrs and tag on the instance for later use in tests.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `attrs` | `int` | ✅ | — |
| `tag` | `int` | ✅ | — |

#### Complexity

Not analyzed

---



### _fake_esys_java

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_esys_java(**kw):
```

#### Description

Helper function used by tests to create or configure a fake 'esys.java' fixture or object for use in the test_invariant_matrix.test_wave25_all_fixes_regression suite.

It accepts flexible keyword arguments to customize the fake environment or object created for test scenarios.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `kw` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### test_wave26_all_fixes_regression

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave26_all_fixes_regression(tmp_path: Path, monkeypatch):
```

#### Description

Runs the Wave 26 regression suite (tests W26-01 through W26-14) covering Java 11 PSdZ, Core Python, Arbiter, Diagnostics, Dictionaries, and Web UI to verify that all fixes for this wave remain working.

It coordinates the set of regression checks and includes a nested helper (_manual_6mt_call) for specific manual test invocation.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `Unknown` | ✅ | — |

#### Complexity

Not analyzed

---



### _manual_6mt_call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _manual_6mt_call(cmd, params=None, **_kw):
```

#### Description

Helper function used in tests to perform a manual "6mt" invocation.

It takes a command identifier and optional parameters, forwarding any additional keyword arguments to the underlying call to execute the requested test action.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `Unknown` | ✅ | — |
| `params` = `None` | `Unknown` | ❌ | — |
| `_kw` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### _SlowFakeIsta

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

A small test helper class that acts as a fake ISTA implementation which can be invoked.

Within tests/test_invariant_matrix.py, this class is a helper used by the test_wave26_all_fixes_regression suite to supply an ISTA-like object that tests can call. It isolates tests from the real ISTA implementation by providing a lightweight, invocable substitute.

Responsibilities:
- Expose a callable interface via the call method so instances can be invoked like a function.
- Serve as a test double that stands in for a real ISTA implementation in test scenarios.
- Provide predictable, controllable behavior when invoked to support assertions in tests.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `call` | instance | Method call.<br>**Signature:** `def call(self, cmd, params=None):` |

---



### call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def call(self, cmd, params=None):
```

#### Description

Handle or execute an operation identified by the cmd argument, optionally using additional parameters supplied via params.

This method acts as the callable interface on the _SlowFakeIsta object for issuing commands or requests.


Returns the result of processing the provided command; the exact return value and its type depend on the command and parameters supplied.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `Unknown` | ✅ | — |
| `params` = `None` | `Unknown` | ❌ | — |

#### Complexity

Not analyzed

---



### test_coding_happy_path_esys2510_contract

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_coding_happy_path_esys2510_contract(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs an end-to-end unit test that verifies the happy-path behavior and contract compatibility of E-Sys 25.10 related functions for producing and handling NCD_LIST filenames and executing coding.

It confirms filename canonicalization, safe defaults when patching NCDs, correct acceptance and staging of both canonical patched NCDs and Golden Backup NCDs, correct CAFD extraction rules, non-mutating tal-calculation behavior, and compatibility with the real esysCore.jar filename parsing routine.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _fake_java_call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_java_call(cmd: str, req: dict[str, Any], timeout_s: float = 120.0) -> dict[str, Any]:
```

#### Description

Simulate or perform a mock invocation of a Java-based operation within the test suite by taking a command string and a request payload, optionally bounded by a timeout, and producing a response mapping.

It is used in tests to emulate calling Java code and return a dictionary representing the Java-side response or result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `req` | `dict[str, Any]` | ✅ | — |
| `timeout_s` = `120.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _fake_batch

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_batch(args: list[str], **kw: Any) -> dict[str, Any]:
```

#### Description

Create and return a synthetic batch dictionary used in tests.

The function takes a list of string arguments and any additional keyword data, combines them into a dictionary structure that mimics a real batch, and returns that dictionary for use in test cases.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _fake_fail_talcalc

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_fail_talcalc(args: list[str], **kw: Any) -> dict[str, Any]:
```

#### Description

Act as a test helper that simulates running a talcalc command which fails.

Given the command arguments and optional keyword parameters, it returns a dictionary representing the failed invocation outcome (for use in unit tests).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### test_wave27_real_binary_happy_path_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave27_real_binary_happy_path_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs the Wave 27 regression suite that verifies all 19 real-binary happy-path fixes across Python, Java 11, and C# .NET 4.8.1.

The test uses helper nested functions (_fail_open, _fake_j, _fake_vcm_bkp) and test fixtures to exercise and confirm those fixes.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _fail_open

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fail_open(args: list[str], **kw: Any) -> dict[str, Any]:
```

#### Description

Helper function used in tests to simulate or handle a failure when opening something, likely invoked by test cases under test_wave27_real_binary_happy_path_fixes.

It accepts command-line style arguments and additional keyword options and returns a dictionary describing the simulated failure state or result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |
| `kw` | `Any` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _fake_j

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_j(cmd: str, req: dict[str, Any], timeout_s: float = 120.0) -> dict[str, Any]:
```

#### Description

Helper function used in tests to produce or simulate a response dictionary for a given command and request.

It accepts a command name and a request payload and returns a response mapping, optionally respecting a timeout.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `req` | `dict[str, Any]` | ✅ | — |
| `timeout_s` = `120.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _fake_vcm_bkp

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_vcm_bkp(cmd: str, req: dict[str, Any] | None = None, timeout_s: float = 120.0) -> dict[str, Any]:
```

#### Description

Helper function used in tests to simulate or stub a VCM backup command.

It accepts a command name and optional request payload, waits up to a timeout, and returns a simulated response as a dictionary.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `req` = `None` | `dict[str, Any] | None` | ❌ | — |
| `timeout_s` = `120.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### test_real_binary_offline_e2e_golden_paths

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_real_binary_offline_e2e_golden_paths(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Performs a zero-mock end-to-end offline smoke test using real BMW binary artifacts.

It runs an offline E-Sys tal calculation for a specific project and validates generated TAL XML, inspects and patches real PSdZData CAFD binary/coding files and performs roundtrip checks with VIN and did_filter differences, and verifies presence of specific telemetry jobs in ISTA+ .prg files.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_wave28_audit_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave28_audit_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Provides a permanent regression lock that verifies the 21 Wave 28 general-audit and real-binary fixes remain in place.

It sets up test conditions and uses nested helper functions to prevent loading real configurations and to fake EDIABAS calls while exercising the audit/fix logic.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _forbid_load_config

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _forbid_load_config(*_a: Any, **_kw: Any) -> Any:
```

#### Description

A test helper function intended to forbid or intercept attempts to load configuration during test execution.

It accepts any positional and keyword arguments and is used where configuration loading must be prevented or stubbed out.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_a` | `Any` | ❌ | — |
| `_kw` | `Any` | ❌ | — |

#### Returns

**Type:** `Any`

—

#### Complexity

Not analyzed

---



### _fake_ediabas_call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_ediabas_call(cmd: str, params: dict[str, Any], timeout_s: float = 30.0) -> dict[str, Any]:
```

#### Description

A test helper that simulates an EDIABAS command invocation for unit tests.

It accepts a command name, parameters and an optional timeout and returns a simulated response dictionary as if the real EDIABAS call were made.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` | `dict[str, Any]` | ✅ | — |
| `timeout_s` = `30.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _FakeUiNet

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

A lightweight test double that simulates a UI/network interface for the tests in this file.

Acts as a helper/test utility within tests/test_invariant_matrix.py, replacing or mocking the real UI/network behavior so the module's audit and invariant tests can run deterministically. It keeps tests isolated from external dependencies.

Responsibilities:
- Expose a callable interface (call) that test code can invoke to emulate a UI/network interaction.
- Return deterministic or controlled results that allow assertions to be made without relying on real external systems.
- Support the specific test scenarios in test_invariant_matrix.py by behaving as a predictable stand-in for the real UI/network component.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `call` | instance | Method call.<br>**Signature:** `def call(self, cmd: str, params: dict[str, Any], timeout_s: float = 10.0) -> dict[str, Any]:` |

---



### call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def call(self, cmd: str, params: dict[str, Any], timeout_s: float = 10.0) -> dict[str, Any]:
```

#### Description

Execute a named command against the fake UI/network object using the provided parameters and an optional timeout, and return the response as a dictionary.

It acts as a synchronous call interface that takes a command string, a parameters mapping, and a timeout in seconds and produces a dict result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` | `dict[str, Any]` | ✅ | — |
| `timeout_s` = `10.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### test_wave29_112_audit_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave29_112_audit_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Registers a permanent regression test that locks in fixes for the 2026-12-05 audit identified as the 112-finding, verifying all 17 priority-1 invariants plus the critical priority-2/priority-3 invariants.

It exercises the invariant matrix logic to ensure those specific audit-related issues remain fixed.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_wave30_113_to_164_audit_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave30_113_to_164_audit_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs the Wave 30 regression tests that validate fixes for issues numbered 113 through 164 across multiple components including core, server, KB, catalogs, UI, and worker services.

It exercises audit-related checks to ensure those past findings have been resolved.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_wave31_redteam_coding_vcm_safety_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave31_redteam_coding_vcm_safety_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Run the Wave 31 red-team regression tests that cover a collection of issues and checks (RT-1 through RT-8) related to coding, NCD, VCM, properties, EDIABAS, and the Arbiter.

The test function sets up a temporary filesystem environment and applies monkeypatching as needed to validate that recent safety fixes behave as expected.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_wave32_engine_comms_audit_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave32_engine_comms_audit_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs a regression test case (Wave 32) that verifies fixes across a 5-subagent engine/MCP/comms/E-Sys/ISTA audit involving 21 specific fixes.

The test uses temporary filesystem isolation and monkeypatching to exercise and validate the audit logic, and defines a nested helper _boom_pipe to support the test scenario.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _boom_pipe

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _boom_pipe() -> str:
```

#### Description

Internal helper function within the test module that performs a small, encapsulated operation named _boom_pipe; it is wrapped with the wrap_tool_errors decorator to convert or annotate any errors raised during its execution.

The function is intended for use only inside the test_invariant_matrix.test_wave32_engine_comms_audit_fixes namespace and provides a string result used by the tests.

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### test_wave33_to_39_part2_audit_fixes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_wave33_to_39_part2_audit_fixes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Runs a regression test suite for Waves 33-39 focusing on Part II (issues #165–#481) to verify key P1/P2 invariants.

The test likely exercises scenarios related to invariant checking and includes a nested helper (_same_prg_two_vins) to support those checks.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _FakeIsta

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

_FakeIsta is a small test helper class that provides a controllable stand-in for an Ista-like object used in tests.

Within tests/test_invariant_matrix.py this class functions as a lightweight test double used by the wave33_to_39_part2_audit_fixes tests to isolate logic under test from the real Ista dependency. It enables focused, deterministic unit tests by replacing the real component with a simple callable stub.

Responsibilities:
- Expose a call method that test code can invoke to simulate interactions with an Ista instance.
- Return predictable or configurable results from its call method so tests can drive different scenarios.
- Record or surface information about how it was invoked so assertions in tests can verify expected behavior.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `call` | instance | Method call.<br>**Signature:** `def call(self, cmd: str, params: dict | None = None) -> dict:` |

---



### call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def call(self, cmd: str, params: dict | None = None) -> dict:
```

#### Description

Simulates executing a command on a fake ISTA interface within tests: it accepts a command name and optional parameters, processes them, and produces a structured response.

This method is used to emulate the behavior of the real .call API during unit testing of invariant matrix code paths.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` = `None` | `dict | None` | ❌ | — |

#### Returns

**Type:** `dict`

—

#### Complexity

Not analyzed

---



### _same_prg_two_vins

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _same_prg_two_vins(cmd: str, params: dict | None = None, **_kw) -> dict:
```

#### Description

Helper function used in tests to run a command related to verifying that two VINs correspond to the same PRG (program) within the invariant matrix test suite.

It invokes the given command string with optional parameters and produces a dictionary result for use by the test routines.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` = `None` | `dict | None` | ❌ | — |
| `_kw` | `Unknown` | ❌ | — |

#### Returns

**Type:** `dict`

—

#### Complexity

Not analyzed

---



### _fake_runs

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _fake_runs(tasklist_out: str | list[str], netstat_out: str | None, calls: list[list[str]] | None = None) -> Any:
```

#### Description

Creates a fake subprocess.run implementation that simulates running Windows tasklist and netstat commands.

It serves the provided tasklist outputs (optionally a sequence) in order and returns the provided netstat output when appropriate, allowing tests to exercise code that invokes subprocess.run without actually running system commands.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tasklist_out` | `str | list[str]` | ✅ | — |
| `netstat_out` | `str | None` | ✅ | — |
| `calls` = `None` | `list[list[str]] | None` | ❌ | — |

#### Returns

**Type:** `Any`

—

#### Complexity

Not analyzed

---



### fake_run

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def fake_run(args: list[str], *_a: Any, **_kw: Any) -> subprocess.CompletedProcess[str]:
```

#### Description

A test helper that simulates running a process: it accepts command arguments and returns a CompletedProcess result object, allowing tests to exercise code paths that invoke subprocesses without launching real processes.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |
| `_a` | `Any` | ❌ | — |
| `_kw` | `Any` | ❌ | — |

#### Returns

**Type:** `subprocess.CompletedProcess[str]`

—

#### Complexity

Not analyzed

---



### test_klartext_cli_is_an_external_bus_holder

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_cli_is_an_external_bus_holder(monkeypatch: pytest.MonkeyPatch, image: str) -> None:
```

#### Description

This test verifies that the klartext CLI behaves as an external bus holder: it communicates using the HSFZ protocol on tester address 0xF4 (the same tester used by ISTA) and only remains active while it has control of the car.

It ensures the CLI's bus ownership and protocol usage are correct in that scenario.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |
| `image` | `str` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_blocks_only_while_connected_to_the_car

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_blocks_only_while_connected_to_the_car(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This test verifies that the klartext-mcp component remains loaded alongside the bridge and that it blocks while it holds TCP port 6801, ensuring that it fails closed (i.e., does not allow traffic when unavailable).

It ensures the component's behavior with respect to port ownership and failure mode.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_restart_between_snapshots_is_seen

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_restart_between_snapshots_is_seen(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Verifies that a klartext-mcp process which restarted (acquired a new PID) in the interval before netstat was executed is still treated as connected by the system.

It checks that the restart between snapshots does not cause the process to be overlooked as disconnected.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_restart_after_netstat_is_still_seen

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_restart_after_netstat_is_still_seen(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This test verifies behavior when a process identifier changes between system observations: netstat reports the old PID while a later tasklist shows only the new PID.

It ensures the connection is still considered active and never cleared in this scenario.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_pid_change_without_a_match_is_unknown

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_pid_change_without_a_match_is_unknown(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This is a test function that verifies the behavior of the invariants matrix handling for a Klartext MCP PID change when there is no matching record; specifically it asserts that such a PID change is classified as unknown.

The test uses pytest's monkeypatch fixture to simulate the environment or dependencies needed to trigger and observe this condition.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_netstat_without_a_tcp_table_is_unknown

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_netstat_without_a_tcp_table_is_unknown(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This is a unit test that verifies the behavior of the invariant matrix code when netstat output does not include a TCP table; specifically it asserts that the result is classified as unknown in that situation.

The test uses monkeypatching to simulate the netstat output and observe the module's response.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_restart_with_only_unrelated_sockets_is_unknown

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_restart_with_only_unrelated_sockets_is_unknown(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Checks that when a new klartext-mcp process ID appears but was never inspected for open sockets, the test asserts its socket-related state is unknown.

It verifies the invariant that an unexamined klartext-mcp PID cannot be classified based on unrelated socket information.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_esys_jvm_seen_only_in_the_later_tasklist_is_inspected

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_esys_jvm_seen_only_in_the_later_tasklist_is_inspected(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This is a unit test that verifies the behavior of the invariant matrix code when an 'esys_jvm' entry appears only in a later task list: it ensures that such an entry is still inspected by the logic under test.

The test sets up the environment (using monkeypatch) and asserts that the inspection occurs as expected.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_holder_started_during_the_check_is_seen

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_holder_started_during_the_check_is_seen(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

This test verifies that a holder (a klartext CLI process) which is started while the invariant check is running is detected and appears in the task list even if netstat continues to block.

It ensures the system under test notices processes that begin during the check window.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_unreadable_rows_are_never_clear

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_unreadable_rows_are_never_clear(monkeypatch: pytest.MonkeyPatch, tasklist_row: str, netstat_row: str) -> None:
```

#### Description

This is a test that verifies the invariant that rows classified as unreadable by the Klartext MCP logic are never marked as clear.

It uses parametrized inputs representing tasklist and netstat rows and uses monkeypatching to control the environment for the check.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |
| `tasklist_row` | `str` | ✅ | — |
| `netstat_row` | `str` | ✅ | — |

#### Complexity

Not analyzed

---



### test_klartext_mcp_localized_state_with_spaces_is_read

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_klartext_mcp_localized_state_with_spaces_is_read(monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Checks that when a state word in Klartext MCP is translated and contains a space, the translation process does not obscure or remove the identifier of the owning participant (PID).

The test verifies that spaces inside a localized/translated state string do not cause the owning PID to be hidden.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _ctx_arbiter

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _ctx_arbiter(tmp_path: Path, role: Any) -> Any:
```

#### Description

Set up and return a test 'arbiter' context or helper object for use in invariant matrix tests, using a temporary filesystem path and a specified role to configure behavior.

It prepares whatever context the tests need based on the provided role and tmp_path.


Returns an object (likely a context manager or arbiter helper) whose concrete type and behavior depend on the given role and is configured to use the provided temporary path.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `role` | `Any` | ✅ | — |

#### Returns

**Type:** `Any`

Returns an object (likely a context manager or arbiter helper) whose concrete type and behavior depend on the given role and is configured to use the provided temporary path.

#### Complexity

Not analyzed

---



### _edit_shared_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _edit_shared_context(path: Path, **changes: Any) -> None:
```

#### Description

Modify a shared context stored at the given filesystem path by applying the provided keyword changes.

The function opens or locates the context identified by path and updates its contents according to the key/value pairs passed as keyword arguments.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | `Path` | ✅ | — |
| `changes` | `Any` | ❌ | — |

#### Complexity

Not analyzed

---



### test_vehicle_context_follows_mcp_server

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_vehicle_context_follows_mcp_server(tmp_path: Path) -> None:
```

#### Description

This test verifies that the vehicle context in the invariant matrix is consistent with or follows the MCP (Message Control Plane) server behavior.

It likely sets up test files or a temporary environment using the provided temporary path and asserts that the vehicle context ordering or rules match those of the MCP server.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### test_cockpit_telemetry_never_reaches_write_gate_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_cockpit_telemetry_never_reaches_write_gate_context(tmp_path: Path) -> None:
```

#### Description

Checks that telemetry values recorded by the cockpit are not propagated back into the MCP server as fresh context, enforcing a one-way data flow.

The test verifies that cockpit-recorded data cannot become live context within the MCP server.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### test_vehicle_context_unknown_when_shared_file_not_trusted

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_vehicle_context_unknown_when_shared_file_not_trusted(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, fault: str) -> None:
```

#### Description

This is a parametrized pytest function that verifies the system marks a vehicle's context as unknown when a shared file is not trusted.

It likely sets up a temporary filesystem environment, monkeypatches behaviors (using a nested _denied helper) to simulate the untrusted shared file, and asserts the invariant matrix reacts by treating the vehicle context as unknown for the given fault scenario.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |
| `fault` | `str` | ✅ | — |

#### Complexity

Not analyzed

---



### _denied

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _denied(*_a: Any) -> None:
```

#### Description

A small helper function used in tests that acts as a no-op denial handler.

It is intended to be called with any positional arguments and performs no action.


Accepts any number of positional arguments of any type (captured as _a) which are ignored by the function.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_a` | `Any` | ❌ | — |

#### Complexity

Not analyzed

---



### test_shared_reading_never_looks_younger_than_it_is

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_shared_reading_never_looks_younger_than_it_is(tmp_path: Path) -> None:
```

#### Description

This is a test function that verifies a shared-reading operation does not appear to be younger than its actual state.

In other words, it asserts that any observed age or version from a shared reader is never reported as more recent than the true underlying data.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### test_vehicle_context_across_real_processes

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_vehicle_context_across_real_processes(tmp_path: Path) -> None:
```

#### Description

This test verifies that a vehicle-related context (likely some runtime or configuration state associated with a vehicle) is correctly preserved and accessible when code is executed across real OS-level processes.

It exercises cross-process behavior to ensure the invariant matrix handling of vehicle context remains consistent between processes.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### test_server_publishes_and_cockpit_follows_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def test_server_publishes_and_cockpit_follows_context(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
```

#### Description

Tests that in a production wiring scenario where a car is connected through the MCP server and a mid-poll event occurs, the cockpit drops its current sample.

The test verifies that the server publishing while the cockpit is mid-poll causes the cockpit to follow the updated context and discard its in-progress sample.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tmp_path` | `Path` | ✅ | — |
| `monkeypatch` | `pytest.MonkeyPatch` | ✅ | — |

#### Complexity

Not analyzed

---



### _Net

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

_Net is a small callable helper class used in the test to encapsulate a callable network-like object.

Within tests/test_invariant_matrix.py, _Net functions as a helper or stub used by the surrounding test (test_server_publishes_and_cockpit_follows_context) to provide a callable object that the test can invoke to simulate or coordinate parts of the interaction under test.

Responsibilities:
- Expose a callable interface via its call method so instances can be invoked like a function.
- Serve as a lightweight stand-in or handler within the test for components that need to be called during the test scenario.
- Provide a single, centralized place in the test to route or process invocation logic used by the test flow.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `call` | instance | Method call.<br>**Signature:** `def call(self, cmd: str, params: dict[str, Any], timeout_s: float = 10.0) -> dict[str, Any]:` |

---



### call

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def call(self, cmd: str, params: dict[str, Any], timeout_s: float = 10.0) -> dict[str, Any]:
```

#### Description

Send a command identified by cmd together with a parameters dictionary to a remote endpoint or mock network layer, wait for a reply up to timeout_s seconds, and return the received response as a dictionary.

It encapsulates a synchronous request/response interaction on the _Net helper used in the test.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cmd` | `str` | ✅ | — |
| `params` | `dict[str, Any]` | ✅ | — |
| `timeout_s` = `10.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
