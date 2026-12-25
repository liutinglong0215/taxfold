import { currentVersion } from './releaseNotes';

export function hasEnhancedWorkflow(version: string): boolean {
  const found = /^v?(\d+)\.(\d+)\./.exec(version);
  if (!found) return false;
  return Number(found[1]) > 1 || (Number(found[1]) === 1 && Number(found[2]) >= 1);
}

export const enhancedWorkflowEnabled = hasEnhancedWorkflow(import.meta.env.VITE_APP_VERSION || currentVersion);
