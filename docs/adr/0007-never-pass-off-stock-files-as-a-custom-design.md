# 7. Never pass off stock files as a custom design

Date: 2026-12-22

## Status

Accepted

## Context

The app ships ready-made STL files for the standard design because they load instantly. Handing them out for other
measurements would give someone a pole that does not fit, after hours of printing.

## Decision

Stock files are used only when every geometry setting equals the standard design. Anything else is generated. A kit is
released only once every part has been generated and measured against the plan. An edit that changes geometry withdraws
it.

## Consequences

- A failed or cancelled run yields nothing rather than a partial kit.
- Without the CAD engine, custom designs are refused.
- Changing only the number of sections or the printer size keeps the generated files.
