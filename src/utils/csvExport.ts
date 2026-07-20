/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Utility function to export table data to Excel-friendly UTF-8 CSV with Persian support (BOM).
 */
export function exportToCSV(
  data: any[],
  columns: { header: string; key: string; format?: (row: any) => string }[],
  fileName: string
) {
  // UTF-8 BOM (\ufeff) is required for Microsoft Excel to correctly open Persian/Farsi UTF-8 encoded CSVs
  let csvContent = "\ufeff";

  // Generate headers row
  const headers = columns.map(col => `"${col.header.replace(/"/g, '""')}"`).join(',');
  csvContent += headers + '\n';

  // Generate data rows
  data.forEach(row => {
    const line = columns.map(col => {
      let formatted = '';
      if (col.format) {
        formatted = col.format(row);
      } else {
        const val = row[col.key];
        formatted = val !== undefined && val !== null ? String(val) : '';
      }
      const escaped = formatted.replace(/"/g, '""');
      return `"${escaped}"`;
    }).join(',');
    csvContent += line + '\n';
  });

  // Download trigger in browser
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${fileName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
