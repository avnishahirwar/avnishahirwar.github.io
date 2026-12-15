'use strict';

function readYamlSpaceSeparatedList(workflowText, key) {
  const line = String(workflowText || '').split(/\r?\n/).find(item => item.trimStart().startsWith(key + ':'));
  if (!line) return new Set();
  const value = line.slice(line.indexOf(':') + 1).trim().replace(/^["']|["']$/g, '');
  return new Set(value.split(/\s+/).filter(Boolean));
}

function createPublicationScope(deployWorkflowText) {
  return {
    excludedLocales: readYamlSpaceSeparatedList(deployWorkflowText, 'EXCLUDE_LOCALES'),
    internalPaths: readYamlSpaceSeparatedList(deployWorkflowText, 'INTERNAL_PATHS')
  };
}

function hasNoindexDirective(html) {
  const head = String(html || '').split(/<\/head\s*>/i, 1)[0];
  return /<meta\b(?=[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'])(?=[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b)[^>]*>/i.test(head);
}

function isIndexablePublicHtml(relativePath, html, scope) {
  const normalized = String(relativePath || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  if (!normalized.toLowerCase().endsWith('.html')) return false;

  const parts = normalized.split('/');
  if (scope && scope.excludedLocales && scope.excludedLocales.has(parts[0])) return false;

  const internalPaths = scope && scope.internalPaths ? scope.internalPaths : new Set();
  for (const internalPath of internalPaths) {
    if (normalized === internalPath || normalized.startsWith(internalPath + '/')) return false;
  }

  return !hasNoindexDirective(html);
}

module.exports = {
  readYamlSpaceSeparatedList,
  createPublicationScope,
  hasNoindexDirective,
  isIndexablePublicHtml
};
