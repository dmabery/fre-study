export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rule, answer } = req.body;

  if (!rule || !answer) {
    return res.status(400).json({ error: 'Missing rule or answer' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 600,
        system: `You are a Federal Rules of Evidence expert. Return ONLY valid JSON with no markdown, no backticks, no extra text:
{"ruleText":"exact verbatim text of only that sub-section","score":82,"feedback":"1-2 sentences of specific encouraging feedback on what they got right and what to improve"}
Score 0-100. Give generous credit for paraphrasing that captures the key legal concepts and operative terms.`,
        messages: [
          {
            role: 'user',
            content: `Rule to recall: FRE ${rule}\nStudent's answer: "${answer}"\n\nProvide the exact text of FRE ${rule} (that sub-section only) and grade the student's recall.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(502).json({ error: 'Anthropic API error', detail: err });
    }

    const data = await response.json();
    const text = (data.content || []).find((b) => b.type === 'text')?.text || '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    return res.status(200).json(parsed);
  } catch (e) {
    return res.status(500).json({ error: 'Server error', detail: e.message });
  }
}
