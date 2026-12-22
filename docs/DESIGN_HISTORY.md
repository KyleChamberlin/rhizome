# RHIZOME — product and hardware design history

**Context snapshot · December 20, 2026 · Original CAD 0.1.0, web application 0.2.0-alpha.1**

This document preserves the intent behind the moss pole, rather than just describing the latest code. The receiving agent should use it to evaluate future design changes against the original problem. Decisions below are separated into user requirements, implemented prototype decisions, and unimplemented concepts. No physical iteration is implied by a conceptual choice or a digital render.

## 1. Original problem and user requirements

The user propagated Monstera cuttings and wants to print custom moss poles, release the parametric models as open source, and make them usable in existing plant pots. The conceptual reference was the BravePot modular twist-lock stackable moss pole on Etsy:

<https://www.etsy.com/listing/4634719514/modular-moss-pole-twist-lock-stackable>

The user described the reference as integrating the pole into the pot itself, which they did not want. The original four requirements were:

> 1. Modular design - anchor, base pole, sections, watering cap
> 2. Parameterized - section lengths, anchor diameter, base pole height, size of water reservoir.
> 3. Organic design, rooting entry and moss pole exterior that blend and shape well with the air roots of various plants, no overly geometric or straight exposed designs
> 4. Printable components that don't require support.

The rest of the initial brief made the mechanical requirements unusually specific:

- **Anchor:** circular flat-bottom plate sitting on the bottom of an arbitrary pot, not dependent on a proprietary planter. Expose a threaded attachment point near the outer edge, not at the center. The anchor-to-base joint is a primary stress and failure point and needs a substantial load path.
- **Base pole:** enclosed structural riser, not a rooting section. It should be able to accommodate a standard broom handle as optional reinforcement for very tall poles. The user wants to measure pot diameter and soil height and get a plate that fits and a base that ends at the soil surface. The soil height includes both anchor and base; do not add the whole anchor height again.
- **Common diameter:** overall moss pole diameter drives the attachment sizes across anchor, base, sections, and cap. Parts should connect as one matched system.
- **Rooting sections:** length must be selectable because users have different needs and printer Z heights. Modular stacking should allow extension as the plant grows.
- **Reservoir:** thread compatibility and diameter derive from the shared system; allow reservoir height to vary. The original brief requested watering/dispersion but did not dictate wicks, drip-rate control, or any reservoir shape.

The user later requested a lightweight static web app with no backend, where people design a pole and receive matching STLs, initially asking whether Rust/WebAssembly could power the app. They then explicitly allowed existing libraries in JavaScript, TypeScript, or Rust. They requested an MVP and a handoff for a more capable agentic harness, emphasizing that the handoff include these goals, design decisions, and the iteration/inflection points along the journey.

### Requirement hierarchy

| Requirement                             | Priority                                  | Implication                                                                                                |
| --------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Use existing pots                       | Essential                                 | Pot-floor measurements and clearance, independent flat anchor; unusual shapes need explicit limits         |
| Modular compatible parts                | Essential                                 | Stable connector family; cannot use simple STL scale for customization                                     |
| Organic root access and silhouette      | Essential                                 | Functional moss access plus deliberate irregular, flowing visual language; avoid purely industrial lattice |
| Support-free printing                   | Essential target                          | Design for self-supporting transitions; verify in slicers and real prints before guaranteeing              |
| Strong off-axis buried connection       | Essential                                 | Continuous load path, adequate collars and reinforcement; wet load testing required                        |
| Parametric lengths, diameter, reservoir | Essential                                 | Actual generated CAD geometry, constraints, print envelope and meaningful dimensions                       |
| Optional continuous reinforcement       | Essential capability                      | Real measured plain shaft, not an assumed universal broom thread                                           |
| Static local-first app                  | Essential                                 | WebAssembly/JS browser geometry, no application backend                                                    |
| Rust                                    | User preference; hybrid libraries allowed | Rust for domain core; mature geometry/graphics libraries acceptable                                        |
| Open-source                             | Essential                                 | Source and export recipe, license/notice, independent design, reproducible builds                          |

## 2. Journey and major inflection points

| Stage                         | What changed                                                                                                    | Why / consequence                                                                                                                                                                                                        | Status                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| A. Concept reference          | Stackable commercial pole became a pot-independent modular system                                               | The user wanted to reuse pots and customize each family's dimensions. A separate anchor is fundamental, not an accessory to a special planter.                                                                           | User requirement                                   |
| B. Load path                  | Off-center circular anchor with a broad flared boss; closed buried riser                                        | Off-axis placement lets the plant occupy the center. Lateral bending loads concentrate near the anchor, requiring reinforcement rather than a thin flange/neck.                                                          | Implemented digitally                              |
| C. Interface                  | Chose a continuous coarse trapezoidal thread and load-bearing shoulders, not a quarter-turn bayonet             | One diameter family can use the same connectors; print-fit coupons make clearance measurable. Coarse pitch, tapered flanks and runout favor FDM. This is an independent design choice, not a copied reference mechanism. | Implemented, fit not printed                       |
| D. Height model               | Switched the dimensioning convention to installed shoulders                                                     | The male stub inserts into the next part. Counting printed bounding-box height would double-count engagement and leave the buried base above the soil line.                                                              | Implemented and checked                            |
| E. Organic shell              | Chose a procedural indexed shell with asymmetric leaf-shaped apertures, subtle twist and bark relief            | The original industrial-grid look was not desirable. Pointed upper openings reduce wide bridges, while continuous collars preserve mating strength. Shared topology avoids hundreds of expensive Boolean cuts.           | Implemented; aesthetics still need refinement      |
| F. Reinforcement              | Converted "broom handle" into an optional measured plain shaft through anchor, buried base and guide rings      | No universally assumed broom-thread size. The rod needs a continuous path and lateral guidance; narrow pole families must reject oversized rods instead of hollowing out structural walls.                               | Implemented; structural benefit unverified         |
| G. Water system               | Replaced a presumed simple pierced cap with a vaulted tank and wick passages                                    | A large female socket creates an unsupported ceiling if treated as a flat tank bottom. A cone creates gradual closure; an annular trough directs water to three inclined removable wicks.                                | Implemented; leakage and flow untested             |
| H. Digital hardware milestone | Generated eight default parts and tested connector coupons, plus 50 and 80 mm variants                          | Evidence that default CAD exports form individual manifold solids and that nominal joint rotations are digitally compatible. Not physical proof of support-free printing, safe height, or flow.                          | Verified native CAD, v0.1.0                        |
| I. Web application pivot      | User requested an accessible static browser configurator, rather than expecting every maker to learn OpenSCAD   | Browser-side parameters, validation, 3D inspection, exports and print manifests can turn CAD into a shareable tool while retaining editable source.                                                                      | User requirement                                   |
| J. Library choice             | Retain OpenSCAD as geometry source; investigate existing WASM libraries instead of rewriting CSG                | OpenSCAD WASM can reuse the exact source and assertions. Three.js handles STL viewing; Rust can own the dimensional core. Pure-Rust mesh engines remain a possible future migration.                                     | Architectural choice, integration pending          |
| K. MVP simplification         | Implemented vanilla JS/HTML/CSS + Rust/wasm-bindgen, rather than the initially suggested Leptos/Trunk framework | A thinner build/UI layer reduces dependencies and enables a no-build demo. The user explicitly permitted mixed-language libraries. Geometry is still WASM, but OpenSCAD itself is C++ compiled to WASM, not Rust.        | Source implemented; compile/integration unverified |
| L. Handoff evidence           | Preserved original CAD release; native regression of changed family and 27 Node tests passed                    | Next agent can verify actual geometry without rewriting it. Browser and Rust/WASM gates remain open due to environment restrictions.                                                                                     | Current handoff                                    |

Stages B–G are conceptual-to-digital decisions, not a record of successive printed prototypes. There has been no user feedback on a printed part, no measured fit correction, and no physical wet-load experiment yet. Do not invent earlier rejected physical designs or test results.

## 3. Current hardware architecture (as-built in CAD)

![CAD component render](../cad/docs/components.png)

![Default CAD assembly](../cad/docs/assembly.png)

The source of truth is `cad/rhizome.scad`. Read `cad/README.md` for the full parameter table and printing notes. The eight selectable individual parts are anchor, base, section, reservoir, lid, rod guide, male coupon, and female coupon. `assembly` is a reference view, not an STL to print. All measurements below are mm unless indicated.

### Anchor and buried base

Default floor diameter = 180, fit gap = 1.5 per side, anchor diameter = 177. Anchor plate is 6 thick; the shoulder is 22 above floor; male engagement extends it to a 40 print height. The common pole is 65 diameter. Pole-axis offset is 52.5 toward +X. The flared boss is clipped within the disc envelope and leaves a hole-free region around the joint. Soil perforations, drainage holes and underside channels prevent an isolated sump; the plate remains mostly flat. For unusual pot necks, `anchor_d_override` can make the plate smaller and `pot_path_min_d` can protect the buried pole path. The user still has to confirm the disc can be inserted through the opening and can seat flat; floor diameter alone cannot establish fit.

The buried base is an enclosed outside tube (no root openings) with a 3.8 wall, reinforced collar and passage for a continuous rod. It seats on the anchor shoulder. At 120 soil height the base contributes 98 installed height and prints 116 tall. A shallow pot that cannot accommodate the female thread and reducer is rejected rather than given a too-short weak base.

### Shared connector family

The nominal connector is a one-start 6 mm pitch / 3 turns / 18 mm engagement trapezoidal thread, 1.8 radial depth, 1.1 crest width, 0.35 radial gap per side and 0.25 axial gap. Printable flank transitions are approximately 45 degrees. Structural walls and broad seating shoulders, not thread flanks alone, are part of the load path. A diameter change changes the entire family. Length and reservoir height changes preserve the connector family. Printer- and material-specific fit should be measured with `test_male` and `test_female`. The initial five nominal screw-path collision checks were digital only. No torque, pull-out strength, tolerance study, or cyclic fatigue result exists.

### Organic root access

The default 65 diameter and 180 installed length use 8 columns x 3 rows (24 openings), with approximate 15–18 maximum opening width and 38–41 height. Leaf-like openings have pointed tops, varied sizes/curves, gentle rib twist and shallow `bark_relief` (default 1.15). `organic_seed` (17) gives reproducible variation. The body is continuous, not loose decorative branches. Solid end collars preserve joint geometry, so the result is not yet the fully irregular natural root sculpture originally envisioned. `closed_back_deg` optionally closes complete cells on the +X side to reduce exposure; actual closure is quantized and its orientation is not guaranteed after tightening. Do not describe it as an exact continuously adjustable solid arc or a guaranteed clocked connection.

### Reinforcement

The default is a 25.4 plain, straight, water-resistant shaft; actual shaft diameter is a parameter. Clearance is 0.6 radial. The shaft seats in the anchor blind socket, is guided by the upper base collar and drop-in spoke guides in the sections. It must stop below the final male neck to let the cap seat. The CAD checks remaining connector wall and guide clearance. 50 mm pole with the default rod is incompatible; the compact preset disables reinforcement. Moisture, rod swelling, corrosion, assembly order and future extensions are real limitations. The intended benefit is stiffness and load transfer, not a certified structural rating.

### Reservoir and watering

The current cap is a subtly waisted cylinder with female thread, conical underside vault, raised internal cone, annular collection trough, and three 2.4 inclined wick passages. The cone avoids a broad flat internal roof and reduces the need for supports. Wicks regulate flow; the holes themselves are not precision calibrated drip emitters. Plug unused outlets. The removable vented lid prints top-face down, then inverts in use; its tab increases the printed envelope to pole diameter + 2.5. Default reservoir height is 105; gross computed chamber volume is about 193 mL, excluding usable headspace, wick and flow losses. Water may drain into potting soil; no separated catchment is implemented. Verify pot drainage, moss saturation and reservoir leakage separately.

## 4. Dimensional contract and examples

For the web MVP, non-exposed CAD constants are fixed to v0.1.0. The SCAD source exposes more controls for advanced desktop users. Do not change constants in the Rust/JS planner without regenerating the stock family and testing parity.

Let `R = pole_d / 2`, `A = anchor_d_override / 2` when override > 0, otherwise `pot_bottom_d / 2 - 1.5`. Let `path_R = min(pot_path_min_d, pot_bottom_d)/2` when specified, otherwise `pot_bottom_d/2`. The pole axis offset is `max(0, min(A-R-2, path_R-R-5))` at the default edge bias of 1. `T = 18` for the fixed connector family.

- Anchor print height = `22 + T = 40`.
- Base installed height = `soil_height - 22`; print height = `soil_height - 22 + T`.
- Section printed height = `section_length + T`; total installed gain = `section_count * section_length` in current web UI.
- Assembled floor-to-lid height = `soil_height + section_count * section_length + reservoir_height + 2.4`.
- The gross chamber estimate uses the inner radius `R-3.5`, floor at 24, vault radius `R-6.4+thread_radial_gap`, vault height `vault_radius/0.92`; subtract the cone volume and divide cubic mm by 1000 for mL. It is an estimate, not a usable-volume or flow guarantee.

| Configuration         | Pot floor | Soil | Pole | Installed section | Reservoir | Rod  | Notes                                                                          |
| --------------------- | --------: | ---: | ---: | ----------------: | --------: | ---- | ------------------------------------------------------------------------------ |
| Standard              |       180 |  120 |   65 |               180 |       105 | 25.4 | Two sections default; 587.4 total height; 177 anchor; 198 section print height |
| Compact               |       140 |   90 |   50 |                85 |        90 | off  | Small-diameter geometry variant; 137 anchor, 103 section print height          |
| Large                 |       220 |  150 |   80 |               100 |       130 | 25.4 | 135-degree requested closed back; 217 anchor, 118 section print height         |
| Native web regression |       164 |  112 |   65 |               126 |        92 | 25.4 | All eight parts digitally checked with 90-degree back and seed 29              |

## 5. Deferred concepts and key tensions

These were discussed or follow from the design, but are **not implemented features**:

- More organic branching/rhizomatic networks and cellular/irregular apertures beyond the current leaf lattice. Prototype alternate generators; compare moss retention, root-entry size, minimum ligaments, printable overhangs and visual naturalness before selecting one. Implicit/SDF engines such as Manifold may help; preserve exact analytic mating collars.
- Organic plant clips that connect to the shell without injuring plant stems; root-preserving split-shell sections that can later be removed around mature aerial roots; cap variants shaped as a seed pod, mushroom or bulb; additional reinforced anchor variants. All need physical validation and must retain the matching connector family or explicitly define a new one.
- User-selected mixed installed section lengths or a target-height optimizer (currently one repeat length plus quantity), optional independent section-only/extension-kit export, more printer-aware anchor assembly and cap options.
- Orientation control for a closed rear surface, e.g. indexed joint or replaceable slip/locking interface. Standard screw threads currently seat at nominal clocking; manufacturing tolerance changes final orientation. Clocking is not a solved feature.
- Pure-Rust geometry engine migration, 3MF, shareable configurations, persistence and better caching. Do not make these release dependencies for the first working MVP.

The central tradeoff is organic appearance versus minimum structural ligament and self-supporting geometry. Another is compactness versus socket wall thickness, usable moss volume and continuous reinforcement. Top reservoir capacity adds leverage and wet mass; reinforcement does not eliminate whole-pot overturning risk. Existing CAD prioritizes reproducible structural transitions over maximum naturalism. Future improvements should be incremental, versioned and tested on the same pot/plant/printer use cases rather than optimized for a render alone.

## 6. Physical validation plan (still required)

1. Print a male/female coupon pair in the intended material and printer orientation; measure fit, engagement, removal, and any elephant-foot interference. Adjust only matched gap parameters and record them. Repeat after wet exposure.
2. Slice the default and extreme geometry without supports. Inspect every layer, roof and aperture for islands, long bridges and unrealistic thin walls; document material, nozzle, layer height, line width and slicer version. Then print anchor, base, one section and cap in final orientation. Do not infer support-free printability from manifold topology.
3. Install in a representative real pot. Measure floor diameter, opening, buried path, soil height, assembled height, lateral fit, ability to repot/extend, root access and moss retention.
4. Test lateral deflection, joint rotation, anchor/base failure modes, wet loading and tipping on a contained bench using progressively increased load and a safety margin; compare rod/no-rod. Establish actual failure modes before defining any safe height or capacity; do not assume an arbitrary proof load from this document.
5. Leak-test a printed reservoir separately over a tray, then measure controlled wick delivery over time, outlet clogging, saturation throughout the moss and water accumulation in the pot. Start with one wick and other outlets plugged. Record water fill, wick material/diameter, temperature and moss packing.
6. Observe the plant over multiple growth and watering cycles. Examine root entry, moisture retention, removal/extension difficulty, degradation and real aesthetics. Feed observations back into the CAD, with a dated decision record.
