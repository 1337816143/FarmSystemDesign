# 年度劳动与收支试验 / Annual labour and financial accounting pilot

**本站页面 v0.4.5，年度专项引擎 v0.2.0，输入结构参考 FarmDESIGN 4.21.7.0。** 网页独立实现部分年尺度计算，不运行原版，也不声称原版计算、可行性约束或优化器等价。现有专项核算和面积搜索保持独立，不能将本页指标用作优化目标或约束。

**Website v0.4.5, annual pilot engine v0.2.0, input structure reference FarmDESIGN 4.21.7.0.** This independent browser pilot does not run the original program or establish equivalent native calculation, feasibility or optimization. Its results are not search objectives or constraints.

## 输入 / Inputs

- 单农场、单户、单成员和一个模拟年；不能使用农外工时、分时段工时等未支持的输入。使用 NativeTables v1 的完整 24 张表及明确空表，关闭网络指标。
- One farm, one member in one household, one model year, with all 24 recognized NativeTables v1 tables (including empty tables) and network metrics set to None. Off-farm and period-coded labour are outside the envelope.
- 按本次导入的数据核对范围、币种、台账及购入物数量和单价单位；不会读取原文件中自带的声明。只有本次明确核对的家庭临时工时空值才按零小时处理。换案例、重新导入或编辑输入后，之前的声明及结果失效。
- Verify coverage, source currency, ledgers and unit pairs for each import. Claims inside the imported data do not enable the finance calculation. Only an expressly confirmed blank household casual labour value is treated as zero. Switching projects, reimporting, and editing clears annual results and declarations.

内置 2019 年公开案例没有本试算要求的 4.21.7.0 年度输入声明，仍应使用原有基础或专项核算。

The existing 2019 bundled cases lack the required 4.21.7.0 annual input declaration. Use the earlier basic or study sections for those cases.

## 指标及单位 / Measures and units

1. **用工 / Labour:** 按年度以小时计。分常规和临时，结合作物面积、受支持的畜群数量、固定用工及雇工求所需家庭用工和余缺，负数是工时缺口。 Hours per model year, combining area-weighted crop labour, supported herd allocations, fixed hours and hiring. Negative balances indicate deficits.
2. **经营利润与家庭自由预算 / Operating profit and household free budget:** 计入家庭劳动回报；自由预算扣除家庭食物自用估值。农外收入、养老金、汇款、其他家庭支出及逐作物物料分配等超出此试验范围，涉及则不报金额。 Profit includes the return to family labour; budget deducts valued household food use. Unsupported off-farm income, pension, remittances, spending and crop-level application records withhold the monetary calculation.
3. **币种 / Currency:** 同一输入中使用原币、每年。可确认三位币种代码，或仅保留不明原币标签；后者不可折汇、不可跨项目比较。 Use confirmed source currency per year. A literal unidentified source label is not transferable or convertible.
4. **量价 / Purchased inputs:** 肥料和农药均逐条确认。千克 × 每千克价格；价格按公吨时先除以 1,000。农药还支持升 × 每升价格。未声明任一条则不报金额，此试验表单支持最多 250 条。 Declare each row: kg × same-currency price per kg, kg × metric-tonne price ÷ 1,000, or litre × price per litre for pesticide. Unconfirmed units withhold both amounts. The draft form supports up to 250 declarations.

本页不向外发送项目输入或结果，不自动保存试验声明和结果。可手动导出结果、声明及输入内容摘要，导出不包含原始输入表。

This pilot does not upload inputs or results or automatically persist its declarations and results. An explicit JSON export includes declarations, results and the input digest, not the underlying tables.

## 合成回归 / Synthetic checks

完全虚构的对照示例使用 25 kg 肥料 × 2,000 USD/公吨 = 50 USD、2 L 农药 × 4 USD/L = 8 USD，经营利润 470 USD/年，自由预算 446 USD/年。该检查针对本页既定方法，不验证原版优化器或完整模型。

The fabricated regression example has fertilizer costs of 50 USD at 25 kg × 2,000 USD/tonne, and pesticides of 8 USD at 2 litres × 4 USD/litre. Hand calculations give 470 USD/year operating profit and 446 USD/year free budget. These are pilot method checks, not validation of native optimization or full-model parity.
