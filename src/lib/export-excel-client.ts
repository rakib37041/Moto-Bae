import ExcelJS from "exceljs";

export interface ExcelSheetData {
  name: string;
  columns: string[];
  rows: (string | number)[][];
}

export async function downloadExcelFile(
  filename: string,
  sheets: ExcelSheetData[]
) {
  const wb = new ExcelJS.Workbook();

  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    ws.addRow(s.columns);
    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true };
    for (const r of s.rows) {
      ws.addRow(r);
    }
    ws.columns.forEach((col) => {
      col.width = 22;
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
