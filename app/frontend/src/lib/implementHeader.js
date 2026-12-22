export const headerLayout = (actions) => ({ row: [...actions.filter((a) => a !== 'More'), ...actions.filter((a) => a === 'More')], position: 'under-name', scoreBox: false, scoreInline: true });
