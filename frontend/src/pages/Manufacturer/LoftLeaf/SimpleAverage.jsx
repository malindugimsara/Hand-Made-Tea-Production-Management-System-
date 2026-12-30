import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { RefreshCw, Calendar, Table as TableIcon, LayoutList, LayoutGrid, FileSpreadsheet, FileDown, Download, ChevronDown } from "lucide-react";
import * as XLSX from "xlsx-js-style";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export default function SimpleAverage() {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
  const currentUsername = localStorage.getItem("username") || "Unknown User";
  const userRole = localStorage.getItem("userRole");

  const getCurrentMonth = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [viewMode, setViewMode] = useState("simplified");
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const routeOptions = [
    "c1 - MATHTHAKA",
    "c2 - walallawita",
    "c3 - pelawaththa",
    "c4 - polgampala",
    "c5 - manampita",
    "c7 - ganegoda",
    "c8 - thundola",
    "fa - factory",
    "e - estate tea",
  ];

  useEffect(() => {
    fetchRecords();
  }, [selectedMonth]);

  useEffect(() => {
    setShowDownloadMenu(false);
  }, [viewMode, selectedMonth]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/factory-loft-leaf/report?month=${selectedMonth}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch records.");

      const result = await response.json();
      setRecords(result.data || []);
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Could not load records.");
    } finally {
      setLoading(false);
    }
  };

  // --- MATRIX GENERATION LOGIC ---
  const [yearStr, monthStr] = selectedMonth.split("-");
  const daysInMonth = new Date(yearStr, monthStr, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const matrixData = {};
  routeOptions.forEach((r) => {
    const routeKey = r.split(" - ")[0].toLowerCase();
    matrixData[routeKey] = { fullName: r.toUpperCase() };
    daysArray.forEach((day) => {
      matrixData[routeKey][day] = {
        bestPercentage: null,
        belowBestPercentage: null,
        poorPercentage: null
      };
    });
  });

  records.forEach((r) => {
    // Skip records that don't have a date or factorySample data
    if (!r.date || !r.factorySample || !r.factorySample.isEntered) return;

    const recordRouteKey = (r.route || "").split(" - ")[0].toLowerCase();
    const day = parseInt(r.date.split("-")[2], 10);

    if (matrixData[recordRouteKey] && matrixData[recordRouteKey][day]) {
      matrixData[recordRouteKey][day].bestPercentage = Number(r.factorySample.bestPct) || 0;
      matrixData[recordRouteKey][day].belowBestPercentage = Number(r.factorySample.belowBestPct) || 0;
      matrixData[recordRouteKey][day].poorPercentage = Number(r.factorySample.poorPct) || 0;
    }
  });

  // --- HIGHLIGHT CONDITION ---
  const isLowBestValue = (dataKey, val) => dataKey === "bestPercentage" && val !== null && val > 0 && val < 30;

  // --- PDF EXPORT (A4 LANDSCAPE, HTML2CANVAS) ---
  const generatePDF = async (mode = "simplified") => {
    setShowDownloadMenu(false);
    if (loading || !records.length) {
      toast.error("No data available to generate report!");
      return;
    }
    const toastId = toast.loading("Generating PDF Report...");
    let wrapper;
    try {
      const targetWidth = 1123;
      const source = document.getElementById(`average-pdf-${mode}`);
      if (!source) throw new Error("Print area not found.");
      wrapper = document.createElement("div");
      Object.assign(wrapper.style, {
        position: "absolute", left: "-10000px", top: "0", width: `${targetWidth}px`,
        backgroundColor: "#ffffff", margin: "0", padding: "0", pointerEvents: "none"
      });
      const clone = source.cloneNode(true);
      Object.assign(clone.style, { display: "block", width: `${targetWidth}px`, padding: "0", margin: "0", boxSizing: "border-box" });
      clone.querySelectorAll("[data-generated-time]").forEach(el => { el.textContent = new Date().toLocaleString("en-GB"); });
      wrapper.appendChild(clone);
      document.body.appendChild(wrapper);
      // Load the real company logo using the same method as WeightAverage.
      const logoResponse = await fetch(`${import.meta.env.BASE_URL || "/"}logo.png`);
      if (!logoResponse.ok) throw new Error("Company logo could not be loaded.");
      const logoBlob = await logoResponse.blob();
      const logoDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(logoBlob);
      });
      await Promise.all(Array.from(clone.querySelectorAll("[data-company-logo]")).map(async img => {
        img.src = logoDataUrl;
        await img.decode();
      }));
      if (document.fonts?.ready) await document.fonts.ready;
      const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 5 * 0.75;
      const availableWidth = pageWidth - 2 * margin;
      const availableHeight = pageHeight - 2 * margin - 20;
      const sections = Array.from(clone.querySelectorAll("[data-pdf-page]"));
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const canvas = await html2canvas(section, {
          scale: 3, useCORS: true, backgroundColor: "#ffffff", logging: false,
          windowWidth: targetWidth, windowHeight: 794
        });

        currentY = doc.lastAutoTable.finalY + 30;
      };

      drawPdfTable("1. BEST TEA AVERAGE %", "bestPercentage", [27, 106, 49]);
      drawPdfTable("2. BELOW BEST TEA AVERAGE %", "belowBestPercentage", [217, 119, 6]);
      drawPdfTable("3. POOR TEA AVERAGE %", "poorPercentage", [220, 38, 38]);

      const totalPages = doc.internal.getNumberOfPages();

      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);
        const footerY = pageHeight - 45;

        doc.setDrawColor(220, 220, 220);
        doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10);

        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.setFont("helvetica", "normal");
        doc.text("Generated By:", margin, footerY);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text(`${currentUsername}`, margin, footerY + 15);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 100, 100);
        doc.text(`Page ${page} of ${totalPages}`, pageWidth - margin, footerY + 15, { align: "right" });
      }
      pdf.save(`Sheet2_Simple_Averages_${mode === "detailed" ? "Detailed_" : ""}${selectedMonth}.pdf`);
      toast.success("PDF downloaded successfully!", { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate PDF.", { id: toastId });
    } finally {
      wrapper?.remove();
    }
  };

  // --- HIDDEN HTML REPORT ---
  const renderPDF = (mode) => {
    const detailed = mode === "detailed";
    const groups = [
      ["1. BEST TEA AVERAGE %", "bestPercentage", "#1B6A31"],
      ["2. BELOW BEST TEA AVERAGE %", "belowBestPercentage", "#D97706"],
      ["3. POOR TEA AVERAGE %", "poorPercentage", "#DC2626"]
    ];
    const cell = {
      border: "1px solid #c7c7c7", padding: detailed ? "7px 2px" : "8px 10px",
      textAlign: "center", verticalAlign: "middle", lineHeight: "1.3",
      color: "#404040", overflowWrap: "normal", fontWeight: 400
    };
    const headerCell = {
      ...cell, backgroundColor: "inherit", color: "#ffffff", fontWeight: 700,
      border: "1px solid transparent", padding: detailed ? "8px 2px" : "9px 10px"
    };
    return (
      <div id={`average-pdf-${mode}`} style={{ display: "none", width: "1123px", background: "#ffffff", color: "#000000", fontFamily: "Arial, sans-serif" }}>
        {groups.map(([title, dataKey, color]) => (
          <div key={dataKey} data-pdf-page style={{ background: "#ffffff", padding: "5px", boxSizing: "border-box", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "18px", borderBottom: "1px solid #d1d5db", paddingBottom: "10px", marginBottom: "15px" }}>
              <img data-company-logo alt="Athukorala Group logo" style={{ width: "86px", height: "86px", objectFit: "contain", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "24px", fontWeight: "bold", color: "#1B6A31", lineHeight: "1.2" }}>ATHUKORALA GROUP (PVT) LTD</div>
                <div style={{ fontSize: "18px", fontWeight: "bold", color: "#282828", marginTop: "4px" }}>Sheet 2: Simple Averages {detailed ? "Detailed Report" : "Summary"}</div>
                <div style={{ fontSize: "13px", color: "#4b5563", marginTop: "4px" }}>Reporting Month: {selectedMonth} (Factory Samples Only)</div>
              </div>
              <div style={{ fontSize: "11px", color: "#4b5563" }}>Generated: <span data-generated-time /></div>
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: "bold", color, margin: "0 0 12px" }}>{title}</h3>
            <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: detailed ? "11px" : "15px" }}>
              <colgroup>
                <col style={{ width: detailed ? "16%" : "30%" }} />
                {detailed && daysArray.map(day => <col key={day} style={{ width: `${62 / daysArray.length}%` }} />)}
                <col style={{ width: detailed ? "7%" : "25%" }} />
                <col style={{ width: detailed ? "7%" : "20%" }} />
                <col style={{ width: detailed ? "8%" : "25%" }} />
              </colgroup>
              <thead style={{ backgroundColor: color, color: "#ffffff" }}>
                <tr>{["Route", ...(detailed ? daysArray : []), "Active Days", "Sum of %", "Simple Average %"].map((label, i) => <th key={i} style={headerCell}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {Object.entries(matrixData).map(([routeKey, data]) => {
                  const values = daysArray.map(day => data[day][dataKey]);
                  const active = values.filter(value => value !== null && value > 0);
                  const sum = active.reduce((total, value) => total + value, 0);
                  const average = active.length ? sum / active.length : 0;
                  const lowAverage = isLowBestValue(dataKey, average);
                  return (
                    <tr key={routeKey} style={{ backgroundColor: "#ffffff" }}>
                      <td style={{ ...cell, textAlign: "left", fontWeight: "bold" }}>{data.fullName}</td>
                      {detailed && values.map((value, i) => <td key={i} style={{ ...cell, ...(isLowBestValue(dataKey, value) ? { backgroundColor: "#FECACA", color: "#B91C1C", fontWeight: "bold" } : {}) }}>{value !== null && value > 0 ? Math.round(value) : "-"}</td>)}
                      <td style={cell}>{active.length || "-"}</td>
                      <td style={cell}>{sum > 0 ? sum.toFixed(2) : "-"}</td>
                      <td style={{ ...cell, fontWeight: "bold", ...(lowAverage ? { backgroundColor: "#DC2626", color: "#ffffff" } : {}) }}>{active.length ? `${average.toFixed(2)}%` : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ marginTop: "18px", fontSize: "12px", color: "#4b5563" }}>Generated By: <strong>{currentUsername} ({userRole || "User"})</strong></div>
          </div>
        ))}
      </div>
    );
  };

  // --- EXCEL EXPORT LOGIC ---
  const exportToExcel = () => {
    setShowDownloadMenu(false);

    if (Object.keys(matrixData).length === 0) { toast.error("No data to export!"); return; }

    const toastId = toast.loading("Generating Excel file with Formulas...");
    try {
      const wb = XLSX.utils.book_new();

      const createSheetData = (dataKey, sheetTitle, themeColor) => {
        const aoa = [];
        const titleStyle = { font: { bold: true, sz: 16, color: { rgb: themeColor } } };
        const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: themeColor } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };
        const cellStyle = { alignment: { horizontal: "center", vertical: "center" }, border: { bottom: { style: "thin", color: { rgb: "E5E7EB" } }, right: { style: "thin", color: { rgb: "E5E7EB" } }, left: { style: "thin", color: { rgb: "E5E7EB" } } } };
        const boldCell = { ...cellStyle, font: { bold: true } };
        const summaryCell = { ...cellStyle, font: { bold: true }, fill: { fgColor: { rgb: "F3F4F6" } } };

        const lowValueStyle = { ...cellStyle, font: { bold: true, color: { rgb: "B91C1C" } }, fill: { patternType: "solid", fgColor: { rgb: "FECACA" } } };

        aoa.push([{ v: sheetTitle, s: titleStyle }]);
        aoa.push([{ v: "Data calculated using Factory Samples Only", s: { font: { italic: true, color: { rgb: "6B7280" } } } }]);
        aoa.push([]);

        const header = [{ v: "Route", s: headerStyle }];
        daysArray.forEach(d => { header.push({ v: `Date ${d}`, s: headerStyle }); });
        header.push({ v: "Active Days", s: headerStyle }, { v: "Row Sum %", s: headerStyle }, { v: "Simple Avg %", s: headerStyle });
        aoa.push(header);

        // Utility to convert number to Excel Column Letter
        const numToCol = (n) => {
          let ordA = 'A'.charCodeAt(0);
          let ordZ = 'Z'.charCodeAt(0);
          let len = ordZ - ordA + 1;
          let s = "";
          while (n >= 0) {
            s = String.fromCharCode(n % len + ordA) + s;
            n = Math.floor(n / len) - 1;
          }
          return s;
        };

        let currentRow = 5;

        Object.keys(matrixData).forEach(routeKey => {
          const data = matrixData[routeKey];
          const row = [{ v: data.fullName, s: boldCell }];

          let rowSum = 0;
          let activeDays = 0;

          daysArray.forEach((day) => {
            const val = data[day][dataKey];

            if (val !== null && val > 0) {
              rowSum += val;
              activeDays++;
            }

            row.push(
              val !== null && val > 0
                ? { v: val, t: 'n', s: { ...(isLowBestValue(dataKey, val) ? lowValueStyle : cellStyle), numFmt: "0" } }
                : { v: "", s: cellStyle }
            );
          });

          const rowAverage = activeDays > 0 ? rowSum / activeDays : 0;
          const isLowAverage = isLowBestValue(dataKey, rowAverage);

          // Formulas for Summaries
          const firstDataCol = numToCol(1);
          const lastDataCol = numToCol(daysArray.length);
          const dataRange = `${firstDataCol}${currentRow}:${lastDataCol}${currentRow}`;

          const sumColLetter = numToCol(daysArray.length + 2);
          const activeDaysColLetter = numToCol(daysArray.length + 1);

          row.push(
            // Formula for Active Days
            { f: `COUNTIF(${dataRange}, ">0")`, v: activeDays, t: "n", s: summaryCell },

            // Formula for Row Sum %
            { f: `SUM(${dataRange})`, v: rowSum, t: "n", s: { ...summaryCell, numFmt: "0.00" } },

            // Formula for Simple Avg %
            {
              f: `IF(${activeDaysColLetter}${currentRow}>0, (${sumColLetter}${currentRow}/${activeDaysColLetter}${currentRow})/100, 0)`,
              v: rowAverage / 100,
              t: "n",
              s: { ...summaryCell, numFmt: "0.00%", font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { patternType: "solid", fgColor: { rgb: isLowAverage ? "DC2626" : themeColor } } }
            }
          );

          aoa.push(row);
          currentRow++;
        });

        const ws = XLSX.utils.aoa_to_sheet(aoa);

        const colWidths = [{ wch: 18 }];
        daysArray.forEach(() => colWidths.push({ wch: 7 }));
        colWidths.push({ wch: 12 }, { wch: 12 }, { wch: 14 });
        ws['!cols'] = colWidths;

        return ws;
      };

      XLSX.utils.book_append_sheet(wb, createSheetData("bestPercentage", `BEST TEA AVG - ${selectedMonth}`, "1B6A31"), "Best Tea");
      XLSX.utils.book_append_sheet(wb, createSheetData("belowBestPercentage", `BELOW BEST AVG - ${selectedMonth}`, "D97706"), "Below Best");
      XLSX.utils.book_append_sheet(wb, createSheetData("poorPercentage", `POOR TEA AVG - ${selectedMonth}`, "DC2626"), "Poor Tea");

      XLSX.writeFile(wb, `Sheet2_Simple_Averages_${selectedMonth}.xlsx`);
      toast.success("Excel file downloaded!", { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate Excel file.", { id: toastId });
    }
  };

  const renderTable = (title, dataKey, theme) => {
    return (
      <div className="mb-10 bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-gray-200 dark:border-zinc-800 w-full overflow-hidden">
        <div className={`px-4 py-3 border-b ${theme.headerBorder} ${theme.headerBg}`}>
          <h3 className={`font-black text-lg ${theme.titleText}`}>{title}</h3>
        </div>

        <div className="overflow-x-auto custom-scrollbar w-full max-h-[60vh]">
          <table className="w-full text-xs text-center border-collapse min-w-max">
            <thead>
              <tr className="bg-gray-100 dark:bg-zinc-950 text-gray-600 dark:text-gray-300">
                <th className={`bg-gray-100 dark:bg-zinc-950 border-b border-r border-gray-300 dark:border-zinc-700 px-4 py-3 font-bold uppercase ${viewMode === "detailed" ? "sticky left-0 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]" : ""}`}>
                  Route
                </th>

                {viewMode === "detailed" && daysArray.map((day) => (
                  <th key={day} className={`border-b border-r border-gray-200 dark:border-zinc-700 py-3 font-black text-sm ${theme.cellText}`}>
                    {day}
                  </th>
                ))}

                <th className={`border-b border-l px-4 py-3 font-bold text-sm ${theme.subSummaryBg} ${theme.subSummaryBorder} ${viewMode === "detailed" ? "sticky right-[180px] z-20" : ""}`}>Active Days</th>
                <th className={`border-b border-l px-4 py-3 font-bold text-sm ${theme.subSummaryBg} ${theme.subSummaryBorder} ${viewMode === "detailed" ? "sticky right-[100px] z-20" : ""}`}>Row Sum %</th>
                <th className={`text-white border-b border-l px-4 py-3 font-black text-sm ${theme.finalAvgBg} ${theme.finalAvgBorder} ${viewMode === "detailed" ? "sticky right-0 z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]" : ""}`}>Row Average %</th>
              </tr>
            </thead>

            <tbody className="bg-white dark:bg-zinc-950">
              {Object.keys(matrixData).map((routeKey) => {
                const data = matrixData[routeKey];
                let rowSum = 0;
                let activeDaysCount = 0;

                daysArray.forEach((day) => {
                  const val = data[day][dataKey];
                  if (val !== null && val > 0) {
                    rowSum += val;
                    activeDaysCount++;
                  }
                });

                const rowAverage = activeDaysCount > 0 ? (rowSum / activeDaysCount) : 0;
                const isLowAverage = isLowBestValue(dataKey, rowAverage);

                return (
                  <tr key={routeKey} className={`hover:${theme.hoverBg} dark:hover:bg-zinc-900/50 transition-colors group`}>
                    <td className={`bg-white dark:bg-zinc-950 group-hover:${theme.hoverBg} dark:group-hover:bg-zinc-900/50 border-b border-r border-gray-200 dark:border-zinc-800 px-4 py-3 font-bold text-gray-800 dark:text-gray-200 text-left whitespace-nowrap ${viewMode === "detailed" ? "sticky left-0 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]" : ""}`}>
                      {data.fullName}
                    </td>

                    {viewMode === "detailed" && daysArray.map((day) => {
                      const val = data[day][dataKey];
                      const isLowBest = isLowBestValue(dataKey, val);

                      return (
                        <td key={`${routeKey}-${day}`} className={`border-b border-r border-gray-100 dark:border-zinc-800 px-2 py-3 ${isLowBest ? "bg-red-200 text-red-700 font-bold dark:bg-red-900/60 dark:text-red-300" : "text-gray-700 dark:text-gray-300 font-medium"}`}>
                          {val !== null && val > 0 ? Math.round(val) : "-"}
                        </td>
                      );
                    })}

                    <td className={`border-b border-l px-4 py-3 font-bold text-gray-600 dark:text-gray-400 ${theme.subSummaryBg} ${theme.subSummaryBorder} ${viewMode === "detailed" ? "sticky right-[180px] z-10" : ""}`}>
                      {activeDaysCount > 0 ? activeDaysCount : "-"}
                    </td>
                    <td className={`border-b border-l px-4 py-3 font-bold text-gray-800 dark:text-gray-200 ${theme.subSummaryBg} ${theme.subSummaryBorder} ${viewMode === "detailed" ? "sticky right-[100px] z-10" : ""}`}>
                      {rowSum > 0 ? rowSum.toFixed(2) : "-"}
                    </td>
                    <td className={`border-b border-l px-4 py-3 font-black text-white ${viewMode === "detailed" ? "text-sm" : "text-lg"} ${isLowAverage ? "bg-red-600 dark:bg-red-700 border-red-800" : `${theme.finalAvgBg} ${theme.finalAvgBorder}`} ${viewMode === "detailed" ? "sticky right-0 z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]" : ""}`}>
                      {activeDaysCount > 0 ? `${rowAverage.toFixed(2)}%` : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-8 max-w-[95vw] mx-auto font-sans relative min-h-screen">
      {/* --- HEADER --- */}
      <div className="mb-5 md:mb-8 flex flex-col gap-4 sm:gap-5 bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-gray-200 dark:border-zinc-800">

        {/* Title Part (Top) */}
        <div className="w-full text-center sm:text-left border-b border-gray-100 dark:border-zinc-800 pb-3 sm:pb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-blue-700 dark:text-blue-500 flex items-center justify-center sm:justify-start gap-2">
            <TableIcon size={24} /> Sheet 2: Simple Averages
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Calculation: Sum of Daily Percentages ÷ Number of Active Days (Factory Samples Only)
          </p>
        </div>

        {/* Controls Part (Below Title) */}
        <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">

          {/* VIEW MODE TOGGLE BUTTONS */}
          <div className="flex bg-gray-100 dark:bg-zinc-800/80 p-1 rounded-lg border border-gray-200 dark:border-zinc-700 shadow-sm w-full sm:w-auto sm:mr-auto">
            <button
              onClick={() => setViewMode("simplified")}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-md transition-colors ${viewMode === "simplified" ? "bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}
            >
              <LayoutList size={16} /> Simplified
            </button>
            <button
              onClick={() => setViewMode("detailed")}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-md transition-colors ${viewMode === "detailed" ? "bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}
            >
              <LayoutGrid size={16} /> Detailed
            </button>
          </div>

          {/* MONTH PICKER */}
          <div className="relative flex-1 sm:flex-none w-full sm:w-auto">
            <Calendar size={18} className="absolute left-3 top-3 text-blue-600 dark:text-blue-500" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-blue-200 dark:border-zinc-700 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500/50 outline-none bg-blue-50/30 dark:bg-zinc-800 text-blue-800 dark:text-blue-400 cursor-pointer transition-all shadow-inner"
            />
          </div>

          <div className="flex gap-2 sm:gap-3 w-full sm:w-auto h-10 sm:h-auto">

            {/* CONDITIONAL DOWNLOAD BUTTON */}
            {viewMode === "simplified" ? (
              <button
                onClick={() => generatePDF("simplified")}
                disabled={loading}
                className="p-2.5 px-3 sm:px-4 flex-1 sm:flex-none justify-center bg-green-600 hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-500 text-white rounded-lg transition-colors font-bold text-sm disabled:opacity-50 flex items-center gap-2 shadow-sm"
              >
                <FileDown size={18} /> <span className="font-bold text-xs sm:text-sm">Download PDF</span>
              </button>
            ) : (
              <div className="relative flex-1 sm:flex-none">
                <button
                  onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                  disabled={loading}
                  aria-expanded={showDownloadMenu}
                  className="w-full p-2.5 px-3 sm:px-4 justify-center bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-lg transition-colors font-bold text-sm disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  <Download size={18} />
                  <span className="font-bold text-xs sm:text-sm">Download</span>
                  <ChevronDown size={16} className={`transition-transform ${showDownloadMenu ? "rotate-180" : ""}`} />
                </button>

                {showDownloadMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowDownloadMenu(false)} />

                    <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-xl z-50 overflow-hidden">
                      <button
                        onClick={() => generatePDF("detailed")}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left"
                      >
                        <FileDown size={19} className="text-red-600 dark:text-red-400" />
                        Download PDF
                      </button>

                      <div className="border-t border-gray-100 dark:border-zinc-800" />

                      <button
                        onClick={exportToExcel}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-green-950/30 transition-colors text-left"
                      >
                        <FileSpreadsheet size={19} className="text-green-600 dark:text-green-400" />
                        Download Excel
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* REFRESH BUTTON */}
            <button
              onClick={fetchRecords}
              disabled={loading}
              className={`p-2.5 flex-1 sm:flex-none flex justify-center bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-600 dark:text-gray-300 rounded-lg transition-colors shadow-sm ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
              title="Refresh Data"
            >
              <RefreshCw size={18} className={loading ? "animate-spin text-blue-600 dark:text-blue-500" : "text-blue-600 dark:text-blue-500"} />
            </button>
          </div>

        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Calculating Averages...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {renderTable("1. BEST TEA AVERAGE %", "bestPercentage", {
            headerBg: "bg-green-100 dark:bg-green-950/50", headerBorder: "border-green-200 dark:border-green-800", titleText: "text-[#1B6A31] dark:text-green-500",
            subSummaryBg: "bg-green-50 dark:bg-green-950/40", subSummaryBorder: "border-green-200 dark:border-green-800/50",
            finalAvgBg: "bg-[#1B6A31] dark:bg-green-700", finalAvgBorder: "border-green-800", cellText: "text-green-700 dark:text-green-400", hoverBg: "bg-green-50"
          })}

          {renderTable("2. BELOW BEST AVERAGE %", "belowBestPercentage", {
            headerBg: "bg-orange-100 dark:bg-orange-950/50", headerBorder: "border-orange-200 dark:border-orange-800", titleText: "text-orange-700 dark:text-orange-500",
            subSummaryBg: "bg-orange-50 dark:bg-orange-950/40", subSummaryBorder: "border-orange-200 dark:border-orange-800/50",
            finalAvgBg: "bg-orange-500 dark:bg-orange-700", finalAvgBorder: "border-orange-600", cellText: "text-orange-700 dark:text-orange-400", hoverBg: "bg-orange-50"
          })}

          {renderTable("3. POOR TEA AVERAGE %", "poorPercentage", {
            headerBg: "bg-red-100 dark:bg-red-950/50", headerBorder: "border-red-200 dark:border-red-800", titleText: "text-red-700 dark:text-red-500",
            subSummaryBg: "bg-red-50 dark:bg-red-950/40", subSummaryBorder: "border-red-200 dark:border-red-800/50",
            finalAvgBg: "bg-red-600 dark:bg-red-700", finalAvgBorder: "border-red-800", cellText: "text-red-700 dark:text-red-400", hoverBg: "bg-red-50"
          })}
        </div>
      )}
      {renderPDF("simplified")}
      {renderPDF("detailed")}
    </div>
  );
}