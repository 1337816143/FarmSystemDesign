# FarmDESIGN 4.21.7.0: annual organic matter and greenhouse gas objectives

[Environmental objective evaluator](../farmdesign-nutrients/engines/annual-environmental-objectives.js) calculates annual totals and per-hectare values from **the current input project**. It does not read a native report or saved optimizer values. It implements a reviewed subset of the annual calculation, not a search, agronomic recommendation, observed emissions study, or guarantee of desktop parity under arbitrary input changes.

| Original objective pointer | Calculator output | Units |
| --- | --- | --- |
| `OrganicMatter:Organic matter balance:Balance` | `om.perHa.Balance` | kg OM/ha/year |
| `GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa` | `ghg.TotalEmissionCO2eqPerHa` | t CO₂eq/ha/year |

The total counterparts are `om.annual.Balance` in kg OM/year and `ghg.TotalEmissionCO2eq` in t CO₂eq/year. The per-hectare values divide by the full confirmed area of the annual crop ledger, not the area where fertilizer or manure is applied. This can change with a candidate's reviewed input area.

## Organic matter

Farm DESIGN Manual 4.21.7, 25 April 2019, §6.4 (pp. 28–30), §6.5 (pp. 30–37), §6.9 (pp. 43–46) and archived 4.21.7.0 same-input checks:

- With `g = texture factor × moist days/365 × 2^((temperature in °C − 9.5)/10)`, the roots/stubble term is area-weighted effective OM divided by `g`. Direct return is each product's annual DM returned × organic fraction × its recorded `PRD.HumificationCoeff`, divided by `g`. The coefficient is a fraction from 0 to 1, not a percentage. Missing or invalid coefficients are not silently replaced by 0.2. Do not enter the same residues in both places. Crop and product rows show the two distinct contributions without attributing soil or manure losses to individual activities.
- The on-farm manure term is the sum of post-storage own manure OM and the OM of crop digestate. Digestate OM is the sum of substrate crop DM × organic fraction × (1 − digester degradation rate); it is not the substrate DM. Purchased OM is purchase mass × DM fraction × OM fraction.
- The original `ManureBreakdown` adds **twice** each own manure pool's field C loss and the purchased-fertilizer field C loss. For the crop digestate alone it adds the reported **elemental C numeric term directly**, not converted to equivalent OM or multiplied by a soil factor. This is a legacy calculation convention checked against the original report, not a dimensionally general carbon budget. The C term is 0.45 × digestate OM × (1 − the recorded `FRM.DigestateHumifCoeff`). Enter a fraction from 0 to 1; a missing or invalid value with actual digestate input withholds the OM balance. No soil factor is applied to this term.
- Existing soil OM decay is active OM stock × degradation rate × `g`, matching the archive (the manual's plotted reciprocal notation is not used for this term). Erosion is farm area × erosion in mm/year × 13,000 kg soil/ha/mm × eroded material's OM fraction. Signed balance = crop residues + green manure + own manure + added manure − manure breakdown − soil OM breakdown − erosion. A negative result is a modeled deficit, not a negative stock.

## Greenhouse gases

Farm DESIGN Manual 4.21.7, §6.8 (pp. 42–43), applicable inputs in chapter 9, and the archived same-input checks:

- Symbiotic fixation, atmospheric deposition and raw direct crop return N each use their own factor. Do not substitute post-emission crop return N for the residue emission, or use the deposition factor for that emission.
- Crop CH₄ is the area of each crop activity × its recorded factor in kg CH₄/ha for the annual ledger. Area is pooled across rotation rows for the same crop activity. An explicit zero factor can produce zero; an absent or invalid factor for a positive-area activity withholds the total. Animal enteric and manure methane remain separate and use reviewed herd numbers × factors in kg CH₄/head/year. For an own manure pool, N₂O linked to production starts from applied N plus storage and application N losses, **not** the excretion loss. Application starts from applied N plus application loss. Indirect N₂O uses excretion + storage + application loss. Each term uses its own recorded factor.
- In the supported purchase-only fertilizer branch the original GHG emission factor operates on the numeric basis **purchased fresh quantity × entered N fraction**, distinct from the dry-mass composition basis in the soil ledger. Do not reuse this historical convention as an actual field-N dose. The fertilizer's recorded application loss is checked but is not subtracted from the base for direct fertilizer N₂O. Per-crop manure or fertilizer application, and unresolved positive purchase with zero DM remain outside their existing scope gates; direct fertilizer N₂O is not a replacement for ammonia accounting.
- Gas components use molecular mass as displayed: kg CH₄/year or kg N₂O/year. For N factors, multiply by 44/28 to turn N₂O-N into N₂O. The original 2019 CO₂-equivalent factors are CH₄×21 and N₂O×310; source CO₂-equivalent terms in kg/year are summed then divided by 1,000 to obtain t/year. Positive field burning remains outside the whole-farm objective because the shared annual nutrient boundary does not support it. The separate emissions components calculator reports the five combustion gases based on the already allocated DM, without calling its subtotal a FarmDESIGN whole-farm objective. A zero input factor is not a zero observed emission. Greenhouse gas totals neither include a new life-cycle inventory nor convert the OM balance into emissions.

## Boundaries and interface

This evaluator depends on the reviewed annual soil N/P/K and post-storage manure calculations. It requires the same 4.21.7.0 mixed-farm, annual/within-farm, complete land and product ledgers, reviewed herd and feed bases, all own manure to soil, no manure application records by crop, no off-farm manure route, and a consistent soil-area and weight declaration. An unknown fertilizer pathway, active field burning, or an absent or invalid necessary factor withholds the dependent output. Missing values are not zeros; components independent of a withheld total can remain available.

Pass a valid current input document and a declaration with the exported schema, farm ID, scope, reviewed unit basis, and reviewed `soilProfile` (the existing annual soil ledger declaration). The return includes values keyed by the exact objective pointer, signed annual totals, traces for comparison, and matching saved objective/limit rows. No field accepts native-output overrides. Optimization reports must re-evaluate the edited document; do not reuse a baseline value, set a missing term to zero, presume candidate-dependent herd redeclaration, or merge an isolated objective check into whole-farm feasibility.

## Scope checked against the archive

The input files for six 4.21.7.0 course cases were separated from their result files. Five had totals inside the supported boundary. Those five matched the original in both annual and per-hectare units, including one negative organic matter balance. Of the eight enabled environmental objective records, seven matched (five OM and two greenhouse gas). The remaining OM objective was deliberately not reported because the archived project specified a positive purchase with zero dry matter and per-crop fertilizer entries. Relabeled course examples are comparisons, not six independent field measurements.

### Additional verification of input-dependent pathways

1. **Archived original whole-farm runs**: the six saved outputs were compared on identical input bytes against both the prior and revised website implementation. The previously withheld objective remains withheld. The archived cases did not include positive crop methane or varying return humification coefficients.
2. **Original function behavior**: the verified 4.21.7.0 executable's straight-line numeric methods were independently interpreted with synthetic component inputs. This confirmed nonzero crop methane by area and fertilizer N₂O with nonzero application loss, source-specific returned-OM coefficients, the digestate field C assignment, and the field-burning component. This was not a new full desktop run.
3. **Website calculation**: edited synthetic inputs were tested through the existing project declaration and objective review. Old declarations were rejected after the input change; a new declaration recomputed current signed values and preserved the original objective units. Full searches remain disabled.

Synthetic tests run with `node --test tests/farmdesign-environmental-objectives.test.mjs`. Original case inputs, outputs and the course archive are not distributed with this module.
