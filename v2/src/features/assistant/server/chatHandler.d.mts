export function processChatRequest(input: Record<string, unknown>): Promise<{
  status: number;
  headers: Record<string, string>;
  body: Record<string, unknown> | null;
  telemetry?: Record<string, unknown>;
}>;
