'use strict';

module.exports = async function handler(req, res) {
  const { handleNodeChat } = await import('../v2/src/features/assistant/server/vercelNodeBridge.mjs');
  return handleNodeChat(req, res);
};
