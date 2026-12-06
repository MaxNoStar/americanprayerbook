/** Types for the parts of the build plugin that the unit tests import. */
export const CONTENT_DIRS: string[];
export function contentVersions(root: string, dirs?: string[]): Record<string, string>;
export function buildId(precache: string[], content: Record<string, string>): string;
export function releaseNumber(root?: string): string;
export function swManifest(options?: { extra?: string[] }): unknown;
