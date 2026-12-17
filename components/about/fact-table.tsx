import type { ReactNode } from "react";

/**
 * A two-column table that becomes a stacked list on a phone. The roles are written out because `display: block`
 * takes a table's meaning away from screen readers in some browsers.
 */
export function FactTable({ label, head, rows, testId }: { label: string; head: [string, string]; rows: { id: string; title: ReactNode; body: ReactNode }[]; testId: string }) {
  return (
    <table role="table" aria-label={label} className="mt-5 block w-full border-b-2 border-input text-left sm:table" data-testid={testId}>
      <thead role="rowgroup" className="max-sm:sr-only max-sm:block">
        <tr role="row">
          {head.map((text, i) => (
            <th key={text} role="columnheader" scope="col" className={`py-2 align-bottom font-bold ${i ? "" : "w-2/5 pr-8"}`}>{text}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block sm:table-row-group">
        {rows.map((row) => (
          <tr key={row.id} role="row" className="block border-t-2 border-input py-4 sm:table-row sm:py-0">
            <th role="rowheader" scope="row" className="block font-semibold wrap-anywhere sm:table-cell sm:py-4 sm:pr-8 sm:align-top">{row.title}</th>
            <td role="cell" className="mt-1 block sm:mt-0 sm:table-cell sm:py-4 sm:align-top">{row.body}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
