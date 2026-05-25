require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const MIMO_URL = process.env.MIMO_BASE_URL || 'https://token-plan-sgp.xiaomimimo.com/v1';
const MIMO_KEY = process.env.MIMO_API_KEY;
const MODEL = 'mimo-v2.5-pro';

async function callMiMo(system, user) {
  const res = await fetch(`${MIMO_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${MIMO_KEY}` },
    body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature: 0.7, max_tokens: 6000 })
  });
  const data = await res.json();
  return data.choices[0].message.content;
}

app.post('/api/generate', async (req, res) => {
  try {
    const { idea, stage, industry, ask } = req.body;
    const system = `You are PitchForge, an expert pitch deck creator. Generate a complete 12-slide pitch deck based on the founder's idea.
Return JSON with this structure:
{
  "title": "Company Name",
  "tagline": "One-line description",
  "slides": [
    {"number": 1, "title": "Cover", "content": "Company name, tagline, presenter"},
    {"number": 2, "title": "Problem", "content": "Clear problem statement with data"},
    {"number": 3, "title": "Solution", "content": "Your product/solution description"},
    {"number": 4, "title": "Market Size", "content": "TAM/SAM/SOM with numbers"},
    {"number": 5, "title": "Product", "content": "Key features and demo description"},
    {"number": 6, "title": "Traction", "content": "Metrics, growth, milestones"},
    {"number": 7, "title": "Business Model", "content": "Revenue model and pricing"},
    {"number": 8, "title": "Competition", "content": "Competitive landscape"},
    {"number": 9, "title": "Team", "content": "Key team members and backgrounds"},
    {"number": 10, "title": "Financials", "content": "Revenue projections"},
    {"number": 11, "title": "The Ask", "content": "Funding ask and use of funds"},
    {"number": 12, "title": "Roadmap", "content": "12-month milestones"}
  ],
  "investorNotes": "Key talking points and anticipated questions",
  "strengths": ["strongest points of the pitch"],
  "improvements": ["areas to strengthen"]
}
Make content compelling, data-driven, and investor-ready. Use placeholder numbers that make sense for the industry.`;

    const result = await callMiMo(system, `Idea: ${idea}\nStage: ${stage || 'Pre-seed'}\nIndustry: ${industry || 'Tech'}\nFunding Ask: ${ask || 'Not specified'}`);
    const clean = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    res.json(JSON.parse(clean));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/critique', async (req, res) => {
  try {
    const { deck } = req.body;
    const system = `You are a seasoned VC partner. Critique this pitch deck harshly but constructively. Return JSON:
{"score": 1-10, "verdict": "one line", "strengths": [], "weaknesses": [], "questions": ["hard questions VCs would ask"], "improvements": ["specific actionable improvements"]}`;
    const result = await callMiMo(system, `Critique this pitch deck:\n\n${typeof deck === 'string' ? deck : JSON.stringify(deck)}`);
    const clean = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    res.json(JSON.parse(clean));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(process.env.PORT || 3002, () => console.log('PitchForge running on port ' + (process.env.PORT || 3002)));
