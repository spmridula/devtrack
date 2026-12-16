// Escapes user text so it can be safely used inside a MongoDB regex search.
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
