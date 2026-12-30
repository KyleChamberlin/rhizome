//! SPDX-License-Identifier: MIT
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;
use wasm_bindgen::prelude::*;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Config {
    pub pot_bottom_d: f64,
    pub pot_path_min_d: f64,
    pub anchor_d_override: f64,
    pub anchor_bias: f64,
    pub soil_height: f64,
    pub pole_d: f64,
    pub section_length: f64,
    pub section_count: f64,
    pub reservoir_height: f64,
    pub reinforcement: bool,
    pub rod_d: f64,
    pub closed_back_deg: f64,
    pub wall_pattern: f64,
    pub gap_width: f64,
    pub branch_width: f64,
    pub organic_seed: f64,
    pub leaf_shape: f64,
    pub lock_radial_gap: f64,
    pub lock_squeeze: f64,
    pub bark_relief: f64,
    pub bed_x: f64,
    pub bed_y: f64,
    pub bed_z: f64,
}
impl Default for Config {
    fn default() -> Self {
        Self {
            pot_bottom_d: 180.,
            pot_path_min_d: 0.,
            anchor_d_override: 0.,
            anchor_bias: 1.,
            soil_height: 120.,
            pole_d: 65.,
            section_length: 180.,
            section_count: 2.,
            reservoir_height: 105.,
            reinforcement: true,
            rod_d: 25.4,
            closed_back_deg: 0.,
            wall_pattern: 0.,
            gap_width: 22.,
            branch_width: 5.,
            organic_seed: 17.,
            leaf_shape: 0.,
            lock_radial_gap: 0.35,
            lock_squeeze: 0.1,
            bark_relief: 1.15,
            bed_x: 220.,
            bed_y: 220.,
            bed_z: 250.,
        }
    }
}
#[derive(Debug, Serialize)]
pub struct Dimensions {
    pub anchor_d: f64,
    pub anchor_x: f64,
    pub base_h: f64,
    pub connector_engagement: f64,
    pub guide_rest: f64,
    pub total_h: f64,
    pub capacity_ml: f64,
    pub usable_ml: f64,
    pub min_soil_h: f64,
    pub min_section_h: f64,
    pub min_reservoir_h: f64,
}
#[derive(Debug, Serialize)]
pub struct Part {
    pub id: &'static str,
    pub qty: u32,
    pub size: [f64; 3],
    pub fits: bool,
}
#[derive(Debug, Serialize)]
pub struct Plan {
    pub config: Config,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub dimensions: Dimensions,
    pub parts: Vec<Part>,
}
fn label(id: &str) -> &str {
    match id {
        "anchor" => "Foundation anchor",
        "base" => "Buried base",
        "section" => "Rooting section",
        "reservoir" => "Water reservoir",
        "lid" => "Vented lid",
        "rod_guide" => "Rod guide",
        "test_male" => "Male fit coupon",
        "test_female" => "Female fit coupon",
        _ => id,
    }
}

const MOSTLY_CLOSED_DEG: f64 = 324.;
const ROUNDING_MM: f64 = 1e-6;
fn reachable(limit: f64) -> f64 {
    ((limit + ROUNDING_MM) * 10.).ceil() / 10.
}

pub fn plan(c: Config) -> Plan {
    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let bounds = [
        ("pot_bottom_d", c.pot_bottom_d, 40., 400.),
        ("pot_path_min_d", c.pot_path_min_d, 0., 400.),
        ("anchor_d_override", c.anchor_d_override, 0., 400.),
        ("anchor_bias", c.anchor_bias, 0., 1.),
        ("soil_height", c.soil_height, 40., 400.),
        ("pole_d", c.pole_d, 30., 120.),
        ("section_length", c.section_length, 30., 400.),
        ("section_count", c.section_count, 1., 12.),
        ("reservoir_height", c.reservoir_height, 40., 250.),
        ("rod_d", c.rod_d, 5., 50.),
        ("closed_back_deg", c.closed_back_deg, 0., 360.),
        ("wall_pattern", c.wall_pattern, 0., 1.),
        ("gap_width", c.gap_width, 10., 35.),
        ("branch_width", c.branch_width, 3., 8.),
        ("organic_seed", c.organic_seed, 0., 999999.),
        ("leaf_shape", c.leaf_shape, 0., 8.),
        ("lock_radial_gap", c.lock_radial_gap, 0.15, 0.8),
        ("lock_squeeze", c.lock_squeeze, -0.2, 0.3),
        ("bark_relief", c.bark_relief, 0., 2.),
        ("bed_x", c.bed_x, 60., 500.),
        ("bed_y", c.bed_y, 60., 500.),
        ("bed_z", c.bed_z, 60., 500.),
    ];
    for (key, val, min, max) in bounds {
        if !val.is_finite() || val < min || val > max {
            errors.push(format!("{key}: enter {min}–{max}."));
        }
    }
    if [
        c.section_count,
        c.organic_seed,
        c.leaf_shape,
        c.wall_pattern,
        c.anchor_bias,
    ]
    .iter()
    .any(|x| x.fract() != 0.)
    {
        errors.push("Section count, organic seed, leaf shape, wall pattern and pole position must be integers.".into());
    }
    let r = c.pole_d / 2.;
    let a = if c.anchor_d_override > 0. {
        c.anchor_d_override / 2.
    } else {
        c.pot_bottom_d / 2. - 1.5
    };
    let path_r = (if c.pot_path_min_d > 0. {
        c.pot_path_min_d.min(c.pot_bottom_d)
    } else {
        c.pot_bottom_d
    }) / 2.;
    let offset = c.anchor_bias * (a - r - 2.).min(path_r - r - 5.).max(0.);
    let pilot = r - 5.2;
    let bore = pilot - 3.;
    let rod = c.rod_d / 2. + 0.6;
    let section_inner = r - 2.8;
    let res_inner = r - 3.5;
    let slope = 0.92_f64;
    let floor_rise = 3. * (1. + 1. / slope.powi(2)).sqrt();
    let cone = res_inner - 5.;
    let trough = 0.25 + floor_rise + (bore - cone) / slope;
    let chimney = 5.0_f64;
    let chimney_foot = trough + (cone - chimney) / slope;
    let chimney_top = c.reservoir_height - 10.;
    let ledge = if c.reinforcement { bore - 1.2 } else { bore };
    let soil_min = reachable(24. + 18.65 + 13.3);
    let top_collar = 9.0_f64.max(section_inner - ledge + 2.4);
    let collars = 20.65 + top_collar - 0.35;
    let section_min = reachable(10. + collars);
    let rooting_min = reachable(22. + collars);
    let res_min = reachable(0.25 + bore / slope + floor_rise + 8.).max(40.);
    let chamber_area = PI * res_inner.powi(2);
    let below_water =
        PI * (cone.powi(3) - chimney.powi(3)) / slope / 3. + PI * chimney.powi(2) * (chimney_top - chimney_foot);
    let usable = ((chamber_area * (chimney_top - trough) - below_water) / 1000.).max(0.);
    let capacity = usable + chamber_area * 10. / 1000.;
    if a < r + 2. || a > c.pot_bottom_d / 2. - 1.5 || path_r < r + 5. {
        errors.push("Anchor/pole does not fit the measured pot and buried path.".into());
    }
    if c.reinforcement && rod + 5.75 > bore - ROUNDING_MM {
        errors.push("Rod is too large for this connector; reduce shaft diameter or disable reinforcement.".into());
    }
    if c.soil_height < soil_min {
        errors.push(format!("Soil depth must be at least {soil_min:.1} mm."));
    }
    if c.section_length < section_min {
        errors.push(format!("Section length must be at least {section_min:.1} mm."));
    }
    if c.reservoir_height < res_min {
        errors.push(format!("Reservoir height must be at least {res_min:.1} mm."));
    }
    let part = |id: &'static str, qty: u32, x: f64, y: f64, z: f64| Part {
        id,
        qty,
        size: [x, y, z],
        fits: x <= c.bed_x && y <= c.bed_y && z <= c.bed_z,
    };
    let d = c.pole_d;
    let n = c.section_count.round().clamp(1., 12.) as u32;
    let mut parts = vec![
        part("anchor", 1, 2. * a, 2. * a, 24.),
        part("base", 1, d, d, c.soil_height - 6.),
        part("section", n, d, d, c.section_length + 18.),
        part("reservoir", 1, d, d, c.reservoir_height + 18.),
        part("lid", 1, d + 2.5, d, 6.8),
    ];
    if c.reinforcement {
        parts.push(part("rod_guide", n, 2. * (bore - 0.25), 2. * (bore - 0.25), 6.));
    }
    parts.push(part("test_male", 1, d, d, 21.));
    parts.push(part("test_female", 1, d, d, 21.));
    for p in &parts {
        if !p.fits {
            errors.push(format!("{} exceeds the printer envelope.", label(p.id)));
        }
    }
    if parts
        .iter()
        .any(|p| p.fits && (c.bed_x - p.size[0] < 5. || c.bed_y - p.size[1] < 5.))
    {
        warnings.push("Little XY margin for brim or skirt on at least one part.".into());
    }
    if c.pot_path_min_d == 0. {
        warnings
            .push("Verify the pot opening and buried path: bottom diameter alone does not guarantee insertion.".into());
    }
    if c.section_count * c.section_length > 600. {
        warnings
            .push("Tall wet assemblies need a physical stability/load test; no safe maximum is established.".into());
    }
    if c.pole_d < 40. {
        warnings.push("Poles under 40 mm are for test prints, not for holding a plant. Print the fit coupons again at the real diameter.".into());
    }
    if c.section_length < rooting_min {
        warnings.push("The openings in a section this short are too small for roots. Use it for test prints.".into());
    }
    if c.closed_back_deg > MOSTLY_CLOSED_DEG {
        warnings.push("Less than 10% of the circumference is open, so a plant can hardly root into this pole.".into());
    }
    let dimensions = Dimensions {
        anchor_d: 2. * a,
        anchor_x: offset,
        base_h: c.soil_height - 24.,
        connector_engagement: 18.,
        guide_rest: 4.85,
        total_h: c.soil_height + c.section_count * c.section_length + c.reservoir_height + 2.4,
        capacity_ml: capacity,
        usable_ml: usable,
        min_soil_h: soil_min,
        min_section_h: section_min,
        min_reservoir_h: res_min,
    };
    Plan {
        config: c,
        errors,
        warnings,
        dimensions,
        parts,
    }
}
#[wasm_bindgen]
pub fn plan_json(input: &str) -> Result<String, JsValue> {
    let c: Config = serde_json::from_str(input).map_err(|e| JsValue::from_str(&e.to_string()))?;
    serde_json::to_string(&plan(c)).map_err(|e| JsValue::from_str(&e.to_string()))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn default_dimensions() {
        let p = plan(Config::default());
        assert!(p.errors.is_empty(), "{:?}", p.errors);
        assert!((p.dimensions.anchor_d - 177.).abs() < 1e-8);
        assert!((p.dimensions.anchor_x - 52.5).abs() < 1e-8);
        assert_eq!(p.dimensions.base_h, 96.);
        assert!((p.dimensions.total_h - 587.4).abs() < 1e-8);
        assert_eq!(
            p.parts.iter().find(|p| p.id == "section").unwrap().size,
            [65., 65., 198.]
        );
    }
    #[test]
    fn narrow_reinforced_rejected() {
        let c = Config {
            pole_d: 50.,
            ..Config::default()
        };
        assert!(plan(c).errors.iter().any(|s| s.contains("Rod is too large")));
    }
    #[test]
    fn compact_valid() {
        let c = Config {
            pot_bottom_d: 140.,
            soil_height: 90.,
            pole_d: 50.,
            section_length: 85.,
            reservoir_height: 90.,
            reinforcement: false,
            ..Config::default()
        };
        let p = plan(c);
        assert!(p.errors.is_empty(), "{:?}", p.errors);
        assert!(!p.parts.iter().any(|p| p.id == "rod_guide"));
    }
    #[test]
    fn bed_failure() {
        let c = Config {
            bed_z: 180.,
            ..Config::default()
        };
        assert!(plan(c).errors.iter().any(|s| s.contains("Rooting section")));
    }
    #[test]
    fn shared_limits() {
        let limits: serde_json::Value =
            serde_json::from_str(include_str!("../../tests/dimension-limits.json")).unwrap();
        for limit in limits.as_array().unwrap() {
            let errors = |size: &str| {
                let mut design = limit["design"].clone();
                design[limit["vary"].as_str().unwrap()] = limit[size].clone();
                plan(serde_json::from_value(design).unwrap()).errors
            };
            assert!(
                errors("accepted").is_empty(),
                "{}: {:?}",
                limit["limit"],
                errors("accepted")
            );
            assert!(!errors("refused").is_empty(), "{}", limit["limit"]);
        }
    }
    #[test]
    fn shared_fixtures() {
        let fixtures: serde_json::Value =
            serde_json::from_str(include_str!("../../tests/planner-fixtures.json")).unwrap();
        for fixture in fixtures.as_array().unwrap() {
            let c: Config = serde_json::from_value(fixture["input"].clone()).unwrap();
            let actual = serde_json::to_value(plan(c)).unwrap();
            let expected = &fixture["expected"];
            fn compare(a: &serde_json::Value, b: &serde_json::Value) {
                match (a, b) {
                    (serde_json::Value::Number(x), serde_json::Value::Number(y)) => {
                        assert!((x.as_f64().unwrap() - y.as_f64().unwrap()).abs() < 1e-7, "{x} != {y}")
                    }
                    (serde_json::Value::Array(x), serde_json::Value::Array(y)) => {
                        assert_eq!(x.len(), y.len());
                        for (v, w) in x.iter().zip(y) {
                            compare(v, w);
                        }
                    }
                    (serde_json::Value::Object(x), serde_json::Value::Object(y)) => {
                        assert_eq!(x.len(), y.len());
                        for (k, v) in x {
                            compare(v, &y[k]);
                        }
                    }
                    _ => assert_eq!(a, b),
                }
            }
            compare(&actual, expected);
        }
    }
}
