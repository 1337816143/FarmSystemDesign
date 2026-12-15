export const APR_REFERENCE='4.21.7.0';
export const APR_ENGINE_VERSION='0.1.0';
export const APR_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/annual-animal-products-v1';
export const APR_DECLARATION='FarmSystemDesign.AnnualAnimalProductsDeclaration.v1';
export const APR_SCOPE='one-farm-one-model-year-animal-product-ledger';
export const APR_UNITS=Object.freeze({dailyProduction:'kg fresh/head/day',fixedUses:'kg fresh/year',
  usableFraction:'ratio-0-to-1',nonGrazingFraction:'ratio-0-to-1',carcass:'percentage-0-to-100',yearDays:365});
export const APR_MASS_UNIT='kg fresh/year';
export const APR_FIELDS=Object.freeze([
  ['marketableFresh','可用鲜产品量','Marketable fresh production'],
  ['feedGrazingFresh','放牧期饲喂鲜量','Grazing-period fresh feed'],
  ['feedNonGrazingFresh','非放牧期饲喂鲜量','Non-grazing-period fresh feed'],
  ['householdFresh','家庭自用鲜量','Household fresh use'],
  ['netImportFresh','净购入需求（负值为剩余）','Net import requirement (negative is surplus)'],
  ['importFresh','需补入量','Import requirement'],
  ['exportFresh','可外供余量','Exportable surplus']
].map(Object.freeze));
export const APR_TOTAL_FIELDS=Object.freeze(APR_FIELDS.filter(([key])=>key!=='netImportFresh'));
