import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { Table as ShadcnTable, TableCell, TableHead, TableRow } from '@/components/shadcn/table';

export function Table(props: HTMLAttributes<HTMLTableElement>): React.JSX.Element {
  return <ShadcnTable {...props} />;
}

export function Th(props: ThHTMLAttributes<HTMLTableCellElement>): React.JSX.Element {
  return <TableHead scope="col" {...props} />;
}

export function Td(props: TdHTMLAttributes<HTMLTableCellElement>): React.JSX.Element {
  return <TableCell {...props} />;
}

export function Tr(props: HTMLAttributes<HTMLTableRowElement>): React.JSX.Element {
  return <TableRow {...props} />;
}
