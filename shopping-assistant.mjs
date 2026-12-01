const filler = new Set('a an the me my you your i we do does can could would please want need to for of and or with in on about find show have has get see looking look search recommend products product items item buy check available availability stock is are sell store how much what which any some all budget price prices add cart bag quantity naira ngn'.split(' '));

function terms(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .match(/[\p{L}\p{N}]+/gu)?.map(word => word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word) ?? [];
}

function priceFilter(question) {
  const match = question.match(/(?<limit>at most|up to|no more than|less than|under|below|over|above|at least|more than|budget(?: of)?)\s*(?:₦|ngn\s*)?(?<amount>\d[\d,]*(?:\.\d{1,2})?)\s*(?<thousand>k\b)?/i);
  if (!match) return {query: question, accepts: () => true};
  const amount = Math.round(Number(match.groups.amount.replaceAll(',', '')) * (match.groups.thousand ? 100000 : 100));
  const comparisons = {
    'at most': price => price <= amount, 'up to': price => price <= amount,
    'no more than': price => price <= amount, under: price => price < amount,
    below: price => price < amount, 'less than': price => price < amount,
    over: price => price > amount, above: price => price > amount,
    'more than': price => price > amount, 'at least': price => price >= amount
  };
  return {query: question.replace(match[0], ' '), accepts: comparisons[match.groups.limit.toLowerCase()] ?? (price => price <= amount)};
}

export function shopSearch(question, products) {
  if (/\b(?:refund|return policy|delivery|shipping|deliver|opening hours|payment method)\b|\b(?:my order|track order|talk to|contact seller)\b/i.test(question)) {
    return {message: 'Ask the store directly about delivery, payments, policies or an existing order.', products: []};
  }
  const {query, accepts} = priceFilter(question);
  const add = query.match(/\badd(?:\s+(\d+))?\s+(.+?)(?:\s+to\s+(?:(?:my|the)\s+)?(?:cart|bag)|$)/i);
  const requested = add ? Math.max(1, Math.min(1000, Number(add[1] ?? 1))) : null;
  const keywords = [...new Set(terms(add?.[2] ?? query).filter(term => !filler.has(term)))];
  const inStockOnly = /\b(?:in stock|available now)\b/i.test(question);
  const results = products.flatMap(product => {
    const names = new Set(terms(product.name));
    const searchable = new Set(terms([product.name, product.category, product.description].join(' ')));
    if (!accepts(product.price) || (inStockOnly && product.stock < 1) || keywords.some(term => !searchable.has(term))) return [];
    return [{product, score: keywords.filter(term => names.has(term)).length}];
  }).sort((a,b) => b.score - a.score || Number(b.product.stock > 0) - Number(a.product.stock > 0));
  const matches = results.slice(0, 8).map(({product}) => product);
  if (!matches.length) return {message: 'No matching products in this store. Try a product name, category or different budget.', products: []};
  const message = requested
    ? 'Choose a matching product to add it to your bag.'
    : results.length > 8 ? 'Here are the first 8 matches. Add more detail to narrow your search.'
    : matches.length === 1 ? 'I found one match in this store.' : `I found ${matches.length} matches in this store.`;
  return {message, products: matches, quantity: requested};
}
