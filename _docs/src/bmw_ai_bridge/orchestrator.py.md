<!-- METADATA: {"source_path": "src/bmw_ai_bridge/orchestrator.py", "source_sha": "e85e8268edf4a9933ad82c985dfa5676c7712050", "extraction_quality": "full_ast", "model": "gpt-5-mini", "generated_at": "2026-12-30T04:14:32Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "src/bmw_ai_bridge/orchestrator.py",
  "source_hash": "a44a63049f3d6d81dbfdbe520f0ffa28b7014684587eb84deea7f26388575d04",
  "last_updated": "2026-12-30T04:13:37.241033+00:00",
  "git_sha": "e85e8268edf4a9933ad82c985dfa5676c7712050",
  "tokens_used": 21135,
  "complexity_score": 10,
  "estimated_review_time_minutes": 60,
  "external_dependencies": [
    "__future__",
    "hashlib",
    "os",
    "re",
    "shutil",
    "tempfile",
    "time",
    "xml.etree.ElementTree",
    "collections.abc",
    "dataclasses",
    "pathlib",
    "typing"
  ]
}
```

</details>

[Documentation Home](../../README.md) > [src](../README.md) > [bmw_ai_bridge](./README.md) > **orchestrator**

---

# orchestrator.py

> **File:** `src/bmw_ai_bridge/orchestrator.py`

![Complexity: High](https://img.shields.io/badge/Complexity-High-red) ![Review Time: 60min](https://img.shields.io/badge/Review_Time-60min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements the central execution orchestration logic used by MCP tools, CLI, and potential UIs to coordinate potentially mutating operations against vehicle buses and local files. It provides a single ExecutionOrchestrator class that ties together safety gating, arbitration (via a VehicleBusArbiter and BusOwner concepts), and worker invocation using one-shot, grant-based execution objects. Several dataclasses encapsulate runtime concepts: GuardedPlanSpec describes a canonical mutating operation routed through the orchestrator, LiveExecutionGrant represents a one-shot grant presented to worker callables after safety checks and plan hashing, and ResolvedExecutionContext holds resolved runtime context for an execution.

In addition to orchestration, the module contains a number of filesystem and result-inspection utilities. These include safe_file_sha for deterministic SHA-256 computations over files or directory trees (with fail-closed behavior for unreadable or symlinked paths), a collection of helpers to detect and reject reparse points, symlinks and junctions, and several recursive detectors (_collect_nested_step_failures, _detect_unresolved_execution) that examine nested step/result structures for failures or unresolved outcomes. The module also integrates with Esys client implementations and an Esys Java worker client for platform-specific operations.

## Dependencies

### External Dependencies

| Module | Usage |
| --- | --- |
| `__future__` | from __future__ import annotations |
| `hashlib` | import hashlib |
| `os` | import os |
| `re` | import re |
| `shutil` | import shutil |
| `tempfile` | import tempfile |
| `time` | import time |
| `xml.etree.ElementTree` | import xml.etree.ElementTree as ET |
| `collections.abc` | from collections.abc import Mapping |
| `dataclasses` | from dataclasses import dataclass, field |
| `pathlib` | from pathlib import Path |
| `typing` | from typing import Any, Callable |

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `arbiter` | from .arbiter import _DEFAULT_MUTEX_NAME, BusOwner, UnresolvedExecutionError, VehicleBusArbiter |
| `clients.esys_client` | from .clients.esys_client import EsysClient, resolve_installed_esys_project |
| `clients.esys_java_client` | from .clients.esys_java_client import EsysJavaWorkerClient |
| `clients.ista_client` | from .clients.ista_client import IstaDotNetClient |
| `clients.ista_kb` | from .clients.ista_kb import IstaKnowledgeBase |
| `config` | from .config import BridgeConfig |
| `diagnostics` | from .diagnostics import EdiabasScanner, is_unresolved_response |
| `presets` | from .presets import resolve_bmw_platform |
| `safety` | from .safety import OperationRisk, PreflightResult, SafetyGate, _extract_sgbd_stem, normalize_ecu_hex, sha256_file |

## 📁 Directory

This file is part of the **bmw_ai_bridge** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Extensive use of dataclasses to model execution-related state and grants
- Defensive filesystem handling: fail-closed checks against symlinks, junctions, and Windows reparse points
- Recursive traversal utilities to inspect nested result structures for failures or unresolved outcomes
- Separation of orchestration logic from platform-specific clients (EsysClient, EsysJavaWorkerClient) and an arbiter for vehicular bus ownership

## Maintenance Notes

- Coordinate execution of mutating vehicle operations through ExecutionOrchestrator, integrating safety gates, plan hashing, and arbiter-based ownership.
- Represent execution concepts and metadata using dataclasses: GuardedPlanSpec, LiveExecutionGrant, and ResolvedExecutionContext.
- Provide robust filesystem utilities that compute deterministic SHA-256 hashes for files and directories and refuse unsafe paths (symlinks, junctions, reparse points).
- Expose recursive detectors to find nested step failures or unresolved execution outcomes within structured result payloads.
- Integrate with Esys client implementations and the VehicleBusArbiter to resolve installed projects and manage access to vehicle buses.


---

## Functions and Classes


### _is_serial_interface

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_serial_interface(iface: str) -> bool:
```

#### Description

Determine whether the provided interface name refers to a serial interface.

The function examines the string iface and returns True if it matches the criteria for a serial interface name, otherwise False.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `iface` | `str` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _interface_family

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _interface_family(iface: str) -> str:
```

#### Description

Determine and return a string representing the network interface family for the given interface name.

The function takes an interface identifier and derives the appropriate family label or category as a string.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `iface` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### _is_benign_cloud_reparse_tag

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_benign_cloud_reparse_tag(tag: int) -> bool:
```

#### Description

Determines whether a given Windows reparse tag corresponds to a non-redirecting Cloud Files / OneDrive placeholder.

It returns True only when the tag represents a benign cloud placeholder reparse tag and False otherwise.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tag` | `int` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _is_reparse_point_path

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_reparse_point_path(p: Path) -> bool:
```

#### Description

Determine whether the given filesystem Path refers to a reparse point (for example a Windows symbolic link, junction, or other reparse-point-based object).

The function inspects the provided Path and returns True if it is a reparse point and False otherwise.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `p` | `Path` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _assert_no_symlink_or_junction

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _assert_no_symlink_or_junction(p: Path, label: str = 'artifact path') -> None:
```

#### Description

Checks a filesystem path and rejects unsafe or special path syntaxes and filesystem objects.

Specifically, it ensures that the given path and every ancestor do not use alternate data streams, device or reserved names, symlinks, junctions, or other reparse points, raising an error if any are found.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `p` | `Path` | ✅ | — |
| `label` = `'artifact path'` | `str` | ❌ | — |

#### Complexity

Not analyzed

---



### _is_compatible_cached_target

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_compatible_cached_target(requested_iface: str, cached_iface: str, cached_target: str) -> bool:
```

#### Description

Checks whether a cached target (identified by cached_target) that was registered or recorded with a particular interface string (cached_iface) is compatible with the interface currently being requested (requested_iface).

Essentially, it decides if the cached entry can be reused for the new request based on interface compatibility rules.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `requested_iface` | `str` | ✅ | — |
| `cached_iface` | `str` | ✅ | — |
| `cached_target` | `str` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### safe_file_sha

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def safe_file_sha(path_str: str) -> str:
```

#### Description

Computes a deterministic SHA-256 digest for the given filesystem path.

If the path is a file, it hashes the file contents; if it is a directory, it hashes the directory tree deterministically. The function fails closed by raising OSError for unreadable files or when encountering symlinks/junctions.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path_str` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### extract_series_from_fa

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def extract_series_from_fa(fa_xml_path: str) -> str:
```

#### Description

Read an FA-format XML file at the given path and extract a series identifier or series string from its contents, returning that extracted series.

The function takes the file path to the FA XML and returns the resulting series as a string.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `fa_xml_path` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### ResolvedExecutionContext

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 10](https://img.shields.io/badge/Attributes-10-blue)

#### Description

ResolvedExecutionContext is a dataclass that encapsulates the resolved runtime state needed to execute or orchestrate operations for a vehicle.

Within the orchestrator module, this dataclass represents the central execution context object that other orchestration logic consumes to determine how to interact with a specific vehicle instance. It acts as the canonical bundle of runtime inputs and metadata used throughout orchestration workflows.

Responsibilities:
- Provide a compact, typed container for vehicle identity and configuration (vin, project, interface, enet_ip).
- Carry key telemetry values and provenance (voltage_v, rpm, telemetry_verified, telemetry_source) necessary for runtime logic or decision making.
- Convey vehicle metadata such as drivetrain and vehicle_info alongside network/interface information for orchestration components.
- Serve as a stable, immutable-like record of the resolved execution context that can be passed between functions or components in the orchestrator.

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `vin` (class) | `str` | 🔓 public | Class attribute vin |
| `voltage_v` (class) | `float | None` | 🔓 public | Class attribute voltage_v |
| `rpm` (class) | `float | None` | 🔓 public | Class attribute rpm |
| `enet_ip` (class) | `str` | 🔓 public | Class attribute enet_ip |
| `interface` (class) | `str` | 🔓 public | Class attribute interface |
| `project` (class) | `str` | 🔓 public | Class attribute project |
| `vehicle_info` (class) | `str` | 🔓 public | Class attribute vehicle_info |
| `drivetrain` (class) | `str` | 🔓 public | Class attribute drivetrain |
| `telemetry_verified` (class) | `bool | None` | 🔓 public | Class attribute telemetry_verified |
| `telemetry_source` (class) | `str` | 🔓 public | Class attribute telemetry_source |

---



### LiveExecutionGrant

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 9](https://img.shields.io/badge/Attributes-9-blue)

#### Description

Represents a verified, one-shot execution grant that is handed to worker callables after they pass SafetyGate checks and a matching plan_hash.

Acts as the immutable data container produced by the orchestrator's verification flow, serving as the authoritative token given to worker callables so they can safely perform a single live execution with known permissions and verified artifacts.

Responsibilities:
- Convey the plan identity (plan_hash) and vehicle identifier (vin) that this grant applies to.
- Record the assessed operation risk (risk) so workers can make informed runtime decisions.
- Indicate allowed side effects via booleans (allow_dme_write, allow_mutating_ta) to restrict mutating operations.
- Provide integrity metadata for code and data used during execution through artifact_hashes and verified snapshot collections (verified_snapshots, verified_snapshot_lists, verified_path_map).

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `plan_hash` (class) | `str` | 🔓 public | Class attribute plan_hash |
| `risk` (class) | `OperationRisk` | 🔓 public | Class attribute risk |
| `vin` (class) | `str` | 🔓 public | Class attribute vin |
| `allow_dme_write` (class) | `bool` | 🔓 public | Class attribute allow_dme_write |
| `allow_mutating_ta` (class) | `bool` | 🔓 public | Class attribute allow_mutating_ta |
| `artifact_hashes` (class) | `dict[str, Any]` | 🔓 public | Class attribute artifact_hashes<br>**Default:** `field(default_factory=dict)` |
| `verified_snapshots` (class) | `dict[str, str]` | 🔓 public | Class attribute verified_snapshots<br>**Default:** `field(default_factory=dict)` |
| `verified_snapshot_lists` (class) | `dict[str, list[str]]` | 🔓 public | Class attribute verified_snapshot_lists<br>**Default:** `field(default_factory=dict)` |
| `verified_path_map` (class) | `dict[str, str]` | 🔓 public | Class attribute verified_path_map<br>**Default:** `field(default_factory=dict)` |

---



### GuardedPlanSpec

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 35](https://img.shields.io/badge/Attributes-35-blue)

#### Description

GuardedPlanSpec is a dataclass that provides a canonical, strongly-typed specification for any mutating vehicle operation routed through the ExecutionOrchestrator.

As a dataclass in the orchestrator module, GuardedPlanSpec acts as the canonical payload that ExecutionOrchestrator and related components use to validate, plan, and execute mutating vehicle operations. It centralizes all operation parameters, target details, and safety guards so the rest of the module can enforce policy and drive execution deterministically.

Responsibilities:
- Carry identifying and routing information for a requested mutating operation (audit_event, op, vin, interface, enet_ip, project, vehicle_info).
- Describe target selection for the operation, including ECUs, CAFD IDs, SGBDs and jobs (target_ecus_hex, target_cafd_ids, target_sgbd, fallback_sgbd, target_sgbds, target_job, target_jobs).
- Encode safety and permission flags that gate mutating behavior (confirm_vehicle_stationary_pn_brake, allow_dme_flash, safe_dme_maintenance, allow_dme_write_override, allow_mutating_ta, emergency_abort).
- Specify runtime constraints and vehicle state expectations required for safe execution (allow_engine_running, engine_running_rpm_window, vehicle_speed_kmh, gear_position, require_rpm, bus_owner, bus_operation, risk).

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `audit_event` (class) | `str` | 🔓 public | Class attribute audit_event |
| `op` (class) | `str` | 🔓 public | Class attribute op |
| `risk` (class) | `OperationRisk` | 🔓 public | Class attribute risk |
| `bus_owner` (class) | `BusOwner` | 🔓 public | Class attribute bus_owner |
| `bus_operation` (class) | `str` | 🔓 public | Class attribute bus_operation |
| `confirm_vehicle_stationary_pn_brake` (class) | `bool` | 🔓 public | Class attribute confirm_vehicle_stationary_pn_brake |
| `vin` (class) | `str` | 🔓 public | Class attribute vin<br>**Default:** `''` |
| `interface` (class) | `str` | 🔓 public | Class attribute interface<br>**Default:** `'ENET'` |
| `enet_ip` (class) | `str` | 🔓 public | Class attribute enet_ip<br>**Default:** `''` |
| `project` (class) | `str` | 🔓 public | Class attribute project<br>**Default:** `''` |
| `vehicle_info` (class) | `str` | 🔓 public | Class attribute vehicle_info<br>**Default:** `''` |
| `fa_xml_for_target` (class) | `str` | 🔓 public | Class attribute fa_xml_for_target<br>**Default:** `''` |
| `use_server` (class) | `bool` | 🔓 public | Class attribute use_server<br>**Default:** `False` |
| `target_ecus_hex` (class) | `list[str]` | 🔓 public | Class attribute target_ecus_hex<br>**Default:** `field(default_factory=list)` |
| `target_cafd_ids` (class) | `list[str]` | 🔓 public | Class attribute target_cafd_ids<br>**Default:** `field(default_factory=list)` |
| `target_sgbd` (class) | `str` | 🔓 public | Class attribute target_sgbd<br>**Default:** `''` |
| `fallback_sgbd` (class) | `str` | 🔓 public | Class attribute fallback_sgbd<br>**Default:** `''` |
| `target_sgbds` (class) | `list[str]` | 🔓 public | Class attribute target_sgbds<br>**Default:** `field(default_factory=list)` |
| `target_job` (class) | `str` | 🔓 public | Class attribute target_job<br>**Default:** `''` |
| `target_jobs` (class) | `list[str]` | 🔓 public | Class attribute target_jobs<br>**Default:** `field(default_factory=list)` |
| `allow_dme_flash` (class) | `bool` | 🔓 public | Class attribute allow_dme_flash<br>**Default:** `False` |
| `safe_dme_maintenance` (class) | `bool` | 🔓 public | Class attribute safe_dme_maintenance<br>**Default:** `False` |
| `allow_dme_write_override` (class) | `bool | None` | 🔓 public | Class attribute allow_dme_write_override<br>**Default:** `None` |
| `allow_mutating_ta` (class) | `bool` | 🔓 public | Class attribute allow_mutating_ta<br>**Default:** `False` |
| `allow_engine_running` (class) | `bool` | 🔓 public | Class attribute allow_engine_running<br>**Default:** `False` |
| `engine_running_rpm_window` (class) | `tuple[float, float] | None` | 🔓 public | Class attribute engine_running_rpm_window<br>**Default:** `None` |
| `vehicle_speed_kmh` (class) | `float | None` | 🔓 public | Class attribute vehicle_speed_kmh<br>**Default:** `None` |
| `gear_position` (class) | `str` | 🔓 public | Class attribute gear_position<br>**Default:** `''` |
| `emergency_abort` (class) | `bool` | 🔓 public | Class attribute emergency_abort<br>**Default:** `False` |
| `require_rpm` (class) | `bool` | 🔓 public | Class attribute require_rpm<br>**Default:** `True` |
| `require_measured_telemetry` (class) | `bool` | 🔓 public | Class attribute require_measured_telemetry<br>**Default:** `True` |
| `artifact_paths` (class) | `Mapping[str, str | list[str]]` | 🔓 public | Class attribute artifact_paths<br>**Default:** `field(default_factory=dict)` |
| `extra_plan_fields` (class) | `dict[str, Any]` | 🔓 public | Class attribute extra_plan_fields<br>**Default:** `field(default_factory=dict)` |
| `blocked_message` (class) | `str` | 🔓 public | Class attribute blocked_message<br>**Default:** `''` |
| `ttl_s` (class) | `float` | 🔓 public | Class attribute ttl_s<br>**Default:** `900.0` |

---



### _collect_nested_step_failures

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _collect_nested_step_failures(res: dict[str, Any], *, max_depth: int = 12) -> list[str]:
```

#### Description

Recursively walk the given result structure and collect identifiers/paths of any nested sub-step (either a dict entry or a list element) whose 'ok' value is False.

The traversal includes guards against excessive recursion depth and cycles to avoid infinite loops.


res is the top-level mapping to scan for nested sub-steps; max_depth controls how deep the recursive walk will go before stopping to protect against too-deep or pathological structures.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `res` | `dict[str, Any]` | ✅ | — |
| `max_depth` = `12` | `int` | ❌ | — |

#### Returns

**Type:** `list[str]`

—

#### Complexity

Not analyzed

---



### _walk

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _walk(obj: Any, path: str, depth: int) -> None:
```

#### Description

Recursively traverses a nested object structure starting from obj to inspect or collect information about nested step failures, tracking the current location with path and limiting recursion via depth.

It is an internal helper used by _collect_nested_step_failures to walk through containers and nested items to find relevant failure details.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `obj` | `Any` | ✅ | — |
| `path` | `str` | ✅ | — |
| `depth` | `int` | ✅ | — |

#### Complexity

Not analyzed

---



### _detect_unresolved_execution

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _detect_unresolved_execution(res: dict[str, Any], *, max_depth: int = 12) -> dict[str, Any] | None:
```

#### Description

Recursively scans a nested result mapping to find outcomes that indicate an unresolved execution (such as UNKNOWN, process_left_running, or timeout) at any nesting depth.

It walks the structure up to a configurable depth to detect and return such unresolved result entries.


res is the nested dictionary to inspect for unresolved execution markers; max_depth limits how deep the recursive search will go to avoid excessively deep or infinite traversal.

Returns the dictionary entry representing the first detected unresolved execution when found, or None if no unresolved outcomes are present within the allowed depth.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `res` | `dict[str, Any]` | ✅ | — |
| `max_depth` = `12` | `int` | ❌ | — |

#### Returns

**Type:** `dict[str, Any] | None`

Returns the dictionary entry representing the first detected unresolved execution when found, or None if no unresolved outcomes are present within the allowed depth.

#### Complexity

Not analyzed

---



### _walk

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _walk(obj: Any, depth: int) -> dict[str, Any] | None:
```

#### Description

Recursively inspects or traverses the given object to locate and collect information about unresolved execution items, building and returning a mapping of findings.

The function uses the provided depth to control or record the recursion level and returns a dictionary of collected data or None if nothing of interest is found.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `obj` | `Any` | ✅ | — |
| `depth` | `int` | ✅ | — |

#### Returns

**Type:** `dict[str, Any] | None`

—

#### Complexity

Not analyzed

---



### ExecutionOrchestrator

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 19](https://img.shields.io/badge/Methods-19-blue)

#### Description

ExecutionOrchestrator is a single, unified coordinator that enforces a consistent security and execution pipeline for all mutating and read-only vehicle operations.

This class is the central orchestration component in the module, consolidating security, safety, arbitration, and audit workflows for all interactions with the vehicle. It acts as the single point of control for building, authorizing, and executing canonical plans and for providing guarded access to the vehicle bus.

Responsibilities:
- Enforce pre-call and post-call bus guards to prevent operations while an unresolved bus latch is active and to auto-latch the bus on UNKNOWN or detached live outcomes (_bus_guard_pre_live, _bus_guard_on_unresolved, latch_unresolved_result).
- Resolve and validate live and trusted telemetry/contexts with bounded freshness and special-case caps for sensitive operations (_effective_telemetry_max_age, fresh_vehicle_ctx, resolve_esys_target, resolve_live_ctx, resolve_trusted_live_ctx).
- Construct canonical, tamper-evident execution payloads that bind all parameters and compute SHA-256s of referenced artifact files (build_canonical_plan_payload), and manage two-phase plan authorization, listing, and revocation (execute_guarded, list_execution_plans, revoke_execution_plan).
- Manage exclusive vehicle bus arbitration, worker lease acquisition and detachment, and provide guarded execution wrappers for both mutating and read-only operations (_detach_active_worker_for_latch, _install_client_bus_guards, execute_guarded, execute_readonly).
- Provide auxiliary tooling integration such as creating an EdiabasScanner wired to the orchestrator's clients and fail-closed arbiter, and lifecycle management (make_scanner, protected_dme_addrs, close).

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `__init__` | instance | Method __init__.<br>**Signature:** `def __init__(self, cfg: BridgeConfig, *, arbiter: VehicleBusArbiter | None = None, safety: SafetyGate | None = None, ista_kb: IstaKnowledgeBase | None = None, ista_net: IstaDotNetClient | None = None, esys_cli: EsysClient | None = None, esys_java: EsysJavaWorkerClient | None = None) -> None:` |
| `latch_unresolved_result` | instance | Single Source of Truth for latching UNKNOWN/left-running live results without clobbering an existing latch.<br>**Signature:** `def latch_unresolved_result(self, res: Any, *, owner: str, operation: str, default_proc: str = '', vin_hint: str = '', stage_dir_path: str = '') -> dict[str, Any] | None:` |
| `protected_dme_addrs` | instance | Method protected_dme_addrs.<br>**Signature:** `def protected_dme_addrs(self) -> list[str]:` |
| `fresh_vehicle_ctx` | instance | Method fresh_vehicle_ctx.<br>**Signature:** `def fresh_vehicle_ctx(self, vin: str = '', max_age_s: float = 300.0, voltage_max_age_s: float = 15.0, rpm_max_age_s: float = 15.0) -> dict[str, Any]:` |
| `resolve_esys_target` | instance | Method resolve_esys_target.<br>**Signature:** `def resolve_esys_target(self, *, project: str = '', vehicle_info: str = '', fa_xml_path: str = '', vin: str = '') -> tuple[str, str]:` |
| `resolve_live_ctx` | instance | Method resolve_live_ctx.<br>**Signature:** `def resolve_live_ctx(self, *, vin: str = '', voltage_v: float | None = None, rpm: float | None = None, enet_ip: str = '', interface: str = '', voltage_max_age_s: float = 15.0) -> tuple[str, float | None, float | None, str]:` |
| `resolve_trusted_live_ctx` | instance | Method resolve_trusted_live_ctx.<br>**Signature:** `def resolve_trusted_live_ctx(self, *, vin: str = '', voltage_v: float | None = None, rpm: float | None = None, enet_ip: str = '', interface: str = '', for_live_write: bool = False, require_rpm: bool = True, require_measured: bool = True, risk: OperationRisk = 'coding') -> tuple[str, float | None, float | None, str, bool | None, str]:` |
| `build_canonical_plan_payload` | instance | Builds a complete, tamper-evident canonical plan payload binding ALL execution parameters & file SHA-256s.<br>**Signature:** `def build_canonical_plan_payload(self, spec: GuardedPlanSpec, ctx: ResolvedExecutionContext, *, snapshot_paths: dict[str, str] | None = None, snapshot_lists: dict[str, list[str]] | None = None) -> dict[str, Any]:` |
| `execute_guarded` | instance | Unified two-phase guarded execution pipeline for ALL mutating vehicle operations.<br>**Signature:** `def execute_guarded(self, spec: GuardedPlanSpec, *, dry_run: bool, confirm_plan_hash: str = '', voltage_v: float | None = None, rpm: float | None = None, dry_run_fn: Callable[[ResolvedExecutionContext, PreflightResult], dict[str, Any]], live_fn: Callable[[ResolvedExecutionContext, PreflightResult, LiveExecutionGrant], dict[str, Any]], extra_block_details: Callable[[ResolvedExecutionContext], dict[str, Any]] | None = None) -> dict[str, Any]:` |
| `make_scanner` | instance | Creates a unified EdiabasScanner wired to this orchestrator's ISTA client, KB, and fail-closed bus arbiter.<br>**Signature:** `def make_scanner(self, *, owner: BusOwner = 'ediabas', vin_hint: str = '') -> EdiabasScanner:` |
| `execute_readonly` | instance | Single unified bus-lease wrapper for ALL read-only live vehicle operations (mirroring execute_guarded for writes).<br>**Signature:** `def execute_readonly(self, *, owner: BusOwner, operation: str, fn: Callable[[], Any], interface: str = 'ENET', target_ip: str = '', vin: str = '', use_esys_server: bool = False, default_process_name: str = '') -> Any:` |
| `list_execution_plans` | instance | Method list_execution_plans.<br>**Signature:** `def list_execution_plans(self, *, include_finished: bool = False) -> dict[str, Any]:` |
| `revoke_execution_plan` | instance | Method revoke_execution_plan.<br>**Signature:** `def revoke_execution_plan(self, plan_hash: str) -> dict[str, Any]:` |
| `close` | instance | Method close.<br>**Signature:** `def close(self) -> None:` |

##### Protected Methods

| Method | Type | Description |
| --- | --- | --- |
| `_bus_guard_pre_live` | instance | By-construction pre-call guard: blocks EVERY live vehicle call while an unresolved bus latch is active.<br>**Signature:** `def _bus_guard_pre_live(self, engine: str, cmd: str, params: dict[str, Any]) -> None:` |
| `_bus_guard_on_unresolved` | instance | By-construction post-call auto-latch: immediately latches the bus on ANY UNKNOWN / detached live outcome.<br>**Signature:** `def _bus_guard_on_unresolved(self, engine: str, cmd: str, params: dict[str, Any], res: dict[str, Any]) -> None:` |
| `_install_client_bus_guards` | instance | Method _install_client_bus_guards.<br>**Signature:** `def _install_client_bus_guards(self) -> None:` |
| `_effective_telemetry_max_age` | instance | Returns strict bounded telemetry TTL (default 15s, hard cap 30s; flash/security_lifecycle hard cap 10s).<br>**Signature:** `def _effective_telemetry_max_age(self, risk: OperationRisk = 'coding') -> float:` |
| `_detach_active_worker_for_latch` | instance | Thread-safely captures & detaches the active (or just-detached) worker for the matching transport channel.<br>**Signature:** `def _detach_active_worker_for_latch(self, bus_owner: str, *, interface: str = '', default_proc_name: str = '', close_stdin: bool = True) -> tuple[int | None, str]:` |

---



### __init__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __init__(self, cfg: BridgeConfig, *, arbiter: VehicleBusArbiter | None = None, safety: SafetyGate | None = None, ista_kb: IstaKnowledgeBase | None = None, ista_net: IstaDotNetClient | None = None, esys_cli: EsysClient | None = None, esys_java: EsysJavaWorkerClient | None = None) -> None:
```

#### Description

Initializes a new ExecutionOrchestrator instance using the provided BridgeConfig and optional subsystem clients and gates.

It wires together or records the provided VehicleBusArbiter, SafetyGate, ISTA knowledge/base and network clients, and ESys clients so the orchestrator can coordinate vehicle-related operations.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cfg` | `BridgeConfig` | ✅ | — |
| `arbiter` = `None` | `VehicleBusArbiter | None` | ❌ | — |
| `safety` = `None` | `SafetyGate | None` | ❌ | — |
| `ista_kb` = `None` | `IstaKnowledgeBase | None` | ❌ | — |
| `ista_net` = `None` | `IstaDotNetClient | None` | ❌ | — |
| `esys_cli` = `None` | `EsysClient | None` | ❌ | — |
| `esys_java` = `None` | `EsysJavaWorkerClient | None` | ❌ | — |

#### Complexity

Not analyzed

---



### _bus_guard_pre_live

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _bus_guard_pre_live(self, engine: str, cmd: str, params: dict[str, Any]) -> None:
```

#### Description

This is a pre-call guard that prevents any operation targeted at a live vehicle from proceeding whenever there is an unresolved bus latch.

It enforces a by-construction safety check to block live vehicle calls while the bus latch remains active.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `engine` | `str` | ✅ | — |
| `cmd` | `str` | ✅ | — |
| `params` | `dict[str, Any]` | ✅ | — |

#### Complexity

Not analyzed

---



### _bus_guard_on_unresolved

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _bus_guard_on_unresolved(self, engine: str, cmd: str, params: dict[str, Any], res: dict[str, Any]) -> None:
```

#### Description

Immediately after a bus-related call, this method enforces an automatic latch that locks the bus whenever the call outcome is unknown or the live outcome is detached.

It acts as a post-call guard to ensure the bus is latched in any unresolved state.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `engine` | `str` | ✅ | — |
| `cmd` | `str` | ✅ | — |
| `params` | `dict[str, Any]` | ✅ | — |
| `res` | `dict[str, Any]` | ✅ | — |

#### Complexity

Not analyzed

---



### _install_client_bus_guards

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _install_client_bus_guards(self) -> None:
```

#### Description

Sets up or registers guard handlers on the client-side message bus used by the orchestrator.

This method configures the necessary protections or listeners (such as validation, filtering, or safety checks) that must run on incoming or outgoing client bus traffic to ensure correct and safe operation.

#### Complexity

Not analyzed

---



### latch_unresolved_result

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def latch_unresolved_result(self, res: Any, *, owner: str, operation: str, default_proc: str = '', vin_hint: str = '', stage_dir_path: str = '') -> dict[str, Any] | None:
```

#### Description

Acts as the single source of truth for creating or updating a latch for live results that are UNKNOWN or still running, ensuring an existing latch is not overwritten.

It records latching metadata (such as who latched it and why) and preserves an unresolved result state so that downstream processes can detect and handle it.


owner and operation identify who is making the latch and which operation produced or requires the latch; default_proc can name a fallback procedure to use later, vin_hint supplies an optional vehicle identifier context, and stage_dir_path points to a staging directory used to persist latch artifacts or metadata.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `res` | `Any` | ✅ | — |
| `owner` | `str` | ✅ | — |
| `operation` | `str` | ✅ | — |
| `default_proc` = `''` | `str` | ❌ | — |
| `vin_hint` = `''` | `str` | ❌ | — |
| `stage_dir_path` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `dict[str, Any] | None`

—

#### Complexity

Not analyzed

---



### protected_dme_addrs

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def protected_dme_addrs(self) -> list[str]:
```

#### Description

Return the collection of DME (Data Management Engine) addresses that are considered protected by this orchestrator.

The method provides a list of address strings representing endpoints or identifiers that should be treated as protected resources.

#### Returns

**Type:** `list[str]`

—

#### Complexity

Not analyzed

---



### _effective_telemetry_max_age

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _effective_telemetry_max_age(self, risk: OperationRisk = 'coding') -> float:
```

#### Description

Compute and return a strictly bounded telemetry time-to-live (TTL) value.

By default it yields 15 seconds, enforces a hard cap of 30 seconds generally, and applies a tighter hard cap of 10 seconds for flash/security_lifecycle risk categories.


risk indicates the operation risk category (default 'coding') and is used to decide which hard cap to apply to the telemetry TTL (e.g., flash/security_lifecycle receives the tighter 10s cap).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `risk` = `'coding'` | `OperationRisk` | ❌ | — |

#### Returns

**Type:** `float`

—

#### Complexity

Not analyzed

---



### fresh_vehicle_ctx

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def fresh_vehicle_ctx(self, vin: str = '', max_age_s: float = 300.0, voltage_max_age_s: float = 15.0, rpm_max_age_s: float = 15.0) -> dict[str, Any]:
```

#### Description

Create or obtain a fresh runtime context for a specific vehicle identified by its VIN, ensuring that telemetry fields are considered fresh according to the supplied age thresholds.

The method uses a general freshness window and shorter, separate windows for voltage and RPM to determine which cached or observed values should be included in the returned context.


vin is the vehicle identifier; max_age_s is the default maximum age (in seconds) for data to be considered fresh; voltage_max_age_s and rpm_max_age_s are shorter, specific freshness thresholds (in seconds) applied to voltage and RPM values respectively.

A dictionary representing the vehicle's context/state with only data considered fresh according to the provided age thresholds.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `max_age_s` = `300.0` | `float` | ❌ | — |
| `voltage_max_age_s` = `15.0` | `float` | ❌ | — |
| `rpm_max_age_s` = `15.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

A dictionary representing the vehicle's context/state with only data considered fresh according to the provided age thresholds.

#### Complexity

Not analyzed

---



### resolve_esys_target

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def resolve_esys_target(self, *, project: str = '', vehicle_info: str = '', fa_xml_path: str = '', vin: str = '') -> tuple[str, str]:
```

#### Description

Determine and produce the resolved e-sys target identifiers based on the provided project, vehicle information, FA XML path, or VIN.

The function examines the supplied keyword-only inputs and computes the appropriate pair of strings that represent the resolved target.


All parameters are optional keyword-only strings: project, vehicle_info, fa_xml_path, and vin; they are used as alternative sources of data to derive the e-sys target when available.

Returns a tuple of two strings containing the resolved e-sys target information (two identifiers or name/value components that represent the resolved target).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `project` = `''` | `str` | ❌ | — |
| `vehicle_info` = `''` | `str` | ❌ | — |
| `fa_xml_path` = `''` | `str` | ❌ | — |
| `vin` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `tuple[str, str]`

Returns a tuple of two strings containing the resolved e-sys target information (two identifiers or name/value components that represent the resolved target).

#### Complexity

Not analyzed

---



### resolve_live_ctx

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def resolve_live_ctx(self, *, vin: str = '', voltage_v: float | None = None, rpm: float | None = None, enet_ip: str = '', interface: str = '', voltage_max_age_s: float = 15.0) -> tuple[str, float | None, float | None, str]:
```

#### Description

Determine and return the effective live context values for a running orchestration using the provided inputs.

It takes optional runtime hints (VIN, battery voltage, engine RPM, Ethernet IP and interface) and applies any freshness rules to produce the resolved live context tuple.


voltage_max_age_s controls how old a supplied voltage reading may be before it is treated as stale; enet_ip and interface are alternative ways to indicate the network/address context to use when resolving live state. Other parameters (vin, voltage_v, rpm) are direct optional runtime hints and use their provided values if appropriate.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `voltage_v` = `None` | `float | None` | ❌ | — |
| `rpm` = `None` | `float | None` | ❌ | — |
| `enet_ip` = `''` | `str` | ❌ | — |
| `interface` = `''` | `str` | ❌ | — |
| `voltage_max_age_s` = `15.0` | `float` | ❌ | — |

#### Returns

**Type:** `tuple[str, float | None, float | None, str]`

—

#### Complexity

Not analyzed

---



### resolve_trusted_live_ctx

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def resolve_trusted_live_ctx(self, *, vin: str = '', voltage_v: float | None = None, rpm: float | None = None, enet_ip: str = '', interface: str = '', for_live_write: bool = False, require_rpm: bool = True, require_measured: bool = True, risk: OperationRisk = 'coding') -> tuple[str, float | None, float | None, str, bool | None, str]:
```

#### Description

Resolve and validate a set of runtime context values needed for a live ECU operation.

The method consolidates identifiers and measured inputs (VIN, measured battery voltage, measured RPM, Ethernet IP and interface), applies checks depending on flags (e.g. for_live_write, require_rpm, require_measured) and risk level, and returns the normalized/validated values to be used by other orchestrator operations.


Most parameter names are self-explanatory; notable flags are for_live_write (enforces stricter checks when performing live writes), require_rpm and require_measured (control whether RPM and measured voltage are mandatory), and risk (an OperationRisk value that may relax or tighten validation rules).

Returns a tuple containing the resolved VIN (str), measured voltage (float or None), measured RPM (float or None), resolved Ethernet IP (str), a boolean or None indicating whether the interface is trusted/verified, and the resolved interface name (str).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `voltage_v` = `None` | `float | None` | ❌ | — |
| `rpm` = `None` | `float | None` | ❌ | — |
| `enet_ip` = `''` | `str` | ❌ | — |
| `interface` = `''` | `str` | ❌ | — |
| `for_live_write` = `False` | `bool` | ❌ | — |
| `require_rpm` = `True` | `bool` | ❌ | — |
| `require_measured` = `True` | `bool` | ❌ | — |
| `risk` = `'coding'` | `OperationRisk` | ❌ | — |

#### Returns

**Type:** `tuple[str, float | None, float | None, str, bool | None, str]`

Returns a tuple containing the resolved VIN (str), measured voltage (float or None), measured RPM (float or None), resolved Ethernet IP (str), a boolean or None indicating whether the interface is trusted/verified, and the resolved interface name (str).

#### Complexity

Not analyzed

---



### build_canonical_plan_payload

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def build_canonical_plan_payload(self, spec: GuardedPlanSpec, ctx: ResolvedExecutionContext, *, snapshot_paths: dict[str, str] | None = None, snapshot_lists: dict[str, list[str]] | None = None) -> dict[str, Any]:
```

#### Description

Constructs a complete, tamper-evident canonical plan payload that binds together all execution parameters and the SHA-256 hashes of referenced files.

It assembles the plan metadata, execution context, and optional snapshot path/list mappings into a single dictionary suitable for signing, storage, or transmission.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `spec` | `GuardedPlanSpec` | ✅ | — |
| `ctx` | `ResolvedExecutionContext` | ✅ | — |
| `snapshot_paths` = `None` | `dict[str, str] | None` | ❌ | — |
| `snapshot_lists` = `None` | `dict[str, list[str]] | None` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### execute_guarded

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def execute_guarded(self, spec: GuardedPlanSpec, *, dry_run: bool, confirm_plan_hash: str = '', voltage_v: float | None = None, rpm: float | None = None, dry_run_fn: Callable[[ResolvedExecutionContext, PreflightResult], dict[str, Any]], live_fn: Callable[[ResolvedExecutionContext, PreflightResult, LiveExecutionGrant], dict[str, Any]], extra_block_details: Callable[[ResolvedExecutionContext], dict[str, Any]] | None = None) -> dict[str, Any]:
```

#### Description

Performs a unified two-phase guarded execution pipeline for all mutating vehicle operations: it resolves a guarded plan spec, runs preflight checks, optionally takes filesystem snapshots and audits blocks, and then either performs a dry run or requests/executes a live grant to perform the actual changes.

The function centralizes safety, confirmation, and execution logic so callers can provide custom dry-run and live execution handlers.


Most parameters are self-descriptive; notable ones are confirm_plan_hash (an optional expected plan hash used to require explicit confirmation before live execution), voltage_v and rpm (optional telemetry values used during preflight/validation), dry_run_fn and live_fn (callables invoked for the dry-run and live execution phases respectively), and extra_block_details (optional callable to augment audit/block metadata).

Returns a dictionary containing the outcome details of the dry run or live execution, including any preflight results, audit/snapshot metadata, and execution-specific return data.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `spec` | `GuardedPlanSpec` | ✅ | — |
| `dry_run` | `bool` | ✅ | — |
| `confirm_plan_hash` = `''` | `str` | ❌ | — |
| `voltage_v` = `None` | `float | None` | ❌ | — |
| `rpm` = `None` | `float | None` | ❌ | — |
| `dry_run_fn` | `Callable[[ResolvedExecutionContext, PreflightResult], dict[str, Any]]` | ✅ | — |
| `live_fn` | `Callable[[ResolvedExecutionContext, PreflightResult, LiveExecutionGrant], dict[str, Any]]` | ✅ | — |
| `extra_block_details` = `None` | `Callable[[ResolvedExecutionContext], dict[str, Any]] | None` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

Returns a dictionary containing the outcome details of the dry run or live execution, including any preflight results, audit/snapshot metadata, and execution-specific return data.

#### Complexity

Not analyzed

---



### _snapshot_dir_recursive

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _snapshot_dir_recursive(src: Path, dst_dir: Path) -> None:
```

#### Description

Recursively creates a snapshot of the directory at src into the destination directory dst_dir.

It traverses the source tree and copies or records the contents and structure under the given destination directory so the source state is preserved as a snapshot.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `src` | `Path` | ✅ | — |
| `dst_dir` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### _snapshot_file_artifacts

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _snapshot_file_artifacts(stage_dir: Path) -> tuple[dict[str, str], dict[str, list[str]], dict[str, str]]:
```

#### Description

Take a snapshot of file artifacts found under the provided stage directory, collecting information about those files and returning structured summaries of the discovered artifacts.

The function inspects the stage_dir and builds three separate mappings capturing different aspects of the artifact snapshot.


stage_dir is a pathlib.Path pointing to the stage directory whose file artifacts should be inspected and recorded; no other parameters are required.

Returns a tuple of three dictionaries: the first is a mapping of strings to strings, the second maps strings to lists of strings, and the third maps strings to strings, representing different facets of the snapshot data.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `stage_dir` | `Path` | ✅ | — |

#### Returns

**Type:** `tuple[dict[str, str], dict[str, list[str]], dict[str, str]]`

Returns a tuple of three dictionaries: the first is a mapping of strings to strings, the second maps strings to lists of strings, and the third maps strings to strings, representing different facets of the snapshot data.

#### Complexity

Not analyzed

---



### _resolve_and_preflight

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _resolve_and_preflight(*, snapshot_paths: dict[str, str] | None = None, snapshot_lists: dict[str, list[str]] | None = None) -> tuple[ResolvedExecutionContext, dict[str, Any], PreflightResult]:
```

#### Description

Resolve execution inputs and perform a preflight check before running a guarded execution.

The function accepts optional mappings of snapshot file paths and snapshot name lists, uses them to build a resolved execution context and an arguments dictionary, and returns those along with a PreflightResult describing readiness and any detected issues.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `snapshot_paths` = `None` | `dict[str, str] | None` | ❌ | — |
| `snapshot_lists` = `None` | `dict[str, list[str]] | None` | ❌ | — |

#### Returns

**Type:** `tuple[ResolvedExecutionContext, dict[str, Any], PreflightResult]`

—

#### Complexity

Not analyzed

---



### _safe_block_audit

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _safe_block_audit(event_name: str, payload: dict[str, Any]) -> dict[str, Any]:
```

#### Description

Performs a safe audit operation for a given event by taking the event name and associated payload, running any required validation or logging, and returning an audit result as a dictionary.

The function is intended to encapsulate auditing logic for guarded execution flows under the orchestrator.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `event_name` | `str` | ✅ | — |
| `payload` | `dict[str, Any]` | ✅ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _detach_active_worker_for_latch

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _detach_active_worker_for_latch(self, bus_owner: str, *, interface: str = '', default_proc_name: str = '', close_stdin: bool = True) -> tuple[int | None, str]:
```

#### Description

Thread-safely captures and detaches the currently active (or just-detached) worker associated with the specified transport channel.

It ensures the operation is performed in a concurrency-safe manner and returns identifying info about the detached worker.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `bus_owner` | `str` | ✅ | — |
| `interface` = `''` | `str` | ❌ | — |
| `default_proc_name` = `''` | `str` | ❌ | — |
| `close_stdin` = `True` | `bool` | ❌ | — |

#### Returns

**Type:** `tuple[int | None, str]`

—

#### Complexity

Not analyzed

---



### make_scanner

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def make_scanner(self, *, owner: BusOwner = 'ediabas', vin_hint: str = '') -> EdiabasScanner:
```

#### Description

Create and configure an EdiabasScanner instance that is integrated with this ExecutionOrchestrator’s ISTA client, knowledge base (KB), and its fail-closed bus arbiter.

The returned scanner is prepared to operate on the specified bus owner and may use an optional VIN hint for targeting.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `owner` = `'ediabas'` | `BusOwner` | ❌ | — |
| `vin_hint` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `EdiabasScanner`

—

#### Complexity

Not analyzed

---



### _latch

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _latch(res: dict[str, Any], op_tag: str) -> dict[str, Any]:
```

#### Description

Update or augment the provided result dictionary with latch-related state or markers associated with the given operation tag, returning the (possibly modified) result.

In other words, it associates latch information for the operation identified by op_tag with the res mapping and returns the updated mapping.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `res` | `dict[str, Any]` | ✅ | — |
| `op_tag` | `str` | ✅ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### execute_readonly

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def execute_readonly(self, *, owner: BusOwner, operation: str, fn: Callable[[], Any], interface: str = 'ENET', target_ip: str = '', vin: str = '', use_esys_server: bool = False, default_process_name: str = '') -> Any:
```

#### Description

Wraps a read-only live-vehicle operation with a unified bus-lease mechanism that mirrors the write-path guard logic.

It acquires an exclusive VehicleBusArbiter lease (across threads and processes) bound to the chosen interface/target, detects unresolved executions from returned dict structures (including nested steps) and latches the bus when necessary, and preserves and propagates UnresolvedExecutionError information without overwriting the original latch state.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `owner` | `BusOwner` | ✅ | — |
| `operation` | `str` | ✅ | — |
| `fn` | `Callable[[], Any]` | ✅ | — |
| `interface` = `'ENET'` | `str` | ❌ | — |
| `target_ip` = `''` | `str` | ❌ | — |
| `vin` = `''` | `str` | ❌ | — |
| `use_esys_server` = `False` | `bool` | ❌ | — |
| `default_process_name` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `Any`

—

#### Complexity

Not analyzed

---



### _find_ro_unresolved

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _find_ro_unresolved(obj: Any) -> dict[str, Any] | None:
```

#### Description

Inspect the given object and locate a read-only unresolved entry, returning that entry as a dictionary when present.

The function searches the provided obj for the specific unresolved read-only structure and yields it for further processing, or returns None if no such structure is found.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `obj` | `Any` | ✅ | — |

#### Returns

**Type:** `dict[str, Any] | None`

—

#### Complexity

Not analyzed

---



### list_execution_plans

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def list_execution_plans(self, *, include_finished: bool = False) -> dict[str, Any]:
```

#### Description

Retrieve a collection of execution plans managed by the orchestrator.

The method returns the plans, optionally including those that have already finished when include_finished is True.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `include_finished` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### revoke_execution_plan

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def revoke_execution_plan(self, plan_hash: str) -> dict[str, Any]:
```

#### Description

Revokes or cancels a previously registered execution plan identified by the given plan_hash.

The method performs whatever internal operations are required to mark the plan as revoked and returns the resulting status or metadata about the revocation.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `plan_hash` | `str` | ✅ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### close

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def close(self) -> None:
```

#### Description

Shuts down and finalizes the ExecutionOrchestrator, releasing any internal resources, stopping background activity, and performing any necessary cleanup before the object is discarded or the program exits.

This method is intended to be called when the orchestrator is no longer needed to ensure an orderly shutdown.

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
