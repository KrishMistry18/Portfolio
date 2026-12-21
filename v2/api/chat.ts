import { handleNodeChat } from '../src/features/assistant/server/vercelNodeBridge.mjs';

export default async function handler(req: unknown, res: unknown): Promise<void> {
  await handleNodeChat(req, res);
}
