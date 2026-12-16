# FarmDESIGN 4.21.7.0: annual organic matter and greenhouse gas objectives

[Environmental objective evaluator](../farmdesign-nutrients/engines/annual-environmental-objectives.js) calculates annual totals and per-hectare values from **the current input project**. It does not read a native report or saved optimizer values. It implements a reviewed subset of the annual calculation, not a search, agronomic recommendation, observed emissions study, or guarantee of desktop parity under arbitrary input changes.

| Original objective pointer | Calculator output | Units |
| --- | --- | --- |
| `OrganicMatter:Organic matter balance:Balance` | `om.perHa.Balance` | kg OM/ha/year |
| `GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa` | `ghg.TotalEmissionCO2eqPerHa` | t CO₂eq/ha/year |

The total counterparts are `om.annual.Balance` in kg OM/year and `ghg.TotalEmissionCO2eq` in t CO₂eq/year. The per-hectare values divide by the full confirmed area of the annual crop ledger, not the area where fertilizer or manure is applied. This can change with a candidate's reviewed input area.

## Organic matter

Farm DESIGN Manual 4.21.7, 25 April 2019, §6.4 (pp. 28–30), §6.5 (pp. 30–37), §6.9 (pp. 43–46) and archived 4.21.7.0 same-input checks:

- With `g = texture factor × moist days/365 × 2^((temperature in °C − 9.5)/10)`, the roots/stubble term is area-weighted effective OM divided by `g`. Direct return is each product's annual DM returned × organic fraction × 0.2, divided by `g`. User inputs must not put the same residues in both places.
- The on-farm manure term is the sum of post-storage own manure OM and the OM of crop digestate. Digestate OM is the sum of substrate crop DM × organic fraction × (1 − digester degradation rate); it is not the substrate DM. Purchased OM is purchase mass × DM fraction × OM fraction.
- The original `ManureBreakdown` adds **twice** each own manure pool's field C loss and the purchased-fertilizer field C loss. For the crop digestate alone it adds the reported **elemental C numeric term directly**, not converted to equivalent OM or multiplied by a soil factor. This is a legacy calculation convention checked against the original report, not a dimensionally general carbon budget. In the supported digestate setting that C term equals 0.45 × digestate OM × (1 − 0.3). Other positive-digestate humification settings have no same-input witness here and the OM balance is withheld.
- Existing soil OM decay is active OM stock × degradation rate × `g`, matching the archive (the manual's plotted reciprocal notation is not used for this term). Erosion is farm area × erosion in mm/year × 13,000 kg soil/ha/mm × eroded material's OM fraction. Signed balance = crop residues + green manure + own manure + added manure − manure breakdown − soil OM breakdown − erosion. A negative result is a modeled deficit, not a negative stock.

## Greenhouse gases

Farm DESIGN Manual 4.21.7, §6.8 (pp. 42–43), applicable inputs in chapter 9, and the archived same-input checks:

- Symbiotic fixation, atmospheric deposition and raw direct crop return N each use their own factor. Do not substitute post-emission crop return N for the residue emission, or use the deposition factor for that emission.
- Animal enteric and manure methane use reviewed herd numbers × respective factors. For an own manure pool, N₂O linked to production starts from applied N plus storage and application N losses, **not** the excretion loss. Application starts from applied N plus application loss. Indirect N₂O uses excretion + storage + application loss. Each term uses its own recorded factor.
- In the supported purchase-only fertilizer branch the original GHG emission factor operates on the numeric basis **purchased fresh quantity × entered N fraction**, distinct from the dry-mass composition basis in the soil ledger. Do not reuse this historical convention as an actual field-N dose. A nonzero purchased fertilizer N₂O factor together with nonzero application loss remains unverified here. Per-crop manure or fertilizer application, and unresolved positive purchase with zero DM, do not qualify for a total.
- Gas components use molecular mass as displayed: kg CH₄/year or kg N₂O/year. For N factors, multiply by 44/28 to turn N₂O-N into N₂O. The original 2019 CO₂-equivalent factors are CH₄×21 and N₂O×310; source CO₂-equivalent terms in kg/year are summed then divided by 1,000 to obtain t/year. Entered active-crop methane factors and field burning must be zero for this subset. A zero input factor is not a zero observed emission. Greenhouse gas totals neither include a new life-cycle inventory nor convert the OM balance into emissions.

## Boundaries and interface

This evaluator depends on the reviewed annual soil N/P/K and post-storage manure calculations. It requires the same 4.21.7.0 mixed-farm, annual/within-farm, complete land and product ledgers, reviewed herd and feed bases, all own manure to soil, no manure application records by crop, no off-farm manure route, and a consistent soil-area and weight declaration. An unknown fertilizer pathway, positive crop methane or absent necessary factor withholds the dependent output. Missing values are not zeros; components independent of a withheld total can remain available.

Pass a valid current input document and a declaration with the exported schema, farm ID, scope, reviewed unit basis, and reviewed `soilProfile` (the existing annual soil ledger declaration). The return includes values keyed by the exact objective pointer, signed annual totals, traces for comparison, and matching saved objective/limit rows. No field accepts native-output overrides. Optimization reports must re-evaluate the edited document; do not reuse a baseline value, set a missing term to zero, presume candidate-dependent herd redeclaration, or merge an isolated objective check into whole-farm feasibility.

## Scope checked against the archive

The input files for six 4.21.7.0 course cases were separated from their result files. Five had totals inside the supported boundary. Those five matched the original in both annual and per-hectare units, including one negative organic matter balance. Of the eight enabled environmental objective records, seven matched (five OM and two greenhouse gas). The remaining OM objective was deliberately not reported because the archived project specified a positive purchase with zero dry matter and per-crop fertilizer entries. Relabeled course examples are comparisons, not six independent field measurements.

Synthetic tests run with `node --test tests/farmdesign-environmental-objectives.test.mjs`. Original case inputs, outputs and the course archive are not distributed with this module.
