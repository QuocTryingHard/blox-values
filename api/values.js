// Vercel function: reads the public value page and returns prices as JSON
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await fetch('https://bffr.fr/en/value', {
      headers: { 'User-Agent': 'blox-values/1.0', 'Accept': 'text/html' },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw new Error('source returned ' + r.status);
    const items = parse(await r.text());
    if (items.length < 80) throw new Error('page layout changed, read ' + items.length + ' items');
    res.setHeader('Cache-Control', 's-maxage=300');
    res.status(200).json(items);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};

function parse(html) {
  const found = new Map();
  const parts = html.split(/href=["'](?:https:\/\/bffr\.fr)?\/en\/value\/([a-z0-9-]+)\/?["']/);
  for (let i = 1; i < parts.length; i += 2) {
    const text = parts[i + 1].slice(0, 2500).replace(/^[^>]*>/, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    const get = label => (text.match(new RegExp('\\b' + label + '\\s*:?\\s*([\\d.]+[KMB])\\b')) || [])[1];
    const perm = get('permanent'), value = get('regular') || get('value');
    if ((perm || value) && !found.has(parts[i])) found.set(parts[i], { name: parts[i].replace(/-/g, ' '), value, perm });
  }
  return [...found.values()];
}
module.exports.parse = parse;
