<!-- METADATA: {"source_path": "src/bmw_ai_bridge/ui_server.py", "source_sha": "c3df7d571189616ec998c7299ef176941ada3e34", "extraction_quality": "full_ast", "model": "gpt-5-mini", "generated_at": "2026-12-30T04:14:32Z", "doc_type": "file"} -->
<details>
<summary>Documentation Metadata (click to expand)</summary>

```json
{
  "doc_type": "file_overview",
  "file_path": "src/bmw_ai_bridge/ui_server.py",
  "source_hash": "06e8b87e1744e80e6a1c4cb1b8a601ddf193a90fae992e52786a226c00546088",
  "last_updated": "2026-12-30T04:13:50.605569+00:00",
  "git_sha": "c3df7d571189616ec998c7299ef176941ada3e34",
  "tokens_used": 22316,
  "complexity_score": 8,
  "estimated_review_time_minutes": 60,
  "external_dependencies": [
    "__future__",
    "asyncio",
    "ipaddress",
    "json",
    "math",
    "mimetypes",
    "secrets",
    "threading",
    "time",
    "webbrowser",
    "contextlib",
    "datetime",
    "pathlib",
    "typing",
    "urllib.parse",
    "starlette.applications",
    "starlette.middleware.base",
    "starlette.requests",
    "starlette.responses",
    "starlette.routing",
    "re",
    "uvicorn"
  ]
}
```

</details>

[Documentation Home](../../README.md) > [src](../README.md) > [bmw_ai_bridge](./README.md) > **ui_server**

---

# ui_server.py

> **File:** `src/bmw_ai_bridge/ui_server.py`

![Complexity: High](https://img.shields.io/badge/Complexity-High-red) ![Review Time: 60min](https://img.shields.io/badge/Review_Time-60min-blue)

## 📑 Table of Contents


- [Overview](#overview)
- [Dependencies](#dependencies)
- [Architecture Notes](#architecture-notes)
- [Maintenance Notes](#maintenance-notes)
- [Functions and Classes](#functions-and-classes)

---

## Overview

This module implements the server-side wiring for a strictly zero-write, loopback-only web UI for the BMW AI Cockpit. It provides helpers to construct a Starlette ASGI application (create_ui_app) and to run it locally (run_ui_server), enforces loopback-only access and origin checks, and adds middleware (ui_server._SecurityHeadersMiddleware) that injects security headers. The file contains numerous utility functions focused on safely handling host and origin parsing, filesystem resolution and metadata (safe resolving under a base directory, scanning backups and exports, and reading tail data for audits), and robust JSON serialization that replaces non-finite floats, tuples, and surrogate code units so Starlette JSON responses do not fail.

## Dependencies

### External Dependencies

| Module | Usage |
| --- | --- |
| `__future__` | from __future__ import annotations |
| `asyncio` | import asyncio |
| `ipaddress` | import ipaddress |
| `json` | import json |
| `math` | import math |
| `mimetypes` | import mimetypes |
| `secrets` | import secrets |
| `threading` | import threading |
| `time` | import time |
| `webbrowser` | import webbrowser |
| `contextlib` | from contextlib import asynccontextmanager |
| `datetime` | from datetime import datetime, timezone |
| `pathlib` | from pathlib import Path |
| `typing` | from typing import Any, AsyncIterator |
| `urllib.parse` | from urllib.parse import urlparse |
| `starlette.applications` | from starlette.applications import Starlette |
| `starlette.middleware.base` | from starlette.middleware.base import BaseHTTPMiddleware |
| `starlette.requests` | from starlette.requests import Request |
| `starlette.responses` | from starlette.responses import FileResponse, HTMLResponse, JSONResponse, Response, StreamingResponse |
| `starlette.routing` | from starlette.routing import Route |
| `re` |     import re |
| `uvicorn` |     import uvicorn |

### Internal Dependencies

| Module | Usage |
| --- | --- |
| `arbiter` | from .arbiter import BusConflictError, VehicleBusArbiter |
| `bmw_dictionaries` | from .bmw_dictionaries import (
    FSC_DESCRIPTIONS,
    SFA_TOKEN_DESCRIPTIONS,
    SVT_ECU_DESCRIPTIONS,
    SVT_PROCESS_CLASS_DESCRIPTIONS,
    describe_svt_xml,
) |
| `cheatsheets` | from .cheatsheets import CheatsheetCatalog |
| `clients.ista_client` | from .clients.ista_client import IstaDotNetClient, normalize_com_port |
| `clients.ista_kb` | from .clients.ista_kb import IstaKnowledgeBase |
| `config` | from .config import BridgeConfig |
| `diagnostics` | from .diagnostics import is_unresolved_response |
| `mcp_helpers` | from .mcp_helpers import is_ediabas_job_mutating |
| `opencafdmap` | from .opencafdmap import OpenCafdMapStore |
| `presets` | from .presets import ALL_TELEMETRY_PRESETS, UNIVERSAL_ECU_ADDR_MAP |
| `safety` | from .safety import is_valid_sgbd_name, is_valid_vin |
| `ui_events` | from .ui_events import McpUiEventBus, check_ai_priority_shield |

## 📁 Directory

This file is part of the **bmw_ai_bridge** directory. View the [directory index](./README.md) to see all files in this module.

## Architecture Notes

- Uses Starlette for ASGI app composition and middleware integration.
- Contains explicit loopback and origin validation to enforce local-only access.
- Implements filesystem-safe resolution and metadata functions to prevent path traversal and symlink escape.
- Provides JSON sanitization to guard against non-finite floats and surrogate characters before responding.
- Includes a custom graceful server class that subclasses uvicorn.Server for SSE and shutdown behavior.

## Maintenance Notes

- Create and configure a Starlette application that serves the BMW AI Cockpit UI and related endpoints (create_ui_app).
- Launch a strictly loopback-only web server for the UI, including a graceful SSE-capable server class for shutdown handling (run_ui_server and _GracefulSseServer).
- Enforce secure and correct host/origin handling with functions to parse Host headers, detect loopback origins, and validate local network endpoints (_parse_host_header, _is_loopback_host_header, _is_same_loopback_origin, _validate_ui_enet_target).
- Provide filesystem safety utilities to resolve and validate paths under a base directory, determine modification times, and scan/export UI-related files without permitting traversal or symlink escapes (_safe_resolve_under, _safe_path_mtime, _scan_backups, _scan_exports).
- Sanitize and extract runtime data for the UI, including strict JSON sanitization and parsing of scalar readings from EDIABAS job results for live gauges (_sanitize_json_strict, _parse_scalar_float, _extract_scalar_reading).


---

## Constants

| Name | Type | Value |
| --- | --- | --- |
| `STATIC_DIR` | — | `Path(__file__).resolve().parent / 'ui_static'` |
| `UI_GAUGE_PRESETS` | `dict[str, dict[str, Any]]` | `{'cockpit_sport_gauges': {'name': 'Sport Gauges (RPM / Prędkość / Boost / Temp / IBS)', '…` |



---

## Functions and Classes


### _parse_host_header

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _parse_host_header(host_val: str, *, default_port: int | None = None) -> tuple[str, int | None] | None:
```

#### Description

Parses an HTTP Host header value to extract the host (IPv4, hostname, or bracketed IPv6) and an optional port, validating that any provided port is within the allowed range 1..65535.

It returns a normalized pair of (host, port) or None if parsing/validation fails.


host_val is the Host header string to parse; default_port, if provided, is used when the header does not include an explicit port (otherwise port may be None).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `host_val` | `str` | ✅ | — |
| `default_port` = `None` | `int | None` | ❌ | — |

#### Returns

**Type:** `tuple[str, int | None] | None`

—

#### Complexity

Not analyzed

---



### _is_loopback_host_header

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_loopback_host_header(host_val: str, *, allow_testserver: bool = False) -> bool:
```

#### Description

Determine whether a given Host header value corresponds to a loopback (local) host.

The function inspects the host string (which may include a port) and optionally treats a special testserver name as allowed loopback.


host_val is the Host header string to check; allow_testserver, when True, makes the function accept a special test server hostname in addition to standard loopback names/addresses.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `host_val` | `str` | ✅ | — |
| `allow_testserver` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _is_same_loopback_origin

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _is_same_loopback_origin(origin_val: str, host_hdr: str) -> bool:
```

#### Description

Check whether an Origin header value represents an http or https loopback origin and that its host (hostname and port) exactly matches the provided Host header, enforcing that requests from loopback origins must also match the Host header to prevent cross-port local CSRF.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `origin_val` | `str` | ✅ | — |
| `host_hdr` | `str` | ✅ | — |

#### Returns

**Type:** `bool`

—

#### Complexity

Not analyzed

---



### _validate_ui_enet_target

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _validate_ui_enet_target(interface: str, target: str) -> str | None:
```

#### Description

Checks whether the given interface and target values constitute a valid UI ethernet (enet) target and returns a normalized/validated target string when valid.

If the inputs do not represent a valid enet target, it returns None.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `interface` | `str` | ✅ | — |
| `target` | `str` | ✅ | — |

#### Returns

**Type:** `str | None`

—

#### Complexity

Not analyzed

---



### _SecurityHeadersMiddleware

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 1](https://img.shields.io/badge/Methods-1-blue)

#### Description

This middleware class implements an asynchronous HTTP middleware that handles incoming requests and outgoing responses to enforce HTTP-level security behavior.

Within the ui_server module, this middleware centralizes HTTP security handling for the server's endpoints. It integrates into the server's middleware stack to ensure consistent application of security processing on all requests and responses.

Responsibilities:
- Intercept incoming HTTP requests and outgoing responses as part of the middleware pipeline (inherited from BaseHTTPMiddleware).
- Asynchronously execute the dispatch method to perform security-related processing for each request/response cycle.
- Modify or augment responses with security-relevant behavior (for example, adding or enforcing headers) before they are returned to the client.
- Call the next handler in the pipeline and ensure proper propagation of the request/response flow while applying security logic.

#### Inheritance

**Inherits from:** `BaseHTTPMiddleware`

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `dispatch` | instance | Method dispatch.<br>**Signature:** `async def dispatch(self, request: Request, call_next: Any) -> Response:` |

---



### dispatch

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def dispatch(self, request: Request, call_next: Any) -> Response:
```

#### Description

Asynchronous middleware entry point that receives an HTTP request, forwards it to the next handler in the ASGI/Starlette/FastAPI pipeline, and applies security-related HTTP headers to the outgoing response before returning it.

request is the incoming HTTP Request object; call_next is the callable to invoke the next handler in the request pipeline and obtain the Response.

Returns the modified Response object that will be sent to the client (typically the next handler's response with security headers added).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |
| `call_next` | `Any` | ✅ | — |

#### Returns

**Type:** `Response`

Returns the modified Response object that will be sent to the client (typically the next handler's response with security headers added).

#### Complexity

Not analyzed

---



### _safe_resolve_under

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _safe_resolve_under(base_dir: Path, rel_path: str) -> Path | None:
```

#### Description

Resolves a given relative path under a specified base directory in a strict manner, rejecting any attempts at directory traversal, absolute paths, or following symlinks that would escape the base directory.

It returns a safe Path when the resolved location stays inside the base directory and None when the input is invalid or would escape.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `base_dir` | `Path` | ✅ | — |
| `rel_path` | `str` | ✅ | — |

#### Returns

**Type:** `Path | None`

—

#### Complexity

Not analyzed

---



### _rel_media_url

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _rel_media_url(exports_dir: Path, file_path: str) -> str:
```

#### Description

Compute and return a relative media URL for a given file path with respect to an exports directory.

The function takes the exports directory path and a file path and builds a string URL that points to the media resource relative to that exports location.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `exports_dir` | `Path` | ✅ | — |
| `file_path` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### _sanitize_json_strict

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _sanitize_json_strict(obj: Any) -> Any:
```

#### Description

Recursively walk the input object and replace values that would break strict Starlette JSON encoding — specifically non-finite floats (NaN/Inf), tuple instances, and lone UTF-16 surrogate code units — so that generating a JSONResponse does not raise a 500 error.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `obj` | `Any` | ✅ | — |

#### Returns

**Type:** `Any`

—

#### Complexity

Not analyzed

---



### _read_audit_tail

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _read_audit_tail(audit_dir: Path, limit: int = 60) -> list[dict[str, Any]]:
```

#### Description

Read the most recent audit entries from files in the given audit directory and return them as a list of dictionaries.

The function limits the number of returned entries to the provided limit (default 60) and likely parses each audit entry into a dict suitable for further display or processing.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `audit_dir` | `Path` | ✅ | — |
| `limit` = `60` | `int` | ❌ | — |

#### Returns

**Type:** `list[dict[str, Any]]`

—

#### Complexity

Not analyzed

---



### _safe_path_mtime

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _safe_path_mtime(p: Path) -> float | None:
```

#### Description

Return the modification time for the given filesystem path in a safe way: obtain the path's mtime as a float (seconds since the epoch) or return None if the mtime cannot be determined (for example if the path does not exist or is inaccessible).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `p` | `Path` | ✅ | — |

#### Returns

**Type:** `float | None`

—

#### Complexity

Not analyzed

---



### _scan_backups

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _scan_backups(backups_dir: Path, limit: int = 30) -> list[dict[str, Any]]:
```

#### Description

Scans a directory of backup candidates and collects information about available backups, applying internal sorting and manifest resolution helpers to produce a list of backup descriptors.

It limits the number of returned entries according to the provided limit and returns metadata for each discovered backup as dictionaries.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `backups_dir` | `Path` | ✅ | — |
| `limit` = `30` | `int` | ❌ | — |

#### Returns

**Type:** `list[dict[str, Any]]`

—

#### Complexity

Not analyzed

---



### _backup_cand_sort_key

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _backup_cand_sort_key(d_path: Path, mt: float) -> tuple[int, float, float, str]:
```

#### Description

Compute a sort key for a backup candidate given its filesystem path and a numeric metric (mt).

The function produces a 4-tuple that can be used to order or rank backup directories consistently.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `d_path` | `Path` | ✅ | — |
| `mt` | `float` | ✅ | — |

#### Returns

**Type:** `tuple[int, float, float, str]`

—

#### Complexity

Not analyzed

---



### _resolve_manifest_rel

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _resolve_manifest_rel(raw_mp: str) -> str:
```

#### Description

Takes a raw manifest path string and computes a resolved/normalized manifest-relative path.

The function converts or normalizes the input string so it can be used reliably as a manifest-relative path within the scanning/backups logic.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `raw_mp` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### _scan_exports

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _scan_exports(exports_dir: Path, limit: int = 40) -> list[dict[str, Any]]:
```

#### Description

Scan a directory of export files and collect information about the available exports, returning a list of metadata entries for those exports.

The function limits the number of entries returned to avoid returning an unbounded list.


exports_dir is the filesystem Path to the directory containing export files; limit is the maximum number of export entries to include in the returned list (default 40).

A list of dictionaries, each representing an export entry (metadata about an export file); the list length will not exceed the provided limit.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `exports_dir` | `Path` | ✅ | — |
| `limit` = `40` | `int` | ❌ | — |

#### Returns

**Type:** `list[dict[str, Any]]`

A list of dictionaries, each representing an export entry (metadata about an export file); the list length will not exceed the provided limit.

#### Complexity

Not analyzed

---



### _parse_scalar_float

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _parse_scalar_float(v: Any) -> float | None:
```

#### Description

Attempt to convert the given input value into a floating-point number.

If the value cannot be converted or represents no value, the function returns None instead of raising an error.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `v` | `Any` | ✅ | — |

#### Returns

**Type:** `float | None`

—

#### Complexity

Not analyzed

---



### _extract_scalar_reading

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _extract_scalar_reading(rd: dict[str, Any], *, prefer_key: str = '', label: str = '') -> dict[str, Any]:
```

#### Description

Parses an EDIABAS job result record for a real-time gauge and produces a cleaned numeric reading with its associated unit and chosen key.

It normalizes and selects the best key for the value (optionally preferring one), extracts a numeric scalar and unit, and returns a compact dictionary representation suitable for UI display or further processing.


rd is the raw EDIABAS result dictionary containing the gauge data to parse. prefer_key (optional) tells the function which key to choose if multiple potential keys exist, and label (optional) can be supplied to override or annotate the returned reading.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `rd` | `dict[str, Any]` | ✅ | — |
| `prefer_key` = `''` | `str` | ❌ | — |
| `label` = `''` | `str` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _finish

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _finish(chosen: tuple[str, float, str, bool], *, scale_mv: bool = False) -> dict[str, Any]:
```

#### Description

Finalize processing of a selected scalar reading represented by a 4-tuple, optionally applying millivolt scaling, and return a dictionary summarizing the processed result.

The function takes the chosen tuple and produces a structured mapping suitable for further use by the UI server.


chosen is a 4-element tuple (str, float, str, bool) that represents the selected reading (for example: an identifier or label, a numeric value, a unit string, and a boolean flag). scale_mv is a keyword-only boolean that, when true, indicates the numeric value should be scaled as millivolts before packaging.

Returns a dict containing the processed components of the chosen reading (e.g., the possibly scaled numeric value, associated label/unit, and status flag) for downstream consumption.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `chosen` | `tuple[str, float, str, bool]` | ✅ | — |
| `scale_mv` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

Returns a dict containing the processed components of the chosen reading (e.g., the possibly scaled numeric value, associated label/unit, and status flag) for downstream consumption.

#### Complexity

Not analyzed

---



### create_ui_app

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def create_ui_app(cfg: BridgeConfig, *, arbiter: VehicleBusArbiter | None = None, ista_kb: IstaKnowledgeBase | None = None, ista_net: IstaDotNetClient | None = None, event_bus: McpUiEventBus | None = None) -> Starlette:
```

#### Description

Create and configure the Starlette ASGI application that serves the BMW AI Cockpit web UI (styled as the ZERO-WRITE Black & Purple interface).

The function sets up internal helpers, lifespan handling, route handlers for static assets and many API endpoints (ISTA search, faults, documents, wiring, torques, VIN lookup, media, ESYS endpoints, telemetry presets, live samples, event streams, and overall state), and wires optional runtime dependencies such as a vehicle bus arbiter, ISTA knowledge/net clients, and an MCP event bus into the app.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cfg` | `BridgeConfig` | ✅ | — |
| `arbiter` = `None` | `VehicleBusArbiter | None` | ❌ | — |
| `ista_kb` = `None` | `IstaKnowledgeBase | None` | ❌ | — |
| `ista_net` = `None` | `IstaDotNetClient | None` | ❌ | — |
| `event_bus` = `None` | `McpUiEventBus | None` | ❌ | — |

#### Returns

**Type:** `Starlette`

—

#### Complexity

Not analyzed

---



### _get_ista_net

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _get_ista_net() -> IstaDotNetClient:
```

#### Description

Create or obtain an IstaDotNetClient used by the UI server to communicate with the ISTA .NET backend.

This helper encapsulates construction/configuration details so the rest of the UI app can interact with ISTA services through a ready-to-use client.

#### Returns

**Type:** `IstaDotNetClient`

—

#### Complexity

Not analyzed

---



### _lifespan

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def _lifespan(app_inst: Starlette) -> AsyncIterator[None]:
```

#### Description

An asynchronous lifespan context manager for a Starlette application that runs during the application's startup and shutdown phases.

It yields control for the duration of the app's lifetime so callers can perform initialization before yielding and cleanup after the yield.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `app_inst` | `Starlette` | ✅ | — |

#### Returns

**Type:** `AsyncIterator[None]`

—

#### Complexity

Not analyzed

---



### _parse_int_qp

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _parse_int_qp(request: Request, name: str, default: int, lo: int, hi: int) -> tuple[int | None, JSONResponse | None]:
```

#### Description

Parse an integer query parameter from an HTTP request, applying a default when the parameter is missing, validating that the parsed value falls within the inclusive [lo, hi] bounds, and returning an error JSONResponse when parsing or validation fails.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |
| `name` | `str` | ✅ | — |
| `default` | `int` | ✅ | — |
| `lo` | `int` | ✅ | — |
| `hi` | `int` | ✅ | — |

#### Returns

**Type:** `tuple[int | None, JSONResponse | None]`

—

#### Complexity

Not analyzed

---



### _arbiter_status_cached_external

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _arbiter_status_cached_external(*, force_refresh: bool = False) -> dict[str, Any]:
```

#### Description

Reads the current arbiter bus and file state every time it is called, while caching slower scans of the tasklist and PowerShell external process checks for 1.5 seconds to avoid repeated expensive work.

It provides a combined status snapshot that mixes always-fresh arbiter state with short-lived cached external process data.


force_refresh: a boolean flag that, when true, forces bypassing or invalidating the short (1.5s) cache so the slow external scans are refreshed immediately.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `force_refresh` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _build_state_snapshot

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _build_state_snapshot() -> dict[str, Any]:
```

#### Description

Constructs and returns a snapshot of the UI server's current internal state.

This function gathers relevant runtime information (such as configuration, connection/status details, and any ephemeral UI-related data) into a single dictionary for inspection, monitoring, or serialization.

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### index_page

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def index_page(_request: Request) -> Response:
```

#### Description

Asynchronously handles an incoming HTTP request for the application's index page and returns an HTTP response containing the page content.

It serves as the endpoint that provides the primary UI HTML or redirect for the root route of the UI app.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_request` | `Request` | ✅ | — |

#### Returns

**Type:** `Response`

—

#### Complexity

Not analyzed

---



### static_asset

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def static_asset(request: Request) -> Response:
```

#### Description

Asynchronously handle an incoming HTTP request for a static UI asset and produce an HTTP response.

This function acts as a request handler in the UI app that retrieves and returns the requested static resource.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `Response`

—

#### Complexity

Not analyzed

---



### static_font

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def static_font(request: Request) -> Response:
```

#### Description

Asynchronous request handler that serves a static font resource for the UI.

It accepts an HTTP request and returns an HTTP response containing the font data (for example when the frontend requests a font file).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `Response`

—

#### Complexity

Not analyzed

---



### api_state

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_state(_request: Request) -> JSONResponse:
```

#### Description

Asynchronous request handler that provides the current application state to clients of the UI.

It is part of the UI server app and returns that state as a JSON response to the incoming HTTP request.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_events_stream

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_events_stream(request: Request) -> StreamingResponse:
```

#### Description

Asynchronously handles an incoming HTTP request and returns a streaming HTTP response that emits server-sent events or other streamed data produced by the nested generator _gen.

It wraps the generator output into a StreamingResponse so the client receives events incrementally rather than as a single completed response.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `StreamingResponse`

—

#### Complexity

Not analyzed

---



### _gen

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def _gen():
```

#### Description

Asynchronously generates a continuous stream of API events for the UI server's event endpoint.

It drives the server-sent/event streaming flow used by create_ui_app to push real-time updates to connected clients.


An asynchronous generator that yields successive event items (messages/frames) to be sent to connected clients as the API event stream, typically in a format suitable for server-sent events or streaming responses.

#### Complexity

Not analyzed

---



### api_ista_search

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_search(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint handler that processes an incoming Request related to an ISTA search operation and produces a JSONResponse.

It receives request data, performs whatever search logic and formatting is implemented in the function, and returns the results as a JSONResponse to the caller.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_ista_fault

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_fault(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint handler named api_ista_fault that processes an incoming Request and produces a JSONResponse.

It is part of the UI server application (create_ui_app) and is intended to handle requests related to ISTA fault operations within that app.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_ista_document

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_document(request: Request) -> JSONResponse:
```

#### Description

Asynchronous handler for the UI server endpoint related to an ISTA document.

It accepts an incoming HTTP request, performs whatever processing or lookup is needed for the ISTA document, and returns the result as a JSON HTTP response.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_ista_wiring

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_wiring(request: Request) -> JSONResponse:
```

#### Description

Asynchronous request handler that implements the API endpoint for ISTA wiring operations; it processes an incoming HTTP Request related to ISTA wiring and produces an HTTP JSON response.

This function is intended to be used as part of the UI server's API surface for ISTA wiring functionality.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_ista_torques

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_torques(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP handler function that processes an incoming Request and produces a JSONResponse for the API endpoint related to ISTA torques.

It is defined as part of the UI server application and intended to be used as an API route handler.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_ista_vin

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_ista_vin(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint handler named api_ista_vin inside ui_server.create_ui_app.

It accepts an incoming Request (likely related to ISTA VIN operations) and produces a JSONResponse for the client.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_media

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_media(request: Request) -> Response:
```

#### Description

Asynchronous HTTP endpoint handler that serves the media-related API for the UI application.

It receives an incoming Request and processes or proxies media operations before producing an HTTP Response to the client.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `Response`

—

#### Complexity

Not analyzed

---



### api_esys_overview

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_esys_overview(_request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint handler that assembles and returns an overview payload for the 'esys' feature as a JSON response.

Internally it uses a nested helper (_collect) to gather the necessary data before packaging it into a JSONResponse for the client.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### _collect

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _collect() -> dict[str, Any]:
```

#### Description

Collects and assembles the data required by the eSys overview API/UI endpoint.

The function gathers whatever internal state or computed values are needed for that overview and packages them into a single mapping.

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### api_esys_cheatsheets

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_esys_cheatsheets(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint handler that processes an incoming Request and returns information about ESYS cheatsheets to the caller.

It acts as a route in the UI server that produces a JSONResponse containing the cheatsheet data for the frontend.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_esys_file

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_esys_file(request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP endpoint that handles requests related to an "esys" file: it processes the incoming Request, reads or generates a preview/metadata for the esys file (using the nested _read_preview helper) and returns the result to the client.

It serves as the API entry point for retrieving information or a preview of an esys file in the UI server.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### _read_preview

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _read_preview() -> tuple[int, bool, str, Any, Any]:
```

#### Description

Read and produce a preview of an eSys file for the UI API.

The function performs the necessary I/O and parsing to build a small preview representation suitable for display in the UI.


Returns a 5-tuple containing (HTTP/status code as int, success flag as bool, human-readable message as str, preview payload as Any, auxiliary metadata or error details as Any).

#### Returns

**Type:** `tuple[int, bool, str, Any, Any]`

Returns a 5-tuple containing (HTTP/status code as int, success flag as bool, human-readable message as str, preview payload as Any, auxiliary metadata or error details as Any).

#### Complexity

Not analyzed

---



### api_telemetry_presets

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_telemetry_presets(_request: Request) -> JSONResponse:
```

#### Description

Asynchronous HTTP handler that serves telemetry preset data for the UI.

It accepts an incoming Request and responds with a JSONResponse containing the telemetry presets used by the front-end.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `_request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### api_live_sample

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def api_live_sample(request: Request) -> JSONResponse:
```

#### Description

Handles an asynchronous HTTP API endpoint that provides a strictly read-only live EDIABAS gauge sample.

It enforces CSRF protection, validates the target vehicle/interface, performs an AI-priority yield strategy and unresolved-latching behavior, and uses internal helper checks (_precheck_shield, _ui_iface_family, _vehicle_changed_payload, _poll_once) to generate the response.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `request` | `Request` | ✅ | — |

#### Returns

**Type:** `JSONResponse`

—

#### Complexity

Not analyzed

---



### _precheck_shield

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _precheck_shield() -> tuple[dict[str, Any], dict[str, Any]]:
```

#### Description

Performs internal pre-checks used by the live-sample shield mechanism in the UI server.

It gathers and evaluates the necessary health, configuration, or permission checks required before the shield feature is used and packages the findings into structured dictionaries for callers.

#### Returns

**Type:** `tuple[dict[str, Any], dict[str, Any]]`

—

#### Complexity

Not analyzed

---



### _ui_iface_family

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _ui_iface_family(iface_s: str) -> str:
```

#### Description

Determine and return the network/interface family or category represented by the given interface string.

The function accepts a textual interface identifier and produces a string describing its family/type (for example a normalized family name derived from the input).

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `iface_s` | `str` | ✅ | — |

#### Returns

**Type:** `str`

—

#### Complexity

Not analyzed

---



### _VehicleContextChanged

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green)

#### Description

Represents an exceptional condition raised when the generated context no longer matches and a channel's read was not sent.

Within src/bmw_ai_bridge/ui_server.py, this exception class provides a dedicated error type for the UI server's context generation flow, allowing the rest of the module to detect and respond to situations where channel reads were not sent due to context mismatches.

Responsibilities:
- Act as a specific Exception subclass used to signal that context generation and channel read state have diverged.
- Provide a clear, typed error that callers can catch to handle the situation where a channel's read was not transmitted.
- Serve as a semantic indicator within the module to distinguish this particular synchronization/mismatch error from other exceptions.

#### Inheritance

**Inherits from:** `Exception`

---



### _vehicle_changed_payload

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _vehicle_changed_payload() -> dict[str, Any]:
```

#### Description

Constructs and returns the payload used when the selected vehicle changes in the UI live sample.

The function prepares a dictionary containing the data that the UI or API will consume to notify clients about the vehicle change.

#### Returns

**Type:** `dict[str, Any]`

—

#### Complexity

Not analyzed

---



### _poll_once

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def _poll_once() -> tuple[int, dict[str, Any]]:
```

#### Description

Performs a single polling operation in the api_live_sample component of the UI server.

It initiates one poll cycle and collects the result to be returned to the caller as a status and a data payload.

#### Returns

**Type:** `tuple[int, dict[str, Any]]`

—

#### Complexity

Not analyzed

---



### run_ui_server

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def run_ui_server(cfg: BridgeConfig, *, host: str = '127.0.0.1', port: int = 8765, open_browser: bool = False) -> int:
```

#### Description

Starts a strictly loopback-only Zero-Write BMW AI Cockpit Web UI server, binding to the given host and port and optionally opening a browser.

It launches the UI server intended for local (loopback) use only.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cfg` | `BridgeConfig` | ✅ | — |
| `host` = `'127.0.0.1'` | `str` | ❌ | — |
| `port` = `8765` | `int` | ❌ | — |
| `open_browser` = `False` | `bool` | ❌ | — |

#### Returns

**Type:** `int`

—

#### Complexity

Not analyzed

---



### _GracefulSseServer

![Type: Concrete](https://img.shields.io/badge/Type-Concrete-green) ![Methods: 2](https://img.shields.io/badge/Methods-2-blue)

#### Description

A specialized uvicorn.Server subclass that provides an asynchronous startup sequence and explicit exit handling tailored for the UI server.

This class supplies the run_ui_server workflow with a concrete Server implementation that manages starting and exiting the UI-serving process. It is used by the module to run the HTTP/SSE server with controlled startup and graceful shutdown behavior.

Responsibilities:
- Provide an asynchronous startup routine to initialize and start the uvicorn server within the module's runtime.
- Handle exit and shutdown logic to ensure the server stops cleanly when the application requests termination.
- Coordinate lifecycle events specific to running the UI server so startup and shutdown behave predictably in the surrounding code.

#### Inheritance

**Inherits from:** `uvicorn.Server`

#### Methods

##### Public Methods

| Method | Type | Description |
| --- | --- | --- |
| `startup` | instance | Method startup.<br>**Signature:** `async def startup(self, sockets: list[Any] | None = None) -> None:` |
| `handle_exit` | instance | Method handle_exit.<br>**Signature:** `def handle_exit(self, sig: int, frame: Any) -> None:` |

---



### startup

![Type: Async](https://img.shields.io/badge/Type-Async-blue)

#### Signature

```python
async def startup(self, sockets: list[Any] | None = None) -> None:
```

#### Description

Asynchronously performs the server startup sequence for the _GracefulSseServer instance, initializing whatever asyncio/server state is required so the server can begin accepting connections and handling SSE (server-sent events).

It kicks off the server's listening behavior and prepares it to run under the graceful shutdown/cleanup semantics of the class.


sockets: an optional list of pre-bound socket objects to be used by the server when starting; if None, the server will bind/create its own listening sockets as appropriate.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `sockets` = `None` | `list[Any] | None` | ❌ | — |

#### Complexity

Not analyzed

---



### handle_exit

![Type: Sync](https://img.shields.io/badge/Type-Sync-green)

#### Signature

```python
def handle_exit(self, sig: int, frame: Any) -> None:
```

#### Description

This method is a signal handler invoked when the process should exit (e.g., on SIGINT/SIGTERM).

It performs any necessary graceful shutdown logic for the SSE server, such as initiating cleanup and stopping the server in response to the received signal.

#### Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `sig` | `int` | ✅ | — |
| `frame` | `Any` | ✅ | — |

#### Complexity

Not analyzed

---



---

## Navigation

**↑ Parent Directory:** [Go up](./README.md)

---

*This documentation was automatically generated by AI ([Woden DocBot](https://github.com/marketplace/ai-document-creator)) and may contain errors. It is the responsibility of the user to validate the accuracy and completeness of this documentation.*
