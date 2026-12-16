# 年度畜产品鲜量 / Annual animal product ledger

在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/#farmdesign) 的「年度核算」打开「年度畜产品鲜量」。导入有权使用的 FarmDESIGN 4.21.7.0 结构项目，保留全部 24 张表及空表、关闭网络指标。核对 ANM、ARR 与 APR 的记录和单位。不要求有家庭收支或币种数据。本页不上传输入或结果，也不调用原程序。

1. **可用鲜量（kg/年）**：每头鲜产量（kg/日）×可用比例×模型头数×365。后备畜群沿用「年度畜群与用工」的单层、非半头取整方法。只核验了正产量的肉和奶；肉产品的可用比例必须等于所属畜群屠宰率除以 100。
2. **饲喂与自用（kg 鲜重/年）**：把固定饲喂量按填报比例分成放牧期、非放牧期，家庭自用按输入记录。完全自给只处理明确为零产量和零用途的行，不推算正产量的自给分配。
3. **需补入量和可外供余量（kg 鲜重/年）**：用饲喂与自用总量减去可用鲜量；正数表示需补入，负数表示有余量。全场分别按产品加总，两者不抵消。结果是模型物量，不是实际交易或营养摄入。空表不报全场总量。

每次核算都须确认当前输入，不采用文件内已有的声明。切换农场、编辑输入或改变声明立即清除旧结果；可导出当次声明、结果和输入摘要，不包含源表。本页不计算利润、饲料供需、养分或优化约束。[畜产品与饲料流向](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md)另行核对成分和用途，从同一份原始台账重算。

**对照**：依照 4.21.7 手册第 60–61、72–73 页及六份已留存的 4.21.7.0 原程序同输入记录，比较 26 条 APR 各五个字段（可用鲜量、两期饲喂、家庭自用、净缺口），130 项逐位一致。没有再次运行原程序，不公开案例原表及逐行原版结果。不把这 130 项加进其他模块验收分母。

Use complete 4.21.7.0 NativeTables v1 inputs with network indicators off. Confirm a 365-day model year, fresh mass per head/day, fixed fresh uses per year, the 0–1 fractions and carcass percentage. Linked cohorts share the checked resolver used for annual herd and labour. Import requirements and exportable surpluses remain separate by product. Only positive meat and milk and zero-valued full self-supply records are supported; no nutrition, financial, feed adequacy or native optimizer claim. The 26 APR rows in six archived same-input native runs had 130 bit-identical checks for the five stated fields, not full-model certification.
