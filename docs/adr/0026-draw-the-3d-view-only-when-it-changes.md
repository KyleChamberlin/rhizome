# 26. Draw the 3D view only when it changes

Date: 2026-12-22

## Status

Accepted

## Context

The preview drew on every display frame, which kept the processor busy while nothing moved. The user did not ask for
this change.

## Decision

The viewer draws a frame only after something called `invalidate()`: new parts, a moved camera, a resize or a restored
graphics context.

## Consequences

- Code that changes the scene must call `invalidate()`, or the change stays invisible.
- After a drag the view glides on for a few seconds, longer on a busy machine. The spec waits for it to come to rest.
- A browser refuses to restore a lost context until its `webglcontextlost` event has been handled, so the spec restores
  it in a later task.
