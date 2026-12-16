// Positive witnesses cover these four nutrients only. Amounts are annual, not per day.
export const FOOD_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/annual-household-food-v1';
export const FOOD_DECLARATION='FarmSystemDesign.AnnualHouseholdFoodDeclaration.v1';
export const FOOD_SCOPE='one-farm-one-model-year-household-allocation-and-classified-output';
export const FOOD_UNITS=Object.freeze({
 cropYield:'kg fresh/ha/year',cropUses:'kg DM/year or full-self-supply weights',
 animalYield:'kg fresh/head/day',animalUses:'kg fresh/year',marketable:'fraction-0-to-1',
 dryMatter:'percent fresh mass',proteinFat:'percent fresh mass',phosphorusPotassium:'percent dry mass',
 area:'ha',yearDays:365,retentionFactor:1
});
export const FOOD_NUTRIENTS=Object.freeze([
 ['Protein','蛋白质','g'],['Fat','脂肪','g'],['Phosphorus','磷','mg'],['Potassium','钾','g']
].map(Object.freeze));
// The 19 native retention rows include the unclassified ledger bucket "None".
export const FOOD_GROUPS=Object.freeze([
 ['Beans and peas','豆类'],['Cereals','谷物'],['Dark green leafy vegetables','深色绿叶菜'],
 ['Eggs','蛋类'],['Fish and other seafood','鱼类及其他水产'],['Flesh meats','肉类'],
 ['Milk and milk products','奶及奶制品'],['None','未分类'],['Nuts and seeds','坚果及种子'],
 ['Oils and fats','油脂'],['Organ meat','动物内脏'],['Other fruits','其他水果'],
 ['Other vegetables','其他蔬菜'],['Red palm oil','红棕榈油'],
 ['Spices, condiments, beverages','香辛料、调味品及饮料'],['Sweets','甜食'],
 ['Vit. A rich vegetables and tubers','富含维生素 A 的蔬菜及块茎'],
 ['Vitamin A rich fruits','富含维生素 A 的水果'],['White roots and tubers','白色块根及块茎']
].map(Object.freeze));
