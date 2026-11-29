/**
 * Custom tool library — users add their own tools and commands.
 * No preloaded brand-name tools.
 */

export interface PreloadedTool {
  tid: string;
  name: string;
  category: string;
  platform: string;
  version: string;
  description: string;
  defaultCommand?: string;
  commands: { id: string; command: string; purpose: string }[];
  referenceUrl: string;
}

export const PRELOADED_SECURITY_TOOLS: PreloadedTool[] = [];
