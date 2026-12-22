# 2. Customer files are not checked for holes

## Where

`checkBinaryStl` in `site/stl.js`, called for every generated part.

## What is wrong

It checks the file length, that coordinates are finite, and the outer size. A mesh with a hole or a flipped face passes and
reaches the grower as a finished kit. `mise run test:cad` proves closed meshes for one design only.

## What we want

The browser refuses a part unless every edge is shared by two triangles that run along it in opposite directions, and tells
the grower that the part could not be made.
