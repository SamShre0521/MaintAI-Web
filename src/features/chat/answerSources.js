export function getAnswerSources(message) {
  const groups = [message.knowledgeSources, message.attachmentOcrSources, message.webSources];
  const sources = groups.flatMap((group) => Array.isArray(group) ? group : []);
  const records = sources.length ? sources : Array.isArray(message.sources) ? message.sources : [];
  return records.filter((record) => record && typeof record === "object" && !Array.isArray(record));
}

export function getSourceUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
