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

  const skuListText = (knownSkus || []).map(s => s.sku_name).join(', ');

  const schemaText = mode === 'single'
    ? `{
  "company": string or null,       // 客户/零售商公司名, 如果 PO 上能看出来
  "outlet": string or null,        // 门店名称或门店代码
  "po_number": string or null,
  "po_date": "YYYY-MM-DD" or null,
  "type": "MT" | "GT" | "IB" or null,
  "items": [
    { "raw_label": string,          // PO 上印的原始品名/代码，照抄
      "matched_sku": string or null, // 从下面「内部 SKU 代码」清单里选最接近的一个代码；如果完全不确定就填 null
      "qty": number }
  ]
}`
    : `{
  "company": string or null,
  "po_date": "YYYY-MM-DD" or null,
  "rows": [
    { "outlet": string,             // 这一家门店的名称或门店代码，照抄 PO 上写的
      "po_number": string or null,  // 如果每家门店有各自的 PO 编号就填，没有就 null
      "items": [
        { "raw_label": string, "matched_sku": string or null, "qty": number }
      ]
    }
  ]
}`;

  const prompt = `你是帮忙处理采购订单(PO)的助手。附件是客户发来的一张采购订单（可能是图片或PDF，可能有好几页/好几家门店）。

请仔细读出里面的信息，按照下面这个 JSON 格式原样输出（只输出 JSON，不要加任何说明文字、不要用 markdown 代码块包起来）：

${schemaText}

注意：
- "matched_sku" 只能从这个内部 SKU 代码清单里选，一个字都不能改：[${skuListText}]。PO 上客户自己的品名/代码通常跟这个清单长得不一样，你要凭品名/包装描述去猜最接近的一个；如果这一行看起来不是我们的产品、或者你没有把握，matched_sku 填 null，但 raw_label 一定要照抄 PO 上写的文字，不要自己编。
- qty 填 PO 上的订购数量（数字），看不清楚就填 0。
- po_date 一定要转成 YYYY-MM-DD 格式。
- ${mode === 'bulk' ? '这张 PO 如果涵盖多家门店，每家门店拆成 rows 里的一条；如果只有一家门店，rows 里就只有一条。' : '这张 PO 只对应一家门店。'}`;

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
        max_tokens: 8000,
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
    const jsonText = text.replace(/^```(json)?/i, '').replace(/```$/, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return res.status(502).json({ error: 'AI 返回的内容不是合法 JSON，请重试或换一张更清楚的图片。' });
    }

    return res.status(200).json(parsed);
  } catch (error) {
    console.error('parse-po error:', error);
    return res.status(500).json({ error: error.message });
  }
};

module.exports.config = { api: { bodyParser: { sizeLimit: '10mb' } } };
