'use strict';

module.exports = async function handler(req, res) {
  const { handleNodeActivity } = await import('../v2/src/features/activity/server/vercelActivityBridge.mjs');
  return handleNodeActivity(req, res);
};
