// REQ-646: the one Unity Catalog icon set (as in Catalog Explorer): catalog = book, schema = database, table = grid, view = view.
// Every screen that draws a catalog, schema, table or view imports this; never its own lucide icon.
import { Book, Database, Table, View } from 'lucide-react';

const ICONS = { catalog: Book, schema: Database, table: Table, view: View };

export default function UcIcon({ kind, size = 16, className }) {
  const k = String(kind || 'table').toLowerCase();
  const Icon = ICONS[k] || Table;
  return <Icon size={size} aria-hidden data-uc-icon={k} className={className} />;
}
