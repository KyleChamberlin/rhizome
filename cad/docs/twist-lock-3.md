# Connector specification: twist-lock-3

The joint between anchor, base, sections and reservoir since CAD 0.9.0. `cad/rhizome.scad` is the source; this page
explains it. Lengths are in mm.

**What has been tried in print:** Kyle printed test pieces at 45 mm in PETG. Three springs, 3 thick, clicked and held
well by hand. With lugs that tighten at the end it fits snugly and stays together. With the steep bumps of this version
it also clicks well. A bump with a back of 60 degrees, which drops 1.4 degrees before the end, was too tight and did not
seat. Other diameters are not known to have been printed. Nothing has been loaded.

![Track side, lug side and both locked together, cut open](connector.png)

The part with the pilot is the upper one: every piece stands with its narrow end down in a socket.

## Compatibility

A part fits only parts with the same connector version, pole diameter and lock settings. Anchor, base, sections,
reservoir and rings from before CAD 0.9.0 do not belong with these. Those with `twist-lock-1` do not fit: a new narrow
end has two more bumps than their sockets have grooves. Those with `twist-lock-2`, CAD 0.8.0, differ only in the bumps
and grooves. On paper their narrow ends rest freely in new sockets, while new narrow ends on thin poles stay bent by
less than 0.1 in old sockets. Nobody has printed that mix. Lid and rod guide have no lock; those since CAD 0.7.0 still
fit. The version is in `print-manifest.json`, in the names of single downloads and in the OpenSCAD console. Any change
to the values under "Fixed shape", "Angles" or "Working parts" needs a new version name.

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

| Feature             | Male part     | Socket, way in | Socket, locked |
| ------------------- | ------------- | -------------- | -------------- |
| Key lug, 36° wide   | 0°            | -35°           | 0°             |
| Two lugs, 20° wide  | 120° and 240° | 85° and 205°   | 120° and 240°  |
| Springs and grooves | 64, 180, 296° | 29, 145, 261°  | 64, 180, 296°  |
| Outside mark        | 180°          | 145°, short    | 180°, long     |

The upper part goes in 35° short of its final position and turns clockwise, seen from above, until the lugs meet the
ends of the tracks. The key lug is 8° wider on each side than a normal channel.

## Working parts

- **Pull:** lug undersides and tracks climb together, 0.6 over the turn. The gap between them shrinks from 0.5 until
  they touch about 6° before the end. From there they pull the shoulders together, `lock_squeeze` past touching. Their
  faces slope at 45°, so the same pull centres the part and takes away the sideways play.
- **Click:** three springs between the lugs, as thick as the pilot wall, 9 wide and cut free down to 1.5 from the
  shoulder. Each carries a bump that bends 0.5 inward between two grooves. That is more than `lock_radial_gap`, and
  there are three of them, so a part that is pushed aside cannot slip past. The bumps keep the lugs from turning back.
- **Snap:** the front of a bump is round and rides up gently. Its back is steep, so the spring drops into the groove
  over the last 2 degrees of the turn. It must not drop later: by then the lugs pull so hard that the turn can stop
  short. So on poles over 45 the back gets less steep, down to 35 degrees at 57, and from there the groove gets wider
  instead. On thin poles the bump drops a little earlier.
- **Undoing:** the steep back has to be climbed again. Calculated with a friction of 0.3, the springs resist with about
  2.3 N m at 45 and 2.4 at 65, two to three times as much as round bumps.
- **Fit of the grooves:** 0.25 around the bump on the way in, 0.1 when locked. On poles over 57 the locked groove leaves
  more behind the bump: 0.3 at 65, 1.3 at 120. The lugs still press there.
- **Springs in numbers:** calculated, not measured: about 46 N per mm at the bump and 1.7% strain in the plastic while
  turning. At rest they carry nothing. With slits that end higher, the same thickness would be twice as stiff and strain
  half as much again, across the layers.
- **Bed edge:** edges that stand on the print bed are bevelled 0.7, so that elephant foot does not hold the shoulders
  apart.
- **Rod guide:** rests on the funnel above the pilot, at the bottom of each section, so it cannot block the springs.

## Settings and limits

| Setting           | Default | Range     | Change it when                                                                  |
| ----------------- | ------: | --------- | ------------------------------------------------------------------------------- |
| `lock_radial_gap` |    0.35 | 0.15-0.8  | the pilot is hard to push in, or wobbles before the turn                        |
| `lock_squeeze`    |     0.1 | -0.2-0.3  | the end of the turn is too stiff (less), or locked parts still have play (more) |
| `detent_click`    |     0.5 | up to 0.6 | the click is too weak or too stiff                                              |

A negative `lock_squeeze` leaves that much of a gap. `tests/twist-lock.cad.ts` checks nine sizes and gaps, centred and
pushed aside in twelve directions.
