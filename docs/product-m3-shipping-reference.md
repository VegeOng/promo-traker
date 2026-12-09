# 产品体积(M3)与东马运费速查表

来源文件:`docs/产品信息.xlsx`(客户/工厂提供的包装规格表,2026-12 收到;
条码栏位已转成文字格式,避免Excel显示成科学记号)

> 用户叫法:日后对话里只要提到"**产品信息**"这个词,指的就是这份`docs/产品信息.xlsx`,
> 直接去读这个文件即可,不用再问用户要资料。

## 用途

东马(砂拉越/沙巴)出货走陆运+渡轮(TRUCK,Quanterm Logistics承运,PEN→MYY/Miri),
运费主要按**体积(CBM/M3)**计费,外加少量**固定费**。本表用于快速算"每杯/每单位运费",
进而推算给代理、7-11等渠道报价时的真实到手毛利。

## 运费结构(依据 Quanterm Logistics 实际发票,2026年7-10月共3笔)

| 费用项 | 计费方式 | 费率 |
|---|---|---|
| Freight Charges-Domestic | 按M³ | RM235/M³ |
| Terminal Handling | 按M³ | RM35/M³ |
| Emergency Bunker Surcharge | 按M³ | RM40/M³ |
| VGM | 按M³ | RM2/M³ |
| Low Sulphur Surcharge | 按M³ | RM19~51/M³(会随油价/季度波动) |
| **Documentation Fee** | **固定,每票一次** | **RM25** |
| **Transportation - Pickup** | **固定,每票一次** | **RM230** |

- 变动费率合计约 **RM331~369/M³**(不含固定费,2026年10月样本约RM363/M³,7月样本约RM331/M³)
- 固定费合计约 **RM255(未税)/ RM270.30(含SST)每票**,同一次提货多张HBL只收一次,不会重复收
- 换算公式:
  ```
  每M³实际成本 ≈ 变动费率(约350/M³,保守可用369) + 270.30 ÷ 这一票货总体积(M³)
  ```
  **票越小,固定费摊得越贵**:12 M³大单约372/M³;1 M³小单可能冲到620/M³以上。
  **结论:东马补货务必跟其他SKU/客户拼单凑体积,不要让单一产品/单一客户单独开一票小货。**

## 产品体积表(节录自产品信息.xlsx,仅列有效主力品项)

| 产品 | 代码 | 每箱支数 | 每箱M³ | **每杯/每单位体积** |
|---|---|---|---|---|
| Self-Heating Curry Rice 自热咖喱饭 | SHCR | 18 | 0.050 | 0.002778 |
| Self-Heating Tomyam Steamboat 自热东炎火锅 | SHTY | 18 | 0.050 | 0.002778 |
| Tomyam Steamboat Paste 东炎火锅酱 | TYSP | 20 | 0.025 | 0.001250 |
| Tomato Steamboat Paste 番茄火锅酱 | TMSP | 20 | 0.025 | 0.001250 |
| Sarawak Kampua Mee 砂拉越干盘面 | KPM | 8 | 0.033 | 0.004125 |
| Kampua Mee Chili Lime 青柠辣椒干盘面 | CLM | 8 | 0.033 | 0.004125 |
| **Shake Mee Toona Sinensis 香椿摇摇面** | **SMTS** | **18** | **0.035** | **0.0019444** |
| **Shake Mee Chili Lime 青柠辣椒摇摇面** | **SMCL** | **18** | **0.035** | **0.0019444** |
| Stand Pouch Sarawak Kampua Mee | SPTS | 30 | 0.040 | 0.001333 |
| Stand Pouch Kampua Mee Chili Lime | SPCL | 30 | 0.040 | 0.001333 |
| Green Tomyam Bean Vermicelli Soup | POGT | 30 | 0.040 | 0.001333 |
| Green Tomyam Soup Noodle | GTSN | 18 | 0.035 | 0.0019444 |
| Tomyam Glass Noodle 东炎酸辣粉 | TYGN | 24 | 0.045 | 0.001875 |
| Thai Spicy Glass Noodle 泰式酸辣粉 | TSGN | 24 | 0.045 | 0.001875 |
| Mi Goreng Kari Ramen 咖哩干捞拉面 | KRM | 20 | 0.025 | 0.001250 |
| Mi Goreng Thai Ramen 泰式干捞拉面 | TRM | 20 | 0.025 | 0.001250 |

⚠️ 原始Excel里还有几个需要注意的地方(没有收录进上表,要用时自己核对原文件):
- **BBQ / Mala Soy Protein Meat** 两行,M³那一栏在原表里被写成了箱子尺寸文字(480x430x320mm),没有直接给数值,体积要自己用尺寸算。
- 表格中段有一节标题写着 **"Singapore 特定箱子"**,下面重复出现一次表头,然后是针对新加坡市场的自热系列(12支/箱,跟大马18支/箱不同包装) —— **这部分不适用于东马,算东马运费时跳过。**
- 表格末尾有一行 **"DISCONTINUED PRODUCT"** 作为分隔标记,之后列的几个品项(如Sarawak Noodles 5连包、鱿鱼丝等)可能是旧品或停产品项,用前最好跟工厂确认是否还在卖。

## Shake Mee 每杯运费 速算(已验证)

```
每杯体积 = 0.035 M³ ÷ 18 = 0.0019444 M³
每杯运费 = 0.0019444 × 实际M³费率

大单混装(12 M³左右)@ ~372/M³  → 约 RM0.72/杯
小单单独出货(1 M³左右)@ ~620/M³ → 约 RM1.21/杯
```

这两个数字(RM0.72 大单 / RM1.21 小单)已经在东马7-11上架案的毛利分析里用过,
之后谈别的产品/别的渠道报价,直接套"每箱M³÷每箱支数"同样算法即可。
