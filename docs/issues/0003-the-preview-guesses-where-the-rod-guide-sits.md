# 3. The preview guesses where the rod guide sits

## Where

`show` in `site/viewer.js`, the expression `z + c.section_length + 18 - 3.85`.

## What is wrong

18 is the thread engagement and 3.85 the depth of the guide seat, `guide_h + 0.45` in `cad/rhizome.scad`. Both are copied as
bare numbers, although the plan already carries `thread_engagement`. A change in the CAD file leaves the guide floating or
sunk in the preview, and no test notices.

## What we want

The viewer takes both distances from the plan, and a test fails when they differ from the CAD file.
