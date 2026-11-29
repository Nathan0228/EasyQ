export type ToolInput = { name: string; description: string; url: string; iconUrl: string; version: number; hidden?: boolean };
export type ExternalTool = ToolInput & { id: string; createdAt: string; updatedAt: string };
export type ToolDirectory = { tools: ExternalTool[]; hiddenInternalTools: string[] };
