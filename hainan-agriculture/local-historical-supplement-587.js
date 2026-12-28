/* Company historical figures, noncomparable forestry industry gross output and separate source definitions. */
export default {
  "stage": [
    {
      "id": "hn2019-issuer-tapping-scope",
      "name": [
        "企业可开割面积及原开割比例",
        "Company area eligible for tapping and original tapping ratio"
      ],
      "where": [
        "海南农垦投资控股集团发行人",
        "Hainan State Farms investment group issuer"
      ],
      "span": "2019",
      "pub": [
        "2022 第三期超短期融资券募集说明书",
        "2022 Third short-term financing prospectus"
      ],
      "title": [
        "海南省农垦投资控股集团募集说明书：橡胶生产基地情况",
        "Hainan State Farms issuer prospectus: rubber production holdings"
      ],
      "rule": [
        "发行人企业口径，非海南省面积。早期文本按海南橡胶自有胶园及分布描述，后续版本的企业经营地域有所改变。原“可开割面积”不代表已开割或收获；本表开割比例列未印百分号、也未交代分母，保原数并不画入比例图或擅加单位。后续各年已有阶段数据保持，不重复入表。",
        "Issuer/enterprise coverage, not provincial area. Earlier wording describes the Hainan Rubber operated holdings; the later company coverage changes. Area eligible for tapping is neither actively tapped area nor harvested area. This original ratio column prints no percent unit or denominator, so its value is retained without inventing a unit or graphing it on the percentage series. Existing later-stage observations are kept without duplicate rows."
      ],
      "rows": [
        {
          "id": "hn2019-issuer-eligible",
          "name": [
            "原可开割面积",
            "Original area eligible for tapping"
          ],
          "value": "208.52",
          "unit": [
            "万亩",
            "10,000 mu"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
          "loc": [
            "印60表5-13的企业原面积；不算实际开割。",
            "Printed p.60 T5-13, company area as reported; not actual tapping."
          ]
        },
        {
          "id": "hn2019-issuer-raw-tapping-ratio",
          "name": [
            "开割比例（原表单位／分母未注明）",
            "Tapping ratio (unit and denominator not specified)"
          ],
          "value": "78.32",
          "unit": [
            "原值，单位未注明",
            "raw value; unit unstated"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
          "loc": [
            "印60表5-13；原表未印%，不补算分母；后期表明确百分号但本年未在后期表出现。",
            "Printed p.60 T5-13; no percent printed or denominator given. Later table denotes percent but does not include this year."
          ]
        }
      ],
      "extraSources": [
        "https://pdf.dfcfw.com/pdf/H2_AN202308241595713289_1.pdf#page=71"
      ]
    }
  ],
  "context": [
    {
      "id": "hn2019-22-issuer-fresh-latex",
      "name": [
        "企业天然鲜胶水亩产",
        "Company fresh natural latex per mu"
      ],
      "where": [
        "海南农垦投资控股集团发行人",
        "Hainan State Farms investment group issuer"
      ],
      "span": "2019–2022",
      "pub": [
        "2022、2023 募集说明书",
        "2022 and 2023 prospectuses"
      ],
      "title": [
        "海垦发行人：橡胶生产基地原表亩产天然橡胶水",
        "State Farms issuer: production holding tables, natural latex per mu"
      ],
      "rule": [
        "原字段“亩产天然橡胶水（公斤/亩）”为企业生产基地产量强度，不是干胶、海南省产量或实际开割面积。原两表的重叠年份数值一致，仅计一次；企业资产与经营地域口径可能变化，不将全集团视同海南省，不用年度值推总体数量、收益、折干系数或树龄比例。",
        "The tables report issuer rubber production as natural latex kg/mu, not dry rubber, provincial output, or area actively tapped. Overlapping entries are identical and counted once. Corporate asset and geographical coverage can change; no provincial extrapolation, total output, revenue, dry-rubber conversion or age-share is inferred."
      ],
      "chartTitle": [
        "企业天然鲜胶水（公斤/亩）",
        "Company fresh natural latex (kg/mu)"
      ],
      "rows": [
        {
          "id": "issuer-fresh-latex-2019",
          "name": [
            "原亩产天然橡胶水",
            "Reported natural latex per mu"
          ],
          "value": "58.48",
          "unit": [
            "公斤/亩",
            "kg/mu"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
          "loc": [
            "发行人原表；非干胶/省值。",
            "Issuer original table; not dry rubber or provincial output."
          ],
          "code": "2019",
          "chartValue": 58.48
        },
        {
          "id": "issuer-fresh-latex-2020",
          "name": [
            "原亩产天然橡胶水",
            "Reported natural latex per mu"
          ],
          "value": "50.93",
          "unit": [
            "公斤/亩",
            "kg/mu"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
          "loc": [
            "发行人原表；非干胶/省值。",
            "Issuer original table; not dry rubber or provincial output."
          ],
          "code": "2020",
          "chartValue": 50.93
        },
        {
          "id": "issuer-fresh-latex-2021",
          "name": [
            "原亩产天然橡胶水",
            "Reported natural latex per mu"
          ],
          "value": "61.95",
          "unit": [
            "公斤/亩",
            "kg/mu"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
          "loc": [
            "发行人原表；非干胶/省值。",
            "Issuer original table; not dry rubber or provincial output."
          ],
          "code": "2021",
          "chartValue": 61.95
        },
        {
          "id": "issuer-fresh-latex-2022",
          "name": [
            "原亩产天然橡胶水",
            "Reported natural latex per mu"
          ],
          "value": "69.6",
          "unit": [
            "公斤/亩",
            "kg/mu"
          ],
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202308241595713289_1.pdf#page=71",
          "loc": [
            "发行人原表；非干胶/省值。",
            "Issuer original table; not dry rubber or provincial output."
          ],
          "code": "2022",
          "chartValue": 69.6
        }
      ],
      "extraSources": [
        "https://pdf.dfcfw.com/pdf/H2_AN202210101579036537_1.pdf#page=61",
        "https://pdf.dfcfw.com/pdf/H2_AN202308241595713289_1.pdf#page=71"
      ]
    },
    {
      "id": "hn2025-forestry-industry-transcript",
      "name": [
        "林业产业总产值（行业统计口径）",
        "Forestry industry gross output (sector statistics)"
      ],
      "where": [
        "海南省",
        "Hainan province"
      ],
      "span": "2025",
      "pub": [
        "2026-08-21海南省政府新闻办公室发布会",
        "21 Aug 2026 provincial information office briefing"
      ],
      "title": [
        "海南省林业局新闻发布会原答：国家林草局行业统计口径",
        "Provincial forestry bureau briefing response: national forestry and grassland industry scope"
      ],
      "rule": [
        "省林业局原答按国家林草局行业统计口径公布上一年全产业总产值；未拆第一、第二、第三产业或具体作物。不能与地方统计年鉴林业总产值等同，不纳同年单作一产排名；原年度和既有其他年度记录分别保留。",
        "The provincial forestry bureau reports preceding-year gross industry output under the national forestry and grassland industry statistical scope; no primary, secondary, tertiary or single-crop split is published. Not equivalent to local statistical yearbook forestry output or comparable single-crop primary output. Existing separately sourced years remain distinct."
      ],
      "rows": [
        {
          "id": "hn2025-forestry-industry-total",
          "name": [
            "林业产业总产值",
            "Forestry industry gross output"
          ],
          "value": "733",
          "unit": [
            "亿元",
            "100 million CNY"
          ],
          "url": "https://hnxwfbt.hinews.cn/xinwen/show-3107.html#:~:text=2025%E5%B9%B4%E5%9B%BD%E5%AE%B6%E6%9E%97%E8%8D%89%E5%B1%80%E8%A1%8C%E4%B8%9A%E7%BB%9F%E8%AE%A1%E5%8F%A3%E5%BE%84%E4%B8%8B%E6%B5%B7%E5%8D%97%E6%9E%97%E4%B8%9A%E4%BA%A7%E4%B8%9A%E6%80%BB%E4%BA%A7%E5%80%BC%E8%BE%BE%E5%88%B0%E4%BA%86733%E4%BA%BF%E5%85%83",
          "loc": [
            "海南省新闻办公室实录，省林业局回应林业经济措施首段。",
            "Original provincial briefing, forestry bureau’s first answer paragraph on forestry economic measures."
          ]
        }
      ]
    }
  ],
  "statisticalDefinitions": {
    "shOrchard": "https://tjj.sh.gov.cn/cmsres/9e/9e9eb6634c36410cac0590a7141f7f33/49eec6d5db3864197c4268e5f76a7bf7.pdf#page=43",
    "shValue": "https://tjj.sh.gov.cn/cmsres/9e/9e9eb6634c36410cac0590a7141f7f33/49eec6d5db3864197c4268e5f76a7bf7.pdf#page=44",
    "legacyA305": "https://jszd.stats.gov.cn/gjtjjjsdczd/bbzd/content/38cc43dd-5976-4ac3-bdb5-877cb19adb76.html#:~:text=%E5%8D%97%E6%96%B9%E4%BA%94%E7%9C%81%E5%8C%BA%E7%83%AD%E5%B8%A6%E3%80%81%E4%BA%9A%E7%83%AD%E5%B8%A6%E4%BD%9C%E7%89%A9%E7%94%9F%E4%BA%A7%E6%83%85%E5%86%B5",
    "legacyTerms": "https://jszd.stats.gov.cn/gjtjjjsdczd/bbzd/content/38cc43dd-5976-4ac3-bdb5-877cb19adb76.html#:~:text=%E6%9C%AC%E5%B9%B4%E5%86%85%E6%96%B0%E7%A7%8D%E6%A4%8D%E4%BF%9D%E8%8B%97%E7%8E%87%E8%BE%BE25%EF%BC%85%E4%BB%A5%E4%B8%8A%E7%9A%84%E9%9D%A2%E7%A7%AF",
    "nbsOrchardReply": "https://www.stats.gov.cn/hd/lyzx/zxgk/202407/t20240719_1955736.html"
  }
};
