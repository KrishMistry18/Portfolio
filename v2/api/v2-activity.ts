import { handleNodeActivity } from '../src/features/activity/server/vercelActivityBridge.mjs';

export default async function handler(
  req: Parameters<typeof handleNodeActivity>[0],
  res: Parameters<typeof handleNodeActivity>[1]
) {
  return handleNodeActivity(req, res);
}
