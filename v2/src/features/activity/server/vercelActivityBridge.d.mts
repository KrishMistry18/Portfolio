export declare function handleNodeActivity(
  req: { method?: string; url?: string; headers?: Record<string, string | string[] | undefined> },
  res: {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(chunk?: string): void;
  },
  options?: {
    env?: Record<string, string | undefined>;
    fetcher?: typeof globalThis.fetch;
  }
): Promise<void>;
