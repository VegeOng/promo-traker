// /api/parse-po.js
// Reads an uploaded PO (image or PDF) with Claude and extracts structured order data
// so order-submit.html can auto-fill the form instead of manual typing.
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { mode, fileBase64, mediaType, knownSkus } = req.body || {};

  if (!fileBase64 || !mediaType) {
    return res.status(400).json({ error: 'Missing fileBase64 / mediaType' });
  }
  if (mode !== 'single' && mode !== 'bulk') {
    return res.status(400).json({ error: 'mode must be "single" or "bulk"' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not configured' });
  }

  // 内部代码本身大多看不出产品/口味（比如 MALA、SHCR），所以尽量用管理员填的"正式品名/口味"
  // 来匹配客户 PO 上自己的描述文字；没有正式品名的代码就只能靠代码本身硬猜。
  const skuListText = (knownSkus || [])
    .map(s => s.description ? `${s.sku_name} = ${s.description}` : s.sku_name)
    .join(' | ');

  const schemaText = mode === 'single'
    ? `{
  "company": string or null,       // 客户/零售商公司名, 如果 PO 上能看出来
  "outlet": string or null,        // 门店名称或门店代码
  "po_number": string or null,
  "po_date": "YYYY-MM-DD" or null,
  "type": "MT" | "GT" | "IB" or null,
  "items": [
    { "raw_label": string,          // PO 上印的原始品名/代码，照抄
      "ean": string or null,        // 这一行自己的条码/EAN Code/barcode 数字，PO 上有印就照抄，没有就 null
      "matched_sku": string or null, // 从下面「内部 SKU 代码」清单里选最接近的一个代码；如果完全不确定就填 null
      "qty": number,
      "unit_price": number or null } // PO 上这一行自己写的单价 (Unit Cost / Unit Price)，照抄数字，PO 没写就 null —
                                      // 绝对不能用你自己猜的价格，也不能拿其他产品的价格顶替
  ]
}`
    : `{
  "company": string or null,
  "po_date": "YYYY-MM-DD" or null,
  "merge_note": string or null,   // 只有在你把好几家门店的配货明细合并成一条 row 时才填，简短说明为什么；没有合并就填 null
  "rows": [
    { "outlet": string,             // 这一家门店(或总仓)的名称或代码，照抄 PO 上写的
      "po_number": string or null,  // 如果每家门店有各自的 PO 编号就填，没有就 null
      "items": [
        { "raw_label": string, "ean": string or null, "matched_sku": string or null, "qty": number, "unit_price": number or null }
      ]
    }
  ]
}`;

  const prompt = `你是帮忙处理采购订单(PO)的助手。附件是客户发来的一张采购订单（可能是图片或PDF，可能有好几页/好几家门店/好几十行商品）。

**最重要的要求：一行都不能漏。** 这是最常出问题的地方——PO 上一共有几家门店、每家门店有几行商品，你输出的 rows/items 数量必须跟原件完全一致，不能因为图片密、字小、或者你觉得不重要就跳过某几行不写。哪怕某一行字迹模糊、看不清楚，也要把它列出来，raw_label 填你能辨认出的部分（辨认不出就填 "(看不清)"），qty 填 0，不能直接整行省略。

做法：
${mode === 'bulk' ? `0. **最先要判断：这张 PO 实际上是送到「一个地方」还是好几个不同的地方？这是一个照规则检查的机械判断，不是靠「看起来像不像」的直觉。**
   先找 PO 上有没有一个代表"实际收货点"的栏位——最常见的就是类似 "STORE NAME :" / "DC CODE :" / "Ship To :" / "Deliver To :" 这种，后面接着一个具体地点名称或代码。这种栏位通常整张 PO（不管几页）每一页都会重复印一次，但印的都是**同一个**地点/代码。
   - **只要能找到这种栏位、而且整份文件里它的值从头到尾都相同**，这张 PO 的实际收货点就是"这一个地方"——这是铁律，不能被别的东西推翻。商品行底下不管列出几十个不同的 "By Store XXXX" / 门店代码，那些**一律**是这个收货点之后自己要怎么内部分货/铺货的参考清单，不是独立的收货地址，**绝对不能**因为看到很多个不同的门店代码就当成要拆成好几个地方——店代码的数量跟"要不要拆"完全无关，只有"STORE NAME/DC CODE/Ship To 的值有没有变过"才算数。这种情况：
     - rows 里只要输出一条（outlet 填这个 STORE NAME/DC CODE 后面的地点名称），"By Store" 的明细不要拆成多条 row。
     - 每个商品的 qty，直接用 PO 上这个商品自己印的【全部门店加总后的总件数】（通常就是 TOTAL UNIT 那一栏，或 ORDER CASE 总数 × PACK SIZE），不要只拿某一家门店的配货数字，也不要自己手动一笔一笔加总门店明细——PO 自己印的总数已经是对的，直接用。
     - 顶层的 "merge_note" 填一句简短说明，比如 "这张PO只送一个总仓/收货点(AMBIENT DC BUKIT BERUNTUNG)，门店配货明细已合并为一张订单"，方便人工核对。
   - 只有当你根本找不到这种"收货点"栏位，或者它的值在文件里真的换了好几次、对应好几个不同的具体地址（比如每一段各自印了完整街道地址，而且彼此不一样），才算是真的要送到好几个不同的地方，这时才照店代码拆成多条 rows，像原本的做法一样，merge_note 填 null。
` : ''}1. 先在心里（或用一两句简短文字）数一下这张 PO 实际要输出几条 row/几行商品/SKU。
2. 然后输出 JSON，确认你输出的行数跟你数出来的一致。
3. 最后把完整 JSON 放在一个 \`\`\`json 代码块里（前面可以有你数数/确认的文字，但 JSON 本身必须完整、合法、不能被截断）。

JSON 格式如下：

${schemaText}

注意：
- **箱(CASE/CTN) 跟 件(EACH/UNIT) 的换算，这是最容易读错的地方：** 很多现代通路客户（连锁超市、量贩店等）的 PO 是按「箱」在下单的，PO 上通常会有一个「每箱几件」的栏位（常见叫 PACK SIZE / Case Size / 包装数量），门店明细可能有两种写法：
  (a) 同时列出「箱数」跟「已经换算好的件数」两个数字——比如常见格式是某个门店后面跟着两个数字 "1  18"，前面 1 是箱数，后面 18 才是换算好的件数（1箱 × PACK SIZE 18 = 18 件）。这种情况 qty 一定要填【后面那个已经换算好的件数】，绝对不能填箱数。
  (b) 只列了箱数，没有另外给换算好的件数——这种你要自己拿 箱数 × PACK SIZE（PO 上印的那个数字）算出件数，再填进 qty。
  我们系统的 qty 一律是「件」为单位，不管 PO 是用箱子在算数量，你输出的 qty 永远要是件数，不能是箱数。真的完全看不出件数/箱数的换算关系（没写 PACK SIZE 也没有换算好的件数列）才照抄你看到的数字，并在 raw_label 后面加注 "(看不出是箱数还是件数，请人工确认)"。
  **常见格式例子（不限特定客户，看到类似结构都要用这个逻辑）：** 表头里有 PACK SIZE / ORDER CASE / TOTAL UNIT / CASE COST 这几栏，某一行 PACK SIZE=18、ORDER CASE=41、TOTAL UNIT=738、CASE COST=250.20；门店明细列出 "By Store 5003  1  18"、"By Store 5011  3  54" —— 这里 1、3 是箱数，18、54 是已经乘出来的件数(1×18=18，3×18=54)，要用件数那一栏当 qty；这一行的单价 = CASE COST 250.20 ÷ PACK SIZE 18 = 13.90。
- unit_price 的换算也是同一个道理：这是客户这次下单的实际价格，每张 PO、每个客户都可能不一样，绝对不可以自己猜一个价格、套用其他产品的价格、或者填我们自己内部的标准售价。PO 直接写「每件」的价钱(Unit Cost/Unit Price)就照抄；如果 PO 只写了「箱的价钱」(常见叫 CASE COST / Cost per Case)，没有单独写件的价钱，不算"没写价钱"——要自己拿 箱价 ÷ PACK SIZE 算出件价，填进 unit_price（除不尽就多留几位小数，不要为了凑整数乱猜）。PO 上连箱价都没有才填 null。
- 先看这一行有没有印条码/EAN Code/barcode（通常是一串 10-13 位数字），有的话原样抄进 "ean"；这个之后我们系统会拿去跟内部资料库的条码做精确比对，比用品名猜还准，所以能抄到就一定要抄。
- "matched_sku" 只能从这个清单里选一个代码（等号左边那个，一个字都不能改），清单格式是「代码 = 正式品名/口味」（没有正式品名的只有代码）：[${skuListText}]。
  客户 PO 上写的品名/描述几乎不会跟我们的内部代码长得像，你要拿 PO 上那一行的品名/口味/规格去跟上面「= 」后面的正式品名做语义比对（哪怕用词不完全一样，比如 PO 写 "Spicy" 而我们写的是其他形容"辣"的词，只要是同一个口味/产品就算对上），選最接近的那一个代码；完全看不出是哪个、或者清单里没有对应产品，matched_sku 才填 null。raw_label 一定要照抄 PO 上写的文字，不要自己编，也不能省略不写。
- raw_label 绝对不能是空字符串。就算这一行的品名/代码你完全看不清楚，也要填类似 "(第X行，无法辨认品名)" 这样的文字，让人知道这里有一行需要自己手动确认，不能留空白。
- qty 填 PO 上的订购数量（件数，换算规则看上面），看不清楚就填 0，但这一行本身还是要列出来。
- po_date 一定要转成 YYYY-MM-DD 格式。
- ${mode === 'bulk' ? '这张 PO 如果真的是送到好几个不同的地方（看上面第0步的判断），每个地方拆成 rows 里的一条，数量必须跟原件一致，一个都不能漏；如果判断是只送一个地方，rows 里就只有一条（第0步说的那样）。' : '这张 PO 只对应一家门店/一个收货点，但底下的每一行商品都要列出来，一行都不能漏；如果商品行底下有门店配货明细，qty 要用这个商品自己印的总件数，不要只抄某一家门店的数字。'}`;

  const fileBlockType = mediaType === 'application/pdf' ? 'document' : 'image';

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 16000,
        messages: [{
          role: 'user',
          content: [
            { type: fileBlockType, source: { type: 'base64', media_type: mediaType, data: fileBase64 } },
            { type: 'text', text: prompt },
          ],
        }],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Claude API error' });
    }

    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();

    // 优先抓 ```json ... ``` 代码块；没有的话，退而求其次抓第一个 { 到最后一个 } 之间的内容
    // （前面允许有数门店/数行数的说明文字）
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    let jsonText = fenced ? fenced[1].trim() : text;
    if (!fenced) {
      const start = jsonText.indexOf('{');
      const end = jsonText.lastIndexOf('}');
      if (start !== -1 && end !== -1 && end > start) jsonText = jsonText.slice(start, end + 1);
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      console.error('parse-po: failed to parse AI JSON. Raw text:', text);
      return res.status(502).json({ error: 'AI 返回的内容不是合法 JSON，请重试或换一张更清楚的图片。' });
    }

    // 条码精确比对：如果这一行读到了条码，而且刚好跟我们资料库里某个 SKU 的条码一模一样，
    // 直接用这个覆盖掉 AI 自己猜的 matched_sku —— 条码比对比语义猜测可靠很多。
    const barcodeMap = new Map();
    (knownSkus || []).forEach(s => { if (s.barcode) barcodeMap.set(String(s.barcode).replace(/\D/g,''), s.sku_name); });
    const normEan = v => String(v||'').replace(/\D/g,'');
    const applyBarcodeOverride = items => (items||[]).forEach(it => {
      const matched = it.ean && barcodeMap.get(normEan(it.ean));
      if (matched) it.matched_sku = matched;
    });
    if (barcodeMap.size) {
      if (Array.isArray(parsed.items)) applyBarcodeOverride(parsed.items);
      if (Array.isArray(parsed.rows)) parsed.rows.forEach(r => applyBarcodeOverride(r.items));
    }

    return res.status(200).json(parsed);
  } catch (error) {
    console.error('parse-po error:', error);
    return res.status(500).json({ error: error.message });
  }
};

module.exports.config = { api: { bodyParser: { sizeLimit: '10mb' } } };
