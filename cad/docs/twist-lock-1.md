# Connector specification: twist-lock-1

The joint between anchor, base, sections and reservoir since CAD 0.2.0. `cad/rhizome.scad` is the source; this page
explains it. Lengths are in mm. The numbers are starting points and have not been tried in plastic.

![Track side, lug side and both locked together, cut open](connector.png)

Since CAD 0.7.0 the part with the pilot is the upper one: every piece stands with its narrow end down in a socket. The
lock itself did not change.

## Compatibility

A part fits only parts with the same connector version, pole diameter and lock settings. It never fits the screw-thread
parts of CAD 0.1.0. Anchor, base, reservoir and rod guide from before CAD 0.7.0 have the same lock but the wrong end, so
they do not fit a pole that stands this way up. The version is in `print-manifest.json`, in the names of single
downloads and in the OpenSCAD console. Any change to the values under "Fixed shape" or "Angles" needs a new version
name.

## Fixed shape

`R` is half the pole diameter. Nothing scales with the diameter, so walls stay printable on thin poles.

| Feature                               | Value                 | At 40 | At 65 |
| ------------------------------------- | --------------------- | ----: | ----: |
| Pilot outer radius                    | R - 5.2               |  14.8 |  27.3 |
| Bore radius                           | pilot - 3             |  11.8 |  24.3 |
| Socket radius                         | pilot + radial gap    | 15.15 | 27.65 |
| Wall behind the tracks at 0.35 gap    | 3.4 - radial gap      |  3.05 |  3.05 |
| Pilot length, socket depth            | 18, 18.65             |       |       |
| Lug height above the shoulder         | 10 to 16              |       |       |
| Lug depth                             | 1.8, faces at 45°     |       |       |

The radial budget is `pilot + 1.8 + radial gap + wall <= R`, with at least 2.4 of wall. Poles from 30 to 120 are
allowed; under 40 for test prints only.

## Angles

All parts share one zero: the rear, which is the closed side and the direction in which the anchor is offset. Angles are
those in the CAD file, where the pilot points up.

| Feature                  | Male part     | Socket, way in | Socket, locked |
| ------------------------ | ------------- | -------------- | -------------- |
| Key lug, 36° wide        | 0°            | -35°           | 0°             |
| Two lugs, 20° wide       | 120° and 240° | 85° and 205°   | 120° and 240°  |
| Click tongue and grooves | 180°          | 145°           | 180°           |
| Outside mark             | 180°          | 145°, short    | 180°, long     |

The upper part goes in 35° short of its final position and turns clockwise, seen from above, until the lugs meet the
ends of the tracks. The key lug is 8° wider on each side than a normal channel.

## Working parts

- **Pull:** lug undersides and tracks climb together, 0.8 over the turn. Their gap shrinks from 1.05 at the start to
  `lock_axial_gap` when locked, over the whole face of the lug.
- **Click:** a 1.8 thick tongue in the pilot carries a bump that has to bend 0.35 inward between two grooves. At rest,
  locked or not, nothing is strained.
- **Rod guide:** rests on the funnel above the pilot, at the bottom of each section, so it cannot block the tongue.

## Settings and limits

| Setting           | Default | Range     | Change it when                                 |
| ----------------- | ------: | --------- | ---------------------------------------------- |
| `lock_radial_gap` |    0.35 | 0.15-0.8  | the pilot binds or wobbles                     |
| `lock_axial_gap`  |    0.25 | 0.1-0.65  | the turn is stiff, or parts rattle up and down |
| `detent_click`    |    0.35 | up to 0.6 | the click is too weak or too stiff             |
