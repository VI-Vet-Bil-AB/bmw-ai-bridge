<!-- METADATA: {"source_path": "src/bmw_ai_bridge/arbiter.py", "source_sha": "b35e97ae9e8c7bc886312b6067001e1775934eb5", "extraction_quality": "full_ast", "model": "gpt-5-mini", "generated_at": "2026-12-30T04:14:32Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "src/bmw_ai_bridge/arbiter.py",
  "source_hash": "fd595497238dd91326a7f14aedc0c9f4df98875a40978b5f1c0cedeb70f4b0b8",
  "last_updated": "2026-12-30T04:14:22.273077+00:00",
  "git_sha": "b35e97ae9e8c7bc886312b6067001e1775934eb5",
  "tokens_used": 33113,
  "complexity_score": 10,
  "estimated_review_time_minutes": 60,
  "external_dependencies": [
    "__future__",
    "csv",
    "ctypes",
    "json",
    "math",
    "os",
    "secrets",
    "shutil",
    "subprocess",
    "sys",
    "tempfile",
    "threading",
    "time",
    "contextlib",
    "dataclasses",
    "pathlib",
    "typing",
    "fcntl"
  ]
}
```

</details>

[Documentation Home](../../README.md) > [src](../README.md) > [bmw_ai_bridge](./README.md) > **arbiter**

---

# arbiter.py

> **File:** `src/bmw_ai_bridge/arbiter.py`

![Complexity: High](https://img.shields.io/badge/Complexity-High-red) ![Review Time: 60min](https://img.shields.io/badge/Review_Time-60min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements cross-thread and cross-process arbitration for access to a vehicle communication bus. It exposes a VehicleBusArbiter that grants exclusive leases to clients (BusLease dataclass) and enforces mutual exclusion across sessions and processes using OS-level primitives: on Windows it prefers named global kernel objects and on POSIX it falls back to file locking. The arbiter detects conflicting access, unresolved executions, and raises BusConflictError or UnresolvedExecutionError when appropriate.

The file also contains a suite of Windows-oriented utilities to inspect and reason about running processes and connections (PID parsing, tasklist/netstat helpers, process creation time and image name lookups, parent/child liveness checks), to determine whether particular helper binaries (e.g. klartext-mcp, E-Sys JVM) are active, and to manage a shared state file and its ACL under ProgramData so unresolved latch state can be shared across accounts and sessions.

## Dependencies

### External Dependencies

| Module | Usage |
| --- | --- |
| `__future__` | from __future__ import annotations |
| `csv` | import csv |
| `ctypes` | import ctypes |
| `json` | import json |
| `math` | import math |
| `os` | import os |
| `secrets` | import secrets |
| `shutil` | import shutil |
| `subprocess` | import subprocess |
| `sys` | import sys |
| `tempfile` | import tempfile |
| `threading` | import threading |
| `time` | import time |
| `contextlib` | from contextlib import contextmanager |
| `dataclasses` | from dataclasses import dataclass |
| `pathlib` | from pathlib import Path |
| `typing` | from typing import Any, Callable, Iterator, Literal |
| `fcntl` |         import fcntl  # pragma: no cover |

## 📁 Directory

This file is part of the **bmw_ai_bridge** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Platform-specific process and IPC handling with Windows-first implementations and POSIX fallbacks.
- Extensive use of small utility functions for process inspection and connection parsing to avoid PID recycling and ensure correct ownership reasoning.
- Clear separation between arbitration primitives (mutex/event structures) and higher-level lease management logic.

## Maintenance Notes

- Provide an exclusive cross-thread and cross-process lease manager (VehicleBusArbiter) for ENET/ICOM/D-CAN vehicle bus access.
- Represent and transport bus lease information via the BusLease dataclass and raise BusConflictError/UnresolvedExecutionError for conflict conditions.
- Implement OS-level cross-process/session mutex and event primitives (via _CrossProcessBusMutex and related ctypes structures) with a POSIX flock fallback.
- Inspect and reason about Windows processes, connections and images (_parse_pid, _pids_for_image, _pids_connected_to_port, _get_process_creation_time, _get_process_image_name, _is_pid_alive, etc.) to make safe ownership and liveness decisions.
- Manage a host-wide shared bus state file and its ProgramData ACLs (_default_state_file, _ensure_shared_state_dir_acl) so unresolved latches are visible across accounts and sessions.


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `BusOwner` | — | `Literal['none', 'esys', 'ista_operation', 'ediabas']` |
| `ContextSharing` | — | `Literal['off', 'publish', 'follow']` |



---

## Functions and Classes


### _parse_pid

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _parse_pid(text: str) -> int | None:
```

#### Description

Checks whether the given text represents a Windows process ID (a DWORD expressed as ASCII digits) and, if so, converts and returns it as an integer.

If the text is not a valid PID, returns None.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `text` | `str` | ✅ | — |

#### Returns

**Type:** `int | None`

—

#### Complexity

Not analyzed

---



### _pids_for_image

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _pids_for_image(tasklist_csv: str, image: str) -> set[int] | None:
```

#### Description

Parse the CSV output produced by Windows' `tasklist /FO CSV /NH` and return the process IDs (PIDs) for rows whose image name matches the provided image (matching is case-insensitive).

If a matching row exists but cannot be parsed or does not contain a numeric PID, the function treats that as an unreadable holder and returns None.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tasklist_csv` | `str` | ✅ | — |
| `image` | `str` | ✅ | — |

#### Returns

**Type:** `set[int] | None`

—

#### Complexity

Not analyzed

---



### _pids_connected_to_port

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _pids_connected_to_port(netstat_out: str, port: int) -> set[int] | None:
```

#### Description

Parse the output of a Windows netstat command (netstat -ano -p TCP) and collect the owning process IDs (PIDs) of TCP connections whose remote/foreign port equals the given port.

The function ignores the connection state (which may be localized and contain spaces), treats TIME_WAIT/closed rows as PID 0, and returns None if any TCP row is incomplete or contains an unreadable PID because such a row prevents proving that no process holds the port.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `netstat_out` | `str` | ✅ | — |
| `port` | `int` | ✅ | — |

#### Returns

**Type:** `set[int] | None`

—

#### Complexity

Not analyzed

---



### _run_quiet

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _run_quiet(args: list[str]) -> str | None:
```

#### Description

Run a short Windows inspection command using the provided argument list and return the command's standard output.

If the command fails or produces no output, the function returns None.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `args` | `list[str]` | ✅ | — |

#### Returns

**Type:** `str | None`

—

#### Complexity

Not analyzed

---



### _klartext_mcp_connected

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _klartext_mcp_connected(tasklist_csv: str) -> tuple[bool | None, str]:
```

#### Description

Determine whether a running klartext-mcp.exe process has a connection to the car's port 6801 by matching port owners against tasklists captured before and after a netstat snapshot.

The function recognises klartext-mcp even if it restarted between the two tasklist captures and returns an explicit unknown state when PIDs changed and neither match.


Returns a tuple where the first element is True/False/None indicating connection present, absent, or unknown, and the second element is the tasklist taken after netstat (or an empty string if not available).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `tasklist_csv` | `str` | ✅ | — |

#### Returns

**Type:** `tuple[bool | None, str]`

Returns a tuple where the first element is True/False/None indicating connection present, absent, or unknown, and the second element is the tasklist taken after netstat (or an empty string if not available).

#### Complexity

Not analyzed

---



### _SECURITY_ATTRIBUTES

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 1](https://img.shields.io/badge/Attributes-1-blue)

#### Description

A ctypes.Structure subclass that defines a native interoperable layout for Windows-style SECURITY_ATTRIBUTES.

This structure provides the module with a ready-to-use, correctly laid out representation of SECURITY_ATTRIBUTES for any arbiter-level code that needs to pass security attribute information to native or OS APIs via ctypes. It supports bridging between Python and platform-specific calls within the arbiter module.

Responsibilities:
- Declare the memory layout of the SECURITY_ATTRIBUTES structure via the _fields_ attribute so Python code can interoperate with C APIs.
- Ensure field order and types are fixed and compatible with native expectations when instances are passed to ctypes-based function calls.
- Serve as the container for security-related fields required by system calls or native libraries that accept a SECURITY_ATTRIBUTES pointer.

#### Inheritance

**Inherits from:** `ctypes.Structure`

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `_fields_` (class) | `Unknown` | 🔓 public | Class attribute _fields_<br>**Default:** `[('nLength', ctypes.c_uint32), ('lpSecurityDescriptor', ctypes.c_void_p), ('bInheritHandle', ctypes.c_int)]` |

---



### _default_state_file

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _default_state_file() -> Path:
```

#### Description

Returns the path to a host-wide shared bus state file so that unresolved latches are shared across all accounts and sessions.

On Windows this resolves to %PROGRAMDATA%\bmw-ai-bridge\bus_state.json.

#### Returns

**Type:** `Path`

—

#### Complexity

Not analyzed

---



### _iface_family

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _iface_family(raw_if: str) -> str:
```

#### Description

Determine and return the network interface family or category derived from the provided raw interface string.

The function takes a textual interface identifier and maps or normalizes it to a single string representing its interface family.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `raw_if` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### _context_identity

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _context_identity(ctx: dict[str, Any]) -> tuple[str, str, str]:
```

#### Description

Extracts the vehicle identification number (VIN), the target identifier, and the transport family from a provided vehicle context dictionary, returning each as a string.

If any of these entries are missing or unknown in the context, the function returns an empty string for that position.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `ctx` | `dict[str, Any]` | ✅ | — |

#### Returns

**Type:** `tuple[str, str, str]`

—

#### Complexity

Not analyzed

---



### _get_current_user_sid

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _get_current_user_sid() -> str:
```

#### Description

Return the Win32 string SID (for example 'S-1-5-21-...') of the user account under which the current process is running.

If the SID cannot be determined, provide an empty string to indicate failure.


A string containing the Win32 SID of the current process user, or an empty string on failure.

#### Returns

**Type:** `str`

A string containing the Win32 SID of the current process user, or an empty string on failure.

#### Complexity

Not analyzed

---



### _ensure_shared_state_dir_acl

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _ensure_shared_state_dir_acl(directory: Path) -> None:
```

#### Description

Sets a protected DACL on the given directory following the ProgramData pattern: grants full access (GA) to SYSTEM, Administrators, the current user's SID (in a way that avoids UAC split-token lockout), and the Owner, while granting read access (GR) to other authenticated users (AU).

This enforces a safe, restricted access model for shared state storage.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `directory` | `Path` | ✅ | — |

#### Complexity

Not analyzed

---



### _CrossProcessBusMutex

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 10](https://img.shields.io/badge/Methods-10-blue)

#### Description

Provides an OS-level cross-process and cross-session mutex with an associated kernel unresolved-latch event so multiple processes or sessions can coordinate access to a shared resource (for example editing a shared bus_state.json).

Acts as the low-level synchronization primitive in the module, enabling safe cross-process and cross-session coordination for the arbiter logic. It centralizes OS-specific mutex/event handling so higher-level code can rely on consistent acquire/release and unresolved-latch behavior.

Responsibilities:
- Create or open an OS-level mutex appropriate for the platform and process/session scope (_open_or_create_win_mutex, __init__).
- Acquire and release the cross-process mutex to serialize access to the shared resource (acquire, release).
- Provide non-blocking probing of mutex ownership to detect whether another process currently holds the mutex (probe_busy).
- Manage a cross-session kernel 'unresolved' manual-reset event: signal, check, clear, and close the event handle while respecting OS ACLs (signal_unresolved, is_unresolved_signaled, clear_unresolved, release_if_unsignaled).
- Clean up OS handles on object destruction to avoid leaking kernel objects (__del__).

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `__init__` | instance | Method __init__.<br>**Signature:** `def __init__(self, name: str, lock_path: Path | None = None) -> None:` |
| `__del__` | instance | Method __del__.<br>**Signature:** `def __del__(self) -> None:` |
| `signal_unresolved` | instance | Signals a cross-session OS kernel Manual-Reset Event so editing bus_state.json cannot clear an active unresolved latch.<br>**Signature:** `def signal_unresolved(self) -> bool:` |
| `is_unresolved_signaled` | instance | Checks whether the cross-session kernel unresolved-latch Event is currently signaled (fail-closed on ACCESS_DENIED).<br>**Signature:** `def is_unresolved_signaled(self) -> bool:` |
| `release_if_unsignaled` | instance | Closes our cached kernel event handle if another process has already reset the event.<br>**Signature:** `def release_if_unsignaled(self) -> None:` |
| `clear_unresolved` | instance | Resets and closes the kernel unresolved-latch Event (returns False if denied by OS ACL).<br>**Signature:** `def clear_unresolved(self) -> bool:` |
| `acquire` | instance | Method acquire.<br>**Signature:** `def acquire(self, timeout_s: float) -> Any:` |
| `probe_busy` | instance | Non-blocking cross-process check: returns True if another process holds the OS mutex (fail-closed on errors/WAIT_ABANDONED).<br>**Signature:** `def probe_busy(self, *, on_abandoned: Callable[[], None] | None = None) -> bool:` |
| `release` | instance | Method release.<br>**Signature:** `def release(self, token: Any) -> None:` |

##### Protected Methods

| Method | Type | Description |
| --- | --- | --- |
| `_open_or_create_win_mutex` | instance | Method _open_or_create_win_mutex.<br>**Signature:** `def _open_or_create_win_mutex(self) -> Any:` |

---



### __init__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __init__(self, name: str, lock_path: Path | None = None) -> None:
```

#### Description

Initialize a new _CrossProcessBusMutex instance using the provided name and optional lock path.

It sets up the object's internal state so the mutex can be used for cross-process coordination.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `str` | ✅ | — |
| `lock_path` = `None` | `Path | None` | ❌ | — |

#### Complexity

Not analyzed

---



### __del__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __del__(self) -> None:
```

#### Description

Destructor method that runs when an instance of _CrossProcessBusMutex is being garbage-collected; it performs any necessary cleanup such as releasing or closing underlying cross-process mutex resources to avoid resource leaks or stale locks.

#### Complexity

Not analyzed

---



### signal_unresolved

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def signal_unresolved(self) -> bool:
```

#### Description

Signals a cross-session operating system manual-reset event to indicate that an unresolved condition is active, preventing the editing of bus_state.json from clearing the unresolved latch.

In other words, it sets an OS-level manual-reset event so that the unresolved state remains asserted across sessions.

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### is_unresolved_signaled

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def is_unresolved_signaled(self) -> bool:
```

#### Description

Checks whether the cross-session kernel unresolved-latch Event is currently signaled.

If access to the event is denied, the check fails closed and treats the event as signaled.

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### release_if_unsignaled

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def release_if_unsignaled(self) -> None:
```

#### Description

Closes the cached kernel event handle maintained by this mutex object if it detects that another process has already reset the event.

It ensures the local cached handle is released when it is no longer valid because another process signaled/reset the event.

#### Complexity

Not analyzed

---



### clear_unresolved

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def clear_unresolved(self) -> bool:
```

#### Description

Resets and closes the kernel unresolved-latch Event used by the cross-process bus mutex.

If the operation is blocked by operating system access control, the function signals failure.


Returns a boolean indicating success; specifically, it returns False if the OS access control denies the reset/close operation.

#### Returns

**Type:** `bool`

Returns a boolean indicating success; specifically, it returns False if the OS access control denies the reset/close operation.

#### Complexity

Not analyzed

---



### _open_or_create_win_mutex

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _open_or_create_win_mutex(self) -> Any:
```

#### Description

Open an existing named Windows mutex or create it if it does not already exist.

This method encapsulates the platform-specific logic required to obtain a mutex for cross-process synchronization on Windows.


Returns a platform-specific handle or object representing the opened or newly created Windows mutex (type is left as Any to reflect an OS-specific handle).

#### Returns

**Type:** `Any`

Returns a platform-specific handle or object representing the opened or newly created Windows mutex (type is left as Any to reflect an OS-specific handle).

#### Complexity

Not analyzed

---



### acquire

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def acquire(self, timeout_s: float) -> Any:
```

#### Description

Attempt to acquire a cross-process mutex used by the bus, waiting up to the specified timeout.

The method blocks until the mutex is acquired or the timeout elapses.


timeout_s is the maximum number of seconds the call will block while trying to obtain the mutex; if the mutex cannot be acquired within this period the call returns accordingly.

Returns an implementation-defined value indicating the result of the acquisition attempt (e.g., success/failure or a lock handle).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `timeout_s` | `float` | ✅ | — |

#### Returns

**Type:** `Any`

Returns an implementation-defined value indicating the result of the acquisition attempt (e.g., success/failure or a lock handle).

#### Complexity

Not analyzed

---



### probe_busy

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def probe_busy(self, *, on_abandoned: Callable[[], None] | None = None) -> bool:
```

#### Description

Performs a non-blocking check to determine whether another process currently holds the underlying OS mutex.

It treats errors and an abandoned mutex as a busy condition (fail-closed).


on_abandoned is an optional keyword-only callback (Callable[[], None] or None) that, if provided, will be invoked when the mutex is detected to be abandoned.

Returns True when another process holds the OS mutex (or when an error/WAIT_ABANDONED condition is treated as busy); otherwise returns False.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `on_abandoned` = `None` | `Callable[[], None] | None` | ❌ | — |

#### Returns

**Type:** `bool`

Returns True when another process holds the OS mutex (or when an error/WAIT_ABANDONED condition is treated as busy); otherwise returns False.

#### Complexity

Not analyzed

---



### release

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def release(self, token: Any) -> None:
```

#### Description

Release a previously acquired cross-process bus mutex so other processes can obtain it.

This method uses the provided token to identify and relinquish the current ownership of the mutex.


token: an ownership token (of any type) that was returned when the mutex was acquired; it is used to validate and perform the release for the correct holder.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `token` | `Any` | ✅ | — |

#### Complexity

Not analyzed

---



### _FILETIME

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 1](https://img.shields.io/badge/Attributes-1-blue)

#### Description

A ctypes.Structure subclass that represents a native FILETIME-like C structure in Python.

Serves as the module's structured representation of a FILETIME C type, enabling other code in the file to build and marshal time-related data for native interop. It is a low-level building block used wherever a FILETIME layout is required within the module.

Responsibilities:
- Define the memory layout of the native FILETIME structure via the _fields_ attribute.
- Allow Python code to create, inspect, and pass FILETIME-compatible structures to C functions through ctypes.
- Ensure correct field ordering and types so binary compatibility is maintained when interacting with external libraries or system calls.

#### Inheritance

**Inherits from:** `ctypes.Structure`

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `_fields_` (class) | `Unknown` | 🔓 public | Class attribute _fields_<br>**Default:** `[('dwLowDateTime', ctypes.c_uint32), ('dwHighDateTime', ctypes.c_uint32)]` |

---



### _get_process_creation_time

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _get_process_creation_time(pid: int) -> int | None:
```

#### Description

Returns the exact Windows (Win32) process creation timestamp for the process identified by the given PID, expressed in 100-nanosecond ticks.

This allows the caller to distinguish between different incarnations of the same PID (PID recycling) by comparing precise creation times.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pid` | `int` | ✅ | — |

#### Returns

**Type:** `int | None`

—

#### Complexity

Not analyzed

---



### _get_process_image_name

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _get_process_image_name(pid: int) -> str | None:
```

#### Description

Return the basename of the executable image for a given Win32 process ID (for example, 'BmwIstaBridge.exe').

This function looks up the process identified by the provided PID and returns its executable name, or indicates absence if unavailable.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pid` | `int` | ✅ | — |

#### Returns

**Type:** `str | None`

—

#### Complexity

Not analyzed

---



### _is_parent_alive_for_child

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_parent_alive_for_child(ppid: int, child_pid: int | None) -> bool:
```

#### Description

Checks whether the process with PID `ppid` is currently alive and, if a child PID is provided, verifies that the parent was created at or before that child so the parent PID has not been recycled.

Returns True only when both the liveness and creation-time conditions are satisfied.


ppid is the parent process ID to check. child_pid is optional; when supplied the function uses it to ensure the parent PID refers to the same generation (i.e., was created at or before the child) to avoid false positives from recycled PIDs.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `ppid` | `int` | ✅ | — |
| `child_pid` | `int | None` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _has_live_esys_java_process

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _has_live_esys_java_process(*, exclude_pids: set[int] | None = None, exclude_ppids: set[int] | None = None, include_managed_worker: bool = False, include_orphaned_managed_worker: bool = False, include_foreign_parent: bool = False) -> bool | None:
```

#### Description

Determines whether an E-Sys Java virtual machine process is currently running on the system.

It can optionally consider managed or orphaned EsysPsdzWorker JVMs and account for processes to exclude by PID or parent PID; if any candidate java.exe/javaw.exe process has an unreadable or null command line (for example due to elevation differences), the function returns None to indicate an unknown state rather than a definitive False.


exclude_pids and exclude_ppids allow filtering out specific process IDs or parent process IDs; include_managed_worker, include_orphaned_managed_worker, and include_foreign_parent toggle whether various types of managed/orphaned or externally parented E-Sys-related JVM processes should be treated as valid hits.

Returns True if a matching E-Sys (or allowed worker) JVM is known to be active, False if no matching processes are found, or None when the presence of a matching process cannot be determined due to unreadable/null command line data.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `exclude_pids` = `None` | `set[int] | None` | ❌ | — |
| `exclude_ppids` = `None` | `set[int] | None` | ❌ | — |
| `include_managed_worker` = `False` | `bool` | ❌ | — |
| `include_orphaned_managed_worker` = `False` | `bool` | ❌ | — |
| `include_foreign_parent` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `bool | None`

Returns True if a matching E-Sys (or allowed worker) JVM is known to be active, False if no matching processes are found, or None when the presence of a matching process cannot be determined due to unreadable/null command line data.

#### Complexity

Not analyzed

---



### _image_matches_expected

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _image_matches_expected(actual_image: str, expected_process: str) -> bool:
```

#### Description

Determine whether the given actual_image string corresponds to the expected_process identifier.

It performs a comparison between the actual image name or tag and the expected process name and returns True when they match and False otherwise.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `actual_image` | `str` | ✅ | — |
| `expected_process` | `str` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _is_pid_alive

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_pid_alive(pid: int, expected_process: str = '', *, expected_creation_time: int | None = None) -> bool | None:
```

#### Description

Check whether a specific process instance identified by a PID and (optionally) its Win32 creation time is still running.

The check is designed to be immune to PID recycling by verifying the process creation time when provided.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pid` | `int` | ✅ | — |
| `expected_process` = `''` | `str` | ❌ | — |
| `expected_creation_time` = `None` | `int | None` | ❌ | — |

#### Returns

**Type:** `bool | None`

—

#### Complexity

Not analyzed

---



### _has_live_process_by_name

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _has_live_process_by_name(image_name: str) -> bool | None:
```

#### Description

Determines whether any other running process on the same Windows system (with a PID different from the current process) has an exact image name matching the provided image_name.

If process enumeration fails it returns None to avoid allowing callers to proceed as if no matching process exists.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `image_name` | `str` | ✅ | — |

#### Returns

**Type:** `bool | None`

—

#### Complexity

Not analyzed

---



### _has_orphaned_process_by_name

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _has_orphaned_process_by_name(image_name: str, *, include_foreign_parent: bool = False) -> bool | None:
```

#### Description

Check whether any Windows process with the given image name is running as an ORPHAN (its ParentProcessId is dead or unknown).

Optionally (when include_foreign_parent=True) also consider processes that are owned by a different parent process (ParentProcessId != os.getpid()).


image_name is the process image name to look for; include_foreign_parent, when True, expands the check to include processes whose parent is any other process rather than the current process.

Returns True if at least one matching orphaned (or, when requested, foreign-parent) process is found, False if none are found, or None if the check cannot determine a result.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `image_name` | `str` | ✅ | — |
| `include_foreign_parent` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `bool | None`

Returns True if at least one matching orphaned (or, when requested, foreign-parent) process is found, False if none are found, or None if the check cannot determine a result.

#### Complexity

Not analyzed

---



### BusLease

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Attributes: 7](https://img.shields.io/badge/Attributes-7-blue)

#### Description

BusLease is a lightweight dataclass that represents a temporary allocation of a communication bus resource.

Within the arbiter module, BusLease serves as the fundamental record object used to track and communicate active bus allocations and their context. It provides a compact, typed container for the arbiter to inspect, log, and make decisions about current leases.

Responsibilities:
- Store the identity of the lease holder via the owner attribute
- Record the intended operation being performed on the bus using the operation string
- Capture timing information about when the lease was acquired with acquired_at
- Associate the lease with the executing thread through thread_id
- Provide connection context such as the interface, target_ip, and vehicle identifier (vin)

#### Attributes

| Attribute | Type | Visibility | Description |
| --- | --- | --- | --- |
| `owner` (class) | `BusOwner` | 🔓 public | Class attribute owner |
| `operation` (class) | `str` | 🔓 public | Class attribute operation |
| `acquired_at` (class) | `float` | 🔓 public | Class attribute acquired_at |
| `thread_id` (class) | `int` | 🔓 public | Class attribute thread_id |
| `interface` (class) | `str` | 🔓 public | Class attribute interface<br>**Default:** `'ENET'` |
| `target_ip` (class) | `str` | 🔓 public | Class attribute target_ip<br>**Default:** `''` |
| `vin` (class) | `str` | 🔓 public | Class attribute vin<br>**Default:** `''` |

---



### BusConflictError

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green)

#### Description

BusConflictError represents an exceptional condition raised when two BMW engines or processes attempt to use the vehicle bus at the same time, or when an unresolved operation remains active.

Within arbiter.py, BusConflictError serves as the specific RuntimeError-derived exception used by the arbiter logic to report and propagate bus-access conflicts. It allows the module to distinguish bus arbitration failures from other runtime errors.

Responsibilities:
- Indicate that concurrent or overlapping access to the vehicle bus has occurred and must be resolved.
- Serve as a clear, specific exception type for callers and error-handling code to catch and respond to bus access conflicts.
- Provide a readable error condition that aids in debugging and logging of resource arbitration problems.

#### Inheritance

**Inherits from:** `RuntimeError`

---



### UnresolvedExecutionError

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

UnresolvedExecutionError is an exception type raised when client pre-call guards detect that the vehicle bus is latched in an unresolved UNKNOWN execution state.

Within arbiter.py this class provides a clear, typed exception for callers and the arbiter logic to detect and handle the particular case of an unresolved execution state on the vehicle bus. It gives the module a focused error type to distinguish this conflict from other bus-related errors.

Responsibilities:
- Represent a specific bus conflict error condition (an unresolved UNKNOWN execution state) by subclassing BusConflictError.
- Be raised by client pre-call guard logic to stop or abort attempted operations when the vehicle bus state is indeterminate.
- Carry any initialization provided at construction (via its __init__) so callers and handlers can inspect or propagate the error as needed.

#### Inheritance

**Inherits from:** `BusConflictError`

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `__init__` | instance | Method __init__.<br>**Signature:** `def __init__(self, message: str, *, latch: dict[str, Any] | None = None, result: dict[str, Any] | None = None, operation: str = '') -> None:` |

---



### __init__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __init__(self, message: str, *, latch: dict[str, Any] | None = None, result: dict[str, Any] | None = None, operation: str = '') -> None:
```

#### Description

Initializer for the UnresolvedExecutionError exception.

It constructs the exception instance with a human-readable message and optional contextual information about the unresolved execution, including latch and result dictionaries and the operation name.


The latch and result parameters are optional context dictionaries that can carry additional state or metadata about the execution that failed; operation is an optional string identifying the operation associated with the error. The message parameter is the primary error description.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `message` | `str` | ✅ | — |
| `latch` = `None` | `dict[str, Any] | None` | ❌ | — |
| `result` = `None` | `dict[str, Any] | None` | ❌ | — |
| `operation` = `''` | `str` | ❌ | — |

#### Complexity

Not analyzed

---



### VehicleBusArbiter

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 30](https://img.shields.io/badge/Methods-30-blue)

#### Description

VehicleBusArbiter is an exclusive cross-thread and cross-process lease manager for ENET/ICOM/D-CAN vehicle bus access.

This class is the central arbiter in arbiter.py responsible for preventing concurrent access conflicts to the vehicle gateway and for persisting and sharing the bus/vehicle context between MCP server and cockpit processes. It encapsulates all locking, state persistence, context publication, and unresolved-operation recovery logic used by the module.

Responsibilities:
- Coordinate exclusive access using an OS-level lock (Windows Named Mutex or POSIX flock) together with an on-disk shared state file, ensuring fail-closed behaviour when state is corrupt or unreadable.
- Persist and recover shared bus state atomically, including detection and sticky reporting of persistent write failures or corrupt state, and synchronize in-memory state with the disk representation.
- Manage vehicle context publication and following semantics (publish or follow), expose thread-safe cached context (last_vehicle, vehicle_context_generation) and provide APIs to record, retrieve, and get fresh vehicle context snapshots.
- Handle transient and unresolved operations: mark and clear unresolved latches with exact process creation time, attach staged directories, register and check detached worker PIDs so recovery will not unlock while workers remain active.
- Expose advisory detection of external bus holders and provide pre-flight writability checks and acquisition of the lease for live mutating operations.

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `__init__` | instance | Method __init__.<br>**Signature:** `def __init__(self, *, mutex_name: str | None = None, state_file: Path | None = None, context_sharing: ContextSharing = 'off') -> None:` |
| `set_esys_server_connection` | instance | Method set_esys_server_connection.<br>**Signature:** `def set_esys_server_connection(self, is_open: bool, *, vin: str = '', target_ip: str = '', interface: str = '', project: str = '', expected_generation: int | None = None) -> bool:` |
| `get_esys_server_session_generation` | instance | Method get_esys_server_session_generation.<br>**Signature:** `def get_esys_server_session_generation(self) -> int:` |
| `clear_vehicle_context` | instance | Clears cached vehicle identity and telemetry (e.g., before starting a new vehicle_connect attempt).<br>**Signature:** `def clear_vehicle_context(self) -> None:` |
| `get_esys_server_session` | instance | Method get_esys_server_session.<br>**Signature:** `def get_esys_server_session(self) -> dict[str, str]:` |
| `verify_state_writable` | instance | Pre-flight writability check before starting any live mutating operation so bus latches can always be persisted.<br>**Signature:** `def verify_state_writable(self) -> tuple[bool, str]:` |
| `register_detached_worker` | instance | Records a detached worker PID so corrupt-state/kernel-event recovery never unlocks while it is still active.<br>**Signature:** `def register_detached_worker(self, pid: int | None, *, process_name: str = '', creation_time: int | None = None) -> None:` |
| `attach_unresolved_stage_dir` | instance | Appends a deferred temp staging directory to an existing unresolved latch without overwriting pid/creation_time/nonce.<br>**Signature:** `def attach_unresolved_stage_dir(self, stage_dir_path: str) -> None:` |
| `mark_unresolved_operation` | instance | Persistently latches the vehicle bus after an indeterminate/timed-out operation (with exact Win32 process creation time).<br>**Signature:** `def mark_unresolved_operation(self, *, operation: str, owner: str = 'ista_operation', process_name: str = 'TestAutomation.exe', pid: int | None = None, vin: str = '', error_code: str = 'ERR_EXECUTION_STATE_UNKNOWN', reason: str = '', stage_dir_path: str = '') -> dict[str, Any]:` |
| `get_unresolved_operation` | instance | Method get_unresolved_operation.<br>**Signature:** `def get_unresolved_operation(self) -> dict[str, Any] | None:` |
| `clear_unresolved_operation` | instance | Clears an unresolved-operation bus latch ONLY after confirming the timed-out process has genuinely exited.<br>**Signature:** `def clear_unresolved_operation(self, *, operator_verified_ecu_state: bool = False) -> dict[str, Any]:` |
| `state_file` | property | Method state_file.<br>**Signature:** `def state_file(self) -> Path:` |
| `vehicle_context_file` | property | Method vehicle_context_file.<br>**Signature:** `def vehicle_context_file(self) -> Path:` |
| `last_vehicle` | instance | Thread-safe snapshot of the last verified vehicle context (VIN, IP, telemetry).<br>**Signature:** `def last_vehicle(self) -> dict[str, Any]:` |
| `current_lease` | property | Method current_lease.<br>**Signature:** `def current_lease(self) -> BusLease | None:` |
| `external_bus_state` | static | Tri-state external bus-holder detection: 'clear' | 'present' | 'unknown' (detection failure is NEVER 'clear').<br>**Signature:** `def external_bus_state(exclude_esys_pids: set[int] | None = None) -> dict[str, Any]:` |
| `detect_external_bus_holders` | static | Advisory list of external BMW GUI/CLI processes that may hold ENET/ICOM (see external_bus_state for tri-state).<br>**Signature:** `def detect_external_bus_holders() -> list[str]:` |
| `status` | instance | Method status.<br>**Signature:** `def status(self, *, check_external: bool = False) -> dict[str, object]:` |
| `vehicle_context_generation` | instance | Current vehicle context generation, without the cost of a full status().<br>**Signature:** `def vehicle_context_generation(self) -> int:` |
| `record_vehicle_context` | instance | Records vehicle context and returns the context generation afterwards.<br>**Signature:** `def record_vehicle_context(self, *, vin: str = '', interface: str = '', target_ip: str = '', voltage_v: float | None = None, rpm: float | None = None, vehicle_speed_kmh: float | None = None, gear_position: str = '', voltage_measured_mono: float | None = None, rpm_measured_mono: float | None = None, speed_measured_mono: float | None = None, gear_measured_mono: float | None = None, series: str = '', mainseries: str = '', architecture: str = '', drivetrain: str = '', gateway_prg: str = '', discovered_ecus: dict[str, str] | None = None, has_egs: bool | None = None, telemetry_source: str = 'live_ediabas', reset_if_vin_missing: bool = False, clear_missing_telemetry: bool = False, clear_missing_voltage: bool | None = None, clear_missing_rpm: bool | None = None, expect_generation: int | None = None) -> int | None:` |
| `get_fresh_context` | instance | Return fresh cached vehicle context with independent voltage/RPM/speed TTL and strict VIN binding.<br>**Signature:** `def get_fresh_context(self, *, vin: str = '', max_age_s: float = 300.0, voltage_max_age_s: float = 15.0, rpm_max_age_s: float = 15.0) -> dict[str, Any]:` |
| `acquire` | instance | Method acquire.<br>**Signature:** `def acquire(self, owner: BusOwner, operation: str, *, interface: str = 'ENET', target_ip: str = '', vin: str = '', use_esys_server: bool | None = None, emergency_abort: bool = False, timeout_s: float = 5.0) -> Iterator[BusLease]:` |

##### Protected Methods

| Method | Type | Description |
| --- | --- | --- |
| `_make_abandoned_latch` | instance | Method _make_abandoned_latch.<br>**Signature:** `def _make_abandoned_latch(self, *, vin: str = '', reason: str = '') -> dict[str, Any]:` |
| `_read_shared_state` | instance | Reads shared bus state FAIL-CLOSED: corrupt/unreadable or externally deleted latched state sets sticky _state_corrupt_error.<br>**Signature:** `def _read_shared_state(self) -> dict[str, Any] | None:` |
| `_write_shared_state` | instance | Persists shared bus state atomically with Windows replace-retry; write failure sets sticky _persist_failure_error.<br>**Signature:** `def _write_shared_state(self, *, critical: bool = False) -> bool:` |
| `_sync_from_disk` | instance | Method _sync_from_disk.<br>**Signature:** `def _sync_from_disk(self) -> None:` |
| `_publish_vehicle_context` | instance | Publishes the vehicle context for the cockpit process. Caller holds the lock.<br>**Signature:** `def _publish_vehicle_context(self) -> None:` |
| `_read_shared_context` | instance | Reads the published context: ("missing" | "unreadable" | "ended" | "live", payload).<br>**Signature:** `def _read_shared_context(self) -> tuple[str, dict[str, Any]]:` |
| `_sync_shared_context` | instance | Follows the MCP server's vehicle context. Caller holds the lock.<br>**Signature:** `def _sync_shared_context(self) -> None:` |
| `_check_known_detached_workers` | instance | Checks whether any worker detached by this process is still running; prunes exited entries.<br>**Signature:** `def _check_known_detached_workers(self) -> tuple[bool | None, int | None, str]:` |

---



### __init__

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def __init__(self, *, mutex_name: str | None = None, state_file: Path | None = None, context_sharing: ContextSharing = 'off') -> None:
```

#### Description

Initialize a VehicleBusArbiter instance, setting up its optional inter-process mutex name, optional path to a persisted state file, and the context sharing mode used by the arbiter.

This constructor prepares the arbiter object with the provided configuration values for use managing vehicle bus interactions.


mutex_name is an optional string used to identify or create an inter-process mutex for synchronizing access; state_file is an optional filesystem path where arbiter state can be stored or loaded; context_sharing selects the arbiter's context sharing behavior (default 'off').

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `mutex_name` = `None` | `str | None` | ❌ | — |
| `state_file` = `None` | `Path | None` | ❌ | — |
| `context_sharing` = `'off'` | `ContextSharing` | ❌ | — |

#### Complexity

Not analyzed

---



### _make_abandoned_latch

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _make_abandoned_latch(self, *, vin: str = '', reason: str = '') -> dict[str, Any]:
```

#### Description

Constructs and returns a data structure representing an "abandoned latch" event or record for a vehicle.

The function packages identifying information (VIN) and an optional textual reason into a dictionary suitable for use by the arbiter when marking a latch as abandoned.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `reason` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _read_shared_state

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _read_shared_state(self) -> dict[str, Any] | None:
```

#### Description

Reads the shared bus state and returns it.

If the shared state is corrupt, unreadable, or has been externally deleted, the method fails closed and latches a sticky _state_corrupt_error.

#### Returns

**Type:** `dict[str, Any] | None`

—

#### Complexity

Not analyzed

---



### _write_shared_state

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _write_shared_state(self, *, critical: bool = False) -> bool:
```

#### Description

Persist the arbiter's shared bus state to durable storage using an atomic write strategy that performs a Windows replace-retry.

If the write fails, record the error in a sticky attribute (_persist_failure_error) so subsequent operations can observe the failure.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `critical` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _sync_from_disk

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _sync_from_disk(self) -> None:
```

#### Description

Reloads or updates the arbiter's in-memory state from persistent storage on disk.

This private method synchronizes any persisted vehicle bus data or configuration so the VehicleBusArbiter reflects the latest state saved to disk.

#### Complexity

Not analyzed

---



### set_esys_server_connection

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def set_esys_server_connection(self, is_open: bool, *, vin: str = '', target_ip: str = '', interface: str = '', project: str = '', expected_generation: int | None = None) -> bool:
```

#### Description

Open or close the connection to an eSys server for a specific vehicle bus.

The method configures or tears down the server connection using identifying and network parameters provided for the target vehicle and project.


Most parameter names and types are self‑explanatory; is_open controls whether to open (True) or close (False) the connection, vin identifies the vehicle, target_ip and interface specify the network endpoint and interface to use, project selects a project context, and expected_generation (optional) can be supplied to verify or target a specific generation/version during the operation.

Returns a boolean indicating whether the requested open/close operation completed successfully.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `is_open` | `bool` | ✅ | — |
| `vin` = `''` | `str` | ❌ | — |
| `target_ip` = `''` | `str` | ❌ | — |
| `interface` = `''` | `str` | ❌ | — |
| `project` = `''` | `str` | ❌ | — |
| `expected_generation` = `None` | `int | None` | ❌ | — |

#### Returns

**Type:** `bool`

Returns a boolean indicating whether the requested open/close operation completed successfully.

#### Complexity

Not analyzed

---



### get_esys_server_session_generation

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def get_esys_server_session_generation(self) -> int:
```

#### Description

Return the current generation identifier for the eSys server session managed by this VehicleBusArbiter instance.

This value represents which version or generation of the server session is active so callers can detect session changes.

#### Returns

**Type:** `int`

—

#### Complexity

Not analyzed

---



### clear_vehicle_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def clear_vehicle_context(self) -> None:
```

#### Description

Clears any cached vehicle identity and telemetry information maintained by the arbiter, for example to reset state before initiating a new vehicle_connect attempt.

This resets internal context related to the currently known vehicle so subsequent operations start from a clean state.

#### Complexity

Not analyzed

---



### _publish_vehicle_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _publish_vehicle_context(self) -> None:
```

#### Description

Publishes the current vehicle context for the cockpit process while the caller holds a lock.

If publishing fails it attempts to remove the old file so the cockpit shows an unknown vehicle and the publish will be retried on the next arbiter use.

#### Complexity

Not analyzed

---



### _read_shared_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _read_shared_context(self) -> tuple[str, dict[str, Any]]:
```

#### Description

Reads the currently published shared context and returns its state together with the associated payload.

The state is one of the literal strings "missing", "unreadable", "ended", or "live", and the payload is a dictionary of context data.

#### Returns

**Type:** `tuple[str, dict[str, Any]]`

—

#### Complexity

Not analyzed

---



### _sync_shared_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _sync_shared_context(self) -> None:
```

#### Description

Synchronize this arbiter's view of the shared vehicle context with the MCP server's published state.

The caller must hold the arbiter's lock; the method processes each incoming publication exactly once so that after applying a publication this process's own sensor readings take effect until the next publication, and it marks the vehicle as unknown if the publisher disappears or its file is removed.

#### Complexity

Not analyzed

---



### _shifted

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _shifted(raw: Any) -> float | None:
```

#### Description

Convert or interpret an input value named `raw` into a shifted numeric value expressed as a float, returning None when the input cannot be converted or is not applicable.

The function encapsulates the logic for producing a normalized or adjusted floating-point result from arbitrary raw input.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `raw` | `Any` | ✅ | — |

#### Returns

**Type:** `float | None`

—

#### Complexity

Not analyzed

---



### get_esys_server_session

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def get_esys_server_session(self) -> dict[str, str]:
```

#### Description

Retrieve the eSys server session information used by this VehicleBusArbiter.

The method returns a mapping of session-related string values (for example headers, tokens, or identifiers) keyed by string names that the arbiter uses to communicate with the eSys server.

#### Returns

**Type:** `dict[str, str]`

—

#### Complexity

Not analyzed

---



### verify_state_writable

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def verify_state_writable(self) -> tuple[bool, str]:
```

#### Description

Perform a pre-flight check to ensure the vehicle bus state is writable before any live mutating operation begins, guaranteeing that bus latch changes can be persisted.

It verifies conditions that must hold true so subsequent operations can safely modify and store bus state.

#### Returns

**Type:** `tuple[bool, str]`

—

#### Complexity

Not analyzed

---



### register_detached_worker

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def register_detached_worker(self, pid: int | None, *, process_name: str = '', creation_time: int | None = None) -> None:
```

#### Description

Records the PID of a detached worker process so that corrupt-state or kernel-event recovery mechanisms will not release locks while the worker is still active.

It ensures the arbiter is aware of long-running or background processes and treats them as active to prevent premature recovery actions.


pid is the process identifier of the detached worker and may be None; process_name is an optional descriptive name for the process; creation_time is an optional integer timestamp indicating when the process was created.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pid` | `int | None` | ✅ | — |
| `process_name` = `''` | `str` | ❌ | — |
| `creation_time` = `None` | `int | None` | ❌ | — |

#### Complexity

Not analyzed

---



### _check_known_detached_workers

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _check_known_detached_workers(self) -> tuple[bool | None, int | None, str]:
```

#### Description

Checks whether any worker process that was detached by this arbiter is still running and removes records of any that have exited.

It inspects known detached workers, prunes entries for processes that are no longer active, and reports the current state for a relevant worker if found.


Returns a tuple of (is_running, pid, status_message) where is_running is True/False or None if unknown, pid is the worker process id or None if not available, and status_message is a string describing the observed state.

#### Returns

**Type:** `tuple[bool | None, int | None, str]`

Returns a tuple of (is_running, pid, status_message) where is_running is True/False or None if unknown, pid is the worker process id or None if not available, and status_message is a string describing the observed state.

#### Complexity

Not analyzed

---



### attach_unresolved_stage_dir

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def attach_unresolved_stage_dir(self, stage_dir_path: str) -> None:
```

#### Description

Appends a deferred temporary staging directory path to an existing unresolved latch record, ensuring the latch's existing pid, creation_time, and nonce values are preserved (not overwritten).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `stage_dir_path` | `str` | ✅ | — |

#### Complexity

Not analyzed

---



### mark_unresolved_operation

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def mark_unresolved_operation(self, *, operation: str, owner: str = 'ista_operation', process_name: str = 'TestAutomation.exe', pid: int | None = None, vin: str = '', error_code: str = 'ERR_EXECUTION_STATE_UNKNOWN', reason: str = '', stage_dir_path: str = '') -> dict[str, Any]:
```

#### Description

Persistently latch the vehicle bus state after an indeterminate or timed-out operation, recording relevant details including the operation name and process information (with exact Win32 process creation time when available).

It ensures the unresolved operation and its context are stored so the bus remains marked as latched.


Most parameter names are self-explanatory; note that pid is optional and used to record the exact Win32 process creation time for the referenced process, and stage_dir_path is the filesystem location used when persistently storing the latch information.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `operation` | `str` | ✅ | — |
| `owner` = `'ista_operation'` | `str` | ❌ | — |
| `process_name` = `'TestAutomation.exe'` | `str` | ❌ | — |
| `pid` = `None` | `int | None` | ❌ | — |
| `vin` = `''` | `str` | ❌ | — |
| `error_code` = `'ERR_EXECUTION_STATE_UNKNOWN'` | `str` | ❌ | — |
| `reason` = `''` | `str` | ❌ | — |
| `stage_dir_path` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### get_unresolved_operation

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def get_unresolved_operation(self) -> dict[str, Any] | None:
```

#### Description

Return the currently tracked unresolved operation for this VehicleBusArbiter instance.

This method fetches and returns the unresolved operation data structure if one exists, otherwise it returns None.

#### Returns

**Type:** `dict[str, Any] | None`

—

#### Complexity

Not analyzed

---



### clear_unresolved_operation

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def clear_unresolved_operation(self, *, operator_verified_ecu_state: bool = False) -> dict[str, Any]:
```

#### Description

Clears an unresolved-operation bus latch only after confirming that the process which previously timed out has actually exited.

Internally it coordinates any needed persistence of an abandoned latch state (via a nested helper _persist_abandoned_if_blocked) before removing the latch.


operator_verified_ecu_state is an optional boolean flag (default False) used to indicate whether the operator has already verified the ECU state before the arbiter proceeds to clear the unresolved operation; setting it True signals that no additional ECU verification is required.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `operator_verified_ecu_state` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _persist_abandoned_if_blocked

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _persist_abandoned_if_blocked() -> None:
```

#### Description

Checks whether an unresolved operation has been abandoned because it is blocked and, if so, records/persists that abandoned state so it is not lost.

This ensures the arbiter saves the abandoned operation's status (for example to durable storage or logs) when it detects the operation cannot proceed due to being blocked.

#### Complexity

Not analyzed

---



### state_file

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def state_file(self) -> Path:
```

#### Description

Provide the filesystem path to the arbiter's state file.

This property gives callers the Path object pointing to where the VehicleBusArbiter stores or reads its persistent state.

#### Returns

**Type:** `Path`

—

#### Complexity

Not analyzed

---



### vehicle_context_file

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def vehicle_context_file(self) -> Path:
```

#### Description

Property that returns the filesystem path to the vehicle context file used by the VehicleBusArbiter.

It provides access to the Path object representing where the arbiter reads or stores the vehicle context.

#### Returns

**Type:** `Path`

—

#### Complexity

Not analyzed

---



### last_vehicle

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def last_vehicle(self) -> dict[str, Any]:
```

#### Description

Provides a thread-safe snapshot of the most recent verified vehicle context, including identifiers such as VIN, network information like IP, and any associated telemetry.

It returns the current last-known vehicle state in a safe-to-read form without modifying internal arbiter state.

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### current_lease

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def current_lease(self) -> BusLease | None:
```

#### Description

Property that provides access to the arbiter's currently held bus lease.

It returns the active BusLease object if the arbiter presently has a lease on the vehicle bus, or None when no lease is held.

#### Returns

**Type:** `BusLease | None`

—

#### Complexity

Not analyzed

---



### external_bus_state

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def external_bus_state(exclude_esys_pids: set[int] | None = None) -> dict[str, Any]:
```

#### Description

Determine the presence of external bus-holder processes and report their state as one of three values: 'clear', 'present', or 'unknown'.

The function never reports 'clear' when detection fails and distinguishes exclusion of specific managed E-Sys PIDs from other external E-Sys JVM instances.


exclude_esys_pids is an optional set of exact managed Batch Server PID integers to ignore (and their direct child JVM spawned by E-Sys.bat); any other external E-Sys JVM instances still count as 'present'.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `exclude_esys_pids` = `None` | `set[int] | None` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### detect_external_bus_holders

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def detect_external_bus_holders() -> list[str]:
```

#### Description

Provides an advisory list of external BMW GUI or CLI processes that might be holding ownership of ENET/ICOM vehicle buses.

It is used to inform callers about external software that could affect the bus state (see external_bus_state for tri-state details).

#### Returns

**Type:** `list[str]`

—

#### Complexity

Not analyzed

---



### status

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def status(self, *, check_external: bool = False) -> dict[str, object]:
```

#### Description

Gather and return the current status of the VehicleBusArbiter as a dictionary.

When check_external is True it will also include or perform additional external checks (the implementation contains a nested helper _on_probe_abandoned to handle probe abandonment during that process).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `check_external` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `dict[str, object]`

—

#### Complexity

Not analyzed

---



### _on_probe_abandoned

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _on_probe_abandoned() -> None:
```

#### Description

Internal handler invoked when a previously started probe operation is abandoned.

It updates the arbiter's internal state to reflect that the probe will no longer complete and triggers any necessary cleanup or follow-up logic (for example cancelling timers, clearing pending probe records, and notifying other components of the abandoned probe).

#### Complexity

Not analyzed

---



### vehicle_context_generation

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def vehicle_context_generation(self) -> int:
```

#### Description

Return the current vehicle context generation counter or identifier without performing the expensive full status() operation.

This provides a lightweight way to check or compare the vehicle's context version/state.

#### Returns

**Type:** `int`

—

#### Complexity

Not analyzed

---



### record_vehicle_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def record_vehicle_context(self, *, vin: str = '', interface: str = '', target_ip: str = '', voltage_v: float | None = None, rpm: float | None = None, vehicle_speed_kmh: float | None = None, gear_position: str = '', voltage_measured_mono: float | None = None, rpm_measured_mono: float | None = None, speed_measured_mono: float | None = None, gear_measured_mono: float | None = None, series: str = '', mainseries: str = '', architecture: str = '', drivetrain: str = '', gateway_prg: str = '', discovered_ecus: dict[str, str] | None = None, has_egs: bool | None = None, telemetry_source: str = 'live_ediabas', reset_if_vin_missing: bool = False, clear_missing_telemetry: bool = False, clear_missing_voltage: bool | None = None, clear_missing_rpm: bool | None = None, expect_generation: int | None = None) -> int | None:
```

#### Description

Records the current vehicle context (VIN, interface, telemetry readings, vehicle metadata, and discovered ECUs) into the arbiter and returns the resulting context generation.

If expect_generation is provided, the function will only perform the record when the current context generation still matches that value, otherwise it does nothing and returns None.


Most parameter names are self-explanatory (VIN, interface, IP, telemetry values, vehicle metadata, etc.). Notable parameters: discovered_ecus is a mapping of ECU identifiers to names/roles, telemetry_source selects the source of telemetry (default 'live_ediabas'), reset_if_vin_missing controls whether to reset context when VIN is absent, and the clear_missing_* flags influence whether missing telemetry or measurements should be cleared when recording.

Returns the new context generation as an integer when recording occurs, or None if no recording was performed (for example when expect_generation mismatches).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `interface` = `''` | `str` | ❌ | — |
| `target_ip` = `''` | `str` | ❌ | — |
| `voltage_v` = `None` | `float | None` | ❌ | — |
| `rpm` = `None` | `float | None` | ❌ | — |
| `vehicle_speed_kmh` = `None` | `float | None` | ❌ | — |
| `gear_position` = `''` | `str` | ❌ | — |
| `voltage_measured_mono` = `None` | `float | None` | ❌ | — |
| `rpm_measured_mono` = `None` | `float | None` | ❌ | — |
| `speed_measured_mono` = `None` | `float | None` | ❌ | — |
| `gear_measured_mono` = `None` | `float | None` | ❌ | — |
| `series` = `''` | `str` | ❌ | — |
| `mainseries` = `''` | `str` | ❌ | — |
| `architecture` = `''` | `str` | ❌ | — |
| `drivetrain` = `''` | `str` | ❌ | — |
| `gateway_prg` = `''` | `str` | ❌ | — |
| `discovered_ecus` = `None` | `dict[str, str] | None` | ❌ | — |
| `has_egs` = `None` | `bool | None` | ❌ | — |
| `telemetry_source` = `'live_ediabas'` | `str` | ❌ | — |
| `reset_if_vin_missing` = `False` | `bool` | ❌ | — |
| `clear_missing_telemetry` = `False` | `bool` | ❌ | — |
| `clear_missing_voltage` = `None` | `bool | None` | ❌ | — |
| `clear_missing_rpm` = `None` | `bool | None` | ❌ | — |
| `expect_generation` = `None` | `int | None` | ❌ | — |

#### Returns

**Type:** `int | None`

Returns the new context generation as an integer when recording occurs, or None if no recording was performed (for example when expect_generation mismatches).

#### Complexity

Not analyzed

---



### _valid_finite_num

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _valid_finite_num(val: float | None) -> float | None:
```

#### Description

Check whether the provided value is a valid finite numeric and return it unchanged if so; otherwise return None.

This helper normalizes inputs by allowing either a float or None and ensuring non-finite numbers (such as NaN or infinities) are treated as invalid.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `val` | `float | None` | ✅ | — |

#### Returns

**Type:** `float | None`

—

#### Complexity

Not analyzed

---



### _eff_mono

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _eff_mono(measured: float | None) -> float:
```

#### Description

Internal helper that takes an optional measured numeric value and produces an effective (non-optional) monotonic float value for use in the vehicle context recording logic.

It is intended to normalize or map a possible None or float input into a concrete float representing the effective measurement.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `measured` | `float | None` | ✅ | — |

#### Returns

**Type:** `float`

—

#### Complexity

Not analyzed

---



### get_fresh_context

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def get_fresh_context(self, *, vin: str = '', max_age_s: float = 300.0, voltage_max_age_s: float = 15.0, rpm_max_age_s: float = 15.0) -> dict[str, Any]:
```

#### Description

Return a current vehicle context taken from cached data while enforcing separate time-to-live checks for voltage, RPM, and speed readings and requiring the context to match a specific vehicle identification number (VIN) when provided.

It ensures the returned context is 'fresh' according to the provided age limits and strict VIN binding.


vin, if given, restricts the returned context to that vehicle; max_age_s is the general freshness window for cached context, while voltage_max_age_s and rpm_max_age_s set shorter, independent TTLs for voltage and RPM (and speed) values so those fields are validated separately.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `vin` = `''` | `str` | ❌ | — |
| `max_age_s` = `300.0` | `float` | ❌ | — |
| `voltage_max_age_s` = `15.0` | `float` | ❌ | — |
| `rpm_max_age_s` = `15.0` | `float` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### acquire

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def acquire(self, owner: BusOwner, operation: str, *, interface: str = 'ENET', target_ip: str = '', vin: str = '', use_esys_server: bool | None = None, emergency_abort: bool = False, timeout_s: float = 5.0) -> Iterator[BusLease]:
```

#### Description

Context manager that acquires exclusive access (a lease) to a vehicle bus for a given owner and operation, handling interface selection, optional target IP/VIN, and coordination with an ESys server if requested.

It yields a BusLease while the lease is held and ensures proper release, with logic to optionally abort on emergency and to wait up to a timeout for acquisition. The nested helper _check_esys_server_locked is used to verify ESys server locking when applicable.


use_esys_server controls whether to coordinate the lease via an external ESys server (None meaning default behavior); emergency_abort, when true, causes the acquire attempt to fail fast in emergency conditions; timeout_s sets how long (in seconds) to wait for the lease before timing out. Other parameters (interface, target_ip, vin) select the bus interface and identify the target vehicle.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `owner` | `BusOwner` | ✅ | — |
| `operation` | `str` | ✅ | — |
| `interface` = `'ENET'` | `str` | ❌ | — |
| `target_ip` = `''` | `str` | ❌ | — |
| `vin` = `''` | `str` | ❌ | — |
| `use_esys_server` = `None` | `bool | None` | ❌ | — |
| `emergency_abort` = `False` | `bool` | ❌ | — |
| `timeout_s` = `5.0` | `float` | ❌ | — |

#### Returns

**Type:** `Iterator[BusLease]`

—

#### Complexity

Not analyzed

---



### _check_esys_server_locked

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _check_esys_server_locked() -> None:
```

#### Description

Checks whether the ESYS server is currently locked before proceeding with an acquire operation; if the server is locked, this helper enforces the arbiter's locking policy (for example by raising an error or preventing further progress).

It is an internal validation used by VehicleBusArbiter.acquire to ensure the ESYS server state is acceptable.

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
