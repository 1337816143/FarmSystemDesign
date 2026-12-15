# 年度常规用工约束 / Annual regular labour limit

Read-only. This component checks a single declared constraint after an explicitly confirmed [annual herd and labour run](FARMDESIGN_ANNUAL_HERD_LABOUR.md). It does not send inputs, declarations or results to any optimizer.

- 原版指针 sLabour:LabourBalance.Balance:Regular 对应年度试算 Labour.Balance.Regular，单位 h/year。只读取同一案例已启用的常规用工约束，保留其目标角色及方向，不排名。
- 常规工时余缺 = 家庭可用常规工时 −（农场固定工时 + 种植常规工时 + 畜群常规工时（含畜群固定）− 常规雇工工时）。保留正负值。按原案例约束闭区间判断，分别标记低于下限、区间内或高于上限。
- 要求使用当前项目已确认的年度记录、表行数、单位、空值声明和年度核算结果。核对项目摘要后从头重算，全部指标和声明一致方可显示。输入变更须重新确认。原文件的 Original 栏不作为计算值；此项不是全农场可行性。
- Case evidence: in the six saved original runs under 4.21.7.0, the active regular labour balance was both a constrained output and a maximization objective. Six of six same-input checks matched the original h/year values bit-for-bit and had identical bound status. These observations overlap earlier annual labour checks. They are not six additional independent model outputs and do not establish optimized or edited-run parity. The original archive and private inputs are not included.
- An optional offline comparison checks the exact bytes of the recorded pair separately from the annual model's canonical input digest. Matching hashes and units establish file pairing, not cryptographic certification of the software that created a file.
- Regression: node --test tests/farmdesign-annual-regular-constraint.test.mjs
- Browser regression: python tests/farmdesign_annual_regular_limit_browser.py (add --built for the built site).
