export const copyAction = ({ copyExists, schemaExists, canCreateSchema }) => {
  if (!schemaExists) return canCreateSchema ? 'create-schema-then-copy' : 'plain-message';
  return copyExists ? 'reuse-existing' : 'copy';
};
