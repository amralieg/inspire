export const DEFAULT_GENERATE = 'use cases,PDF Catalog,Excel Catalog';
export const OUTPUT_CHOICES = [{ id: 'PDF Catalog', label: 'Strategy PDF' }, { id: 'Excel Catalog', label: 'Use case Excel' }];

const parts = (value) => String(value ?? '').split(',').map((p) => p.trim()).filter(Boolean);

export const outputTicked = (value, id) => parts(value).includes(id);

export const toggleOutput = (value, id, on) => {
  const kept = parts(value).filter((p) => p !== id);
  return (on ? [...kept, id] : kept).join(',');
};
