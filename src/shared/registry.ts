/**
 * Template Registry (TEMPLATE-05)
 *
 * Maintains list of available template versions. All template/version
 * combinations must be registered here to be valid.
 *
 * When adding a new template or version:
 * 1. Add entry to templateRegistry
 * 2. Register composition in Root.tsx
 * 3. Both must match for the template to be usable
 */

export interface TemplateVersion {
  templateId: string;
  version: string;
  compositionId: string; // The Remotion composition ID
  deprecated?: boolean; // Mark old versions as deprecated
  deprecationMessage?: string;
}

/**
 * Registry of all available template versions.
 * Add new entries when creating new templates or versions.
 */
export const templateRegistry: TemplateVersion[] = [
  {
    templateId: 'educational-16x9',
    version: '1.0.0',
    compositionId: 'educational-16x9-v1-0-0',
  },
  {
    templateId: 'educational-9x16',
    version: '1.0.0',
    compositionId: 'educational-9x16-v1-0-0',
  },
  {
    templateId: 'lesson-video-16x9',
    version: '1.0.0',
    compositionId: 'lesson-video-16x9-v1-0-0',
  },
];

/**
 * Validate that a templateId + version combination exists and is not deprecated.
 *
 * @returns { valid: true, compositionId } if valid
 * @returns { valid: false, error } if invalid or deprecated
 */
export function validateTemplateVersion(
  templateId: string,
  version: string
): { valid: true; compositionId: string } | { valid: false; error: string } {
  const entry = templateRegistry.find(
    (t) => t.templateId === templateId && t.version === version
  );

  if (!entry) {
    const available = getAvailableTemplates();
    return {
      valid: false,
      error: `Unknown template "${templateId}" version "${version}". Available templates: ${available.join(', ')}`,
    };
  }

  if (entry.deprecated) {
    return {
      valid: false,
      error: `Template "${templateId}" version "${version}" is deprecated. ${entry.deprecationMessage || 'Please use a newer version.'}`,
    };
  }

  return { valid: true, compositionId: entry.compositionId };
}

/**
 * Get list of available (non-deprecated) templates for error messages.
 */
export function getAvailableTemplates(): string[] {
  return templateRegistry
    .filter((t) => !t.deprecated)
    .map((t) => `${t.templateId}@${t.version}`);
}

/**
 * Get composition ID for a valid template/version.
 * Throws if invalid - use validateTemplateVersion first for safe validation.
 */
export function getCompositionId(templateId: string, version: string): string {
  const result = validateTemplateVersion(templateId, version);
  if (!result.valid) {
    throw new Error(result.error);
  }
  return result.compositionId;
}
