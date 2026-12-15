# FarmDESIGN 同输入基础核算复核 / Same-input accounting replay

本地工具读取已有的输入或运行记录，用当前网页的 `evaluateAccounting` 重新核算。它不联网、不调用原版、不上传文件、不把课程数据放进仓库。需要 Node.js 20 或更新版本，在仓库根目录执行：

```sh
node tools/farmdesign/accounting-acceptance.mjs
node tools/farmdesign/accounting-acceptance.mjs /outside-repo/case.json /outside-repo/run.json
node tools/farmdesign/accounting-acceptance.mjs --require-all /outside-repo/*.json
node --test tests/farmdesign-accounting-acceptance.test.mjs
```

| 样本 | 对应原版 | 编号 | 检查范围 |
|---|---|---|---|
| 2019 年越南公开作者案例 | 4.21.5.0 | 79、80 | 2 × 34 |
| 课程案例目录 | 4.21.7.0 | 6、17、32、33、34、35 | 6 × 34 |

不加参数时，只重算两个[公开案例](https://doi.org/10.17632/n3sk27ggwf.1)；其余六个标记为缺输入。这里**没有原版输出**，不能据此推断通过率。两个版本分别统计，不能相互替代。每例最多提交一个 JSON（16 MiB 以内），课程输入和原版结果只放在获准使用的本地位置，报告也不要直接提交。

- `FarmSystemDesign.FarmDESIGN.NativeTables` v1：提供 24 张输入表。公开案例的核算输入须与归档一致；课程案例核对编号、名称和 `provenance.version` 声明。单独的输入没有原版对照值。
- `FarmSystemDesign.FarmDESIGN.Run` v1：提供原版工作台记录中的 `document`、`result` 及两项内容摘要。工具核对版本、编号、摘要以及结果中指标与模块值的一致性。**摘要不是签名**，不能证明文件确由原版生成，也不能证明课程输入与课程原包完全相同。
- 仅按 `BASE_KEYS` 所列的 34 个完整键名比较，不猜测字段别名，不将不同指标换算为同一指标。原版若未给单位，或单位不一致，列为 `unitConflict`。仅允许水量单位的 m3 与 m³、年度二氧化碳当量的 t CO2eq 与 Mg CO₂eq 等价写法。误差容差为 `1e-8 + 1e-12 × |原版值|`。
- 对每个有输入的项目依次判定：网页缺值、原版缺值、单位冲突、完全一致、容差内、超差。缺值不赋零。输出只含预定编号、版本、指标键和检查状态，不输出输入行、原版值、差额、路径或摘要。缺输入的案例不进入已检查项次。
- 退出码：0 为未发现已比较项目超差或单位冲突（默认容许缺项）；1 为超差或单位冲突；2 为启用 `--require-all` 后仍有缺项；3 为记录被拒绝。没有“全模型通过”的退出码。

这是可重复运行的直接键名复核工具，不是[历史六例核验表](FARMDESIGN_BROWSER_RELEASE.md)的再次实测。合成数据只验证检查器。面积搜索、优化器、其他专项核算和模型整体等价性均不在本工具判定范围内。

## Reading the report

The two bundled cases and six course slots are tracked separately by version. An input file alone supplies no native baseline. A saved Run is replayed from its own document, never against another farm. Digests check consistency, not provenance. Only exact metric paths with compatible units can count as matches. Missing inputs and missing results never count as matches. Use `--require-all` to fail on gaps. Even a complete set of direct-key matches does not certify native authenticity, optimization or whole-model parity.
