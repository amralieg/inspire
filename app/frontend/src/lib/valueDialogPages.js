export const valueDialogPages = (kinds) => [{ id: 'filter' }, { id: 'kinds' }, ...kinds.map((k) => ({ id: `kind:${k}`, title: k, titleSize: 'xl' })), { id: 'story' }, { id: 'terms' }];
export const canAccept = (pageId, accepted) => pageId === 'terms' && !!accepted;
