"use client";

import { useState } from "react";
import { Printer, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  downloadExcelFile,
  type ExcelSheetData,
} from "@/lib/export-excel-client";

export function PrintButton({
  label = "Print / PDF",
  excel,
}: {
  label?: string;
  excel?: {
    filename: string;
    sheets: ExcelSheetData[];
  };
}) {
  const [exporting, setExporting] = useState(false);

  async function handleExcel() {
    if (!excel) return;
    setExporting(true);
    try {
      await downloadExcelFile(excel.filename, excel.sheets);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="no-print inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        className="gap-2"
        onClick={() => window.print()}
      >
        <Printer className="h-4 w-4" />
        {label}
      </Button>
      {excel && (
        <Button
          type="button"
          variant="secondary"
          className="gap-2"
          disabled={exporting}
          onClick={handleExcel}
        >
          <FileSpreadsheet className="h-4 w-4" />
          {exporting ? "Exporting..." : "Excel (.xlsx)"}
        </Button>
      )}
    </div>
  );
}
