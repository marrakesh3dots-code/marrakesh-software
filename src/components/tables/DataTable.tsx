import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Meta } from '@/services/api';
import { cx } from '@/utils/format';
import { Button, ErrorState, SkeletonList } from '../ui/basics';

export type Col<T> = { key: string; header: string; cell: (r: T) => ReactNode; right?: boolean; sort?: string; /** On phones: the card heading, its corner, a labelled row, or nothing. */ mobile?: 'title' | 'corner' | 'hide'; className?: string };
type Props<T> = {
  rows?: T[]; cols: Col<T>[]; loading?: boolean; error?: Error | null; retry?: () => void; empty: ReactNode; meta?: Meta; onPage?: (p: number) => void;
  onRow?: (r: T) => void; sort?: string; order?: string; onSort?: (k: string) => void; actions?: (r: T) => ReactNode; rowKey?: (r: T, i: number) => string;
};
/** A real table from tablet up, and cards on phones. */
export function DataTable<T extends Record<string, any>>({ rows, cols, loading, error, retry, empty, meta, onPage, onRow, sort, order, onSort, actions, rowKey = (r, i) => r._id ?? String(i) }: Props<T>) {
  if (error && !rows) return <div className="card"><ErrorState error={error} retry={retry} /></div>;
  if (loading && !rows) return <div className="card"><SkeletonList /></div>;
  if (!rows?.length) return <div className="card">{empty}</div>;
  const title = cols.find((c) => c.mobile === 'title') ?? cols[0];
  const corner = cols.find((c) => c.mobile === 'corner');
  const rest = cols.filter((c) => c !== title && c !== corner && c.mobile !== 'hide');
  return (
    <div className={cx('transition-opacity', loading && 'opacity-60')}>
      <div className="card relative hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead><tr className="border-b border-line bg-ivory/70">{cols.map((c) => <th key={c.key} scope="col" aria-sort={c.sort && sort === c.sort ? (order === 'asc' ? 'ascending' : 'descending') : undefined} className={cx('px-4 py-2.5 text-xs font-bold whitespace-nowrap text-muted', c.right && 'text-right')}>{c.sort && onSort ? <button type="button" onClick={() => onSort(c.sort!)} className="-my-2 inline-flex min-h-10 items-center gap-1 hover:text-ink">{c.header}{sort === c.sort && (order === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}</button> : c.header}</th>)}{actions && <th className="w-12"><span className="sr-only">Actions</span></th>}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={rowKey(r, i)} tabIndex={onRow ? 0 : undefined} onClick={onRow ? () => onRow(r) : undefined} onKeyDown={onRow ? (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRow(r); } : undefined} className={cx('border-b border-line last:border-0', onRow && 'cursor-pointer transition-colors hover:bg-[#fafaf6] focus-visible:-outline-offset-2')}>
              {cols.map((c) => <td key={c.key} className={cx('px-4 py-3 align-middle', c.right && 'num text-right', c.className)}>{c.cell(r)}</td>)}{actions && <td className="pr-2 text-right" onClick={(e) => e.stopPropagation()}>{actions(r)}</td>}
            </tr>))}</tbody>
        </table>
      </div>
      <ul className="space-y-2.5 md:hidden">{rows.map((r, i) => (
        <li key={rowKey(r, i)} className="card relative">
          <div className={cx('p-4', actions && 'pr-14')} {...(onRow ? { role: 'button', tabIndex: 0, onClick: () => onRow(r), onKeyDown: (e: any) => { if (e.key === 'Enter') onRow(r); } } : {})}>
            <div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1">{title.cell(r)}</div>{corner && <div className="shrink-0 text-right">{corner.cell(r)}</div>}</div>
            {rest.length > 0 && <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3">{rest.map((c) => <div key={c.key} className="min-w-0"><dt className="text-xs text-muted">{c.header}</dt><dd className="num truncate text-[13px] font-medium">{c.cell(r)}</dd></div>)}</dl>}
          </div>
          {actions && <div className="absolute top-2 right-1.5">{actions(r)}</div>}
        </li>))}</ul>
      {meta && onPage && <Pager meta={meta} onPage={onPage} />}
    </div>
  );
}
export const Pager = ({ meta, onPage }: { meta: Meta; onPage: (p: number) => void }) => (meta.total <= meta.limit ? (meta.total > 5 ? <p className="mt-3 text-[13px] text-muted">{meta.total} records</p> : null) : (
  <nav aria-label="Pages" className="no-print mt-4 flex items-center justify-between gap-3"><p className="text-[13px] text-muted">{(meta.page - 1) * meta.limit + 1}–{Math.min(meta.total, meta.page * meta.limit)} of {meta.total}</p><div className="flex gap-2"><Button size="sm" variant="secondary" icon={ChevronLeft} disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Next<ChevronRight className="size-4" /></Button></div></nav>
));
