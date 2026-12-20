function generateConversationTitle(message = "") {
  const cleaned = String(message).trim().replace(/\s+/g, " ");
  if (!cleaned) return "New conversation";
  return cleaned.length > 60 ? `${cleaned.slice(0, 60)}...` : cleaned;
}

module.exports = {
  generateConversationTitle,
};
