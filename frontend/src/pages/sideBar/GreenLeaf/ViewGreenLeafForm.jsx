import React, { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  PlusCircle,
  Trash2,
  ListChecks,
  Save,
  X,
  CalendarClock,
  Zap,
  AlertCircle,
  Search,
  Sun,
  Moon,
  ChevronRight,
  MoreVertical,
  Leaf,
  Factory,
  Users,
  RefreshCw,
} from "lucide-react";
import { MdOutlineDeleteOutline, MdOutlineEdit } from "react-icons/md";
import PDFDownloader from "@/components/PDFDownloader";
import AIReportAnalyzer from "@/components/AIReportAnalyzer";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function GreenLeafForm() {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
  const navigation = useNavigate();

  // --- THEME STATE LOGIC ---
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    }
  }, []);

  const toggleTheme = () => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
    setIsDark(!isDark);
  };

  // --- CUSTOM ANIMATED DROPDOWN STATE ---
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recordToDelete, setRecordToDelete] = useState(null);

  // Format numeric values strictly to 2 decimal places (prevents IEEE 754 float artifacts)
  const formatFixed2 = (val) => {
    if (val === null || val === undefined || val === "" || val === "-") return "-";
    const num = Number(val);
    if (!Number.isFinite(num) || Math.abs(num) < 1e-9) return "-";
    return num.toFixed(2);
  };

  // Format counts/meter readings safely rounded to max 2 decimals without trailing zeros
  const formatClean2 = (val) => {
    if (val === null || val === undefined || val === "" || val === "-") return "-";
    const num = Number(val);
    if (!Number.isFinite(num)) return "-";
    return String(Number(num.toFixed(2)));
  };

  const userRole = localStorage.getItem("userRole") || "";
  const isViewer =
    userRole.toLowerCase() === "viewer" || userRole.toLowerCase() === "view";
  const isAdmin = userRole.toLowerCase() === "admin" || userRole.toLowerCase() === "developer";

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [teaType, setTeaType] = useState("All");
  const [dryerType, setDryerType] = useState("All");
  const [filterMonth, setFilterMonth] = useState("");

  useEffect(() => {
    fetchMergedRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchMergedRecords = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const authHeaders = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const [greenLeafRes, productionRes, labourRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/green-leaf`, { headers: authHeaders }),
        fetch(`${BACKEND_URL}/api/production`, { headers: authHeaders }),
        fetch(`${BACKEND_URL}/api/labour`, { headers: authHeaders }),
      ]);

      if (!greenLeafRes.ok || !productionRes.ok || !labourRes.ok) {
        throw new Error("Failed to fetch data. Check your login token.");
      }

      const greenLeafData = await greenLeafRes.json();
      const productionData = await productionRes.json();
      const labourData = await labourRes.json();

      const uniqueDates = Array.from(
        new Set([
          ...greenLeafData.map((g) => g.date?.substring(0, 10)),
          ...productionData.map((p) => p.date?.substring(0, 10)),
          ...labourData.map((l) => l.date?.substring(0, 10)),
        ]),
      ).filter(Boolean);

      const mergedData = [];

      uniqueDates.forEach((dateStr) => {
        const glsForDate = greenLeafData.filter(
          (g) => g.date?.substring(0, 10) === dateStr,
        );
        const prodsForDate = productionData.filter(
          (p) => p.date?.substring(0, 10) === dateStr,
        );
        const labsForDate = labourData.filter(
          (l) => l.date?.substring(0, 10) === dateStr,
        );

        const maxCount = Math.max(
          glsForDate.length,
          prodsForDate.length,
          labsForDate.length,
        );

        for (let i = 0; i < maxCount; i++) {
          const gl = glsForDate[i] || null;
          const prod = prodsForDate[i] || null;
          const lab = labsForDate[i] || null;

          const hasUpdater = (item) =>
            item && item.updatedBy && item.updatedBy.trim() !== "";

          const isGlEdited = hasUpdater(gl);
          const isLabEdited = hasUpdater(lab);
          const isProdEdited = hasUpdater(prod);

          const isEdited = isGlEdited || isLabEdited || isProdEdited;

          let lastUpdatedDate = "";
          let editedBy = "";

          if (isEdited) {
            const times = [];
            if (isGlEdited)
              times.push({
                time: new Date(gl.updatedAt).getTime(),
                user: gl.updatedBy,
              });
            if (isLabEdited)
              times.push({
                time: new Date(lab.updatedAt).getTime(),
                user: lab.updatedBy,
              });
            if (isProdEdited)
              times.push({
                time: new Date(prod.updatedAt).getTime(),
                user: prod.updatedBy,
              });

            if (times.length > 0) {
              times.sort((a, b) => b.time - a.time);
              lastUpdatedDate = new Date(times[0].time)
                .toISOString()
                .split("T")[0];
              editedBy = times[0].user;
            }
          }

          let rType = "M/R";
          if (lab && lab.rollingType) {
            if (lab.rollingType === "Machine Rolling") rType = "M/R";
            else if (lab.rollingType === "Hand Rolling") rType = "H/R";
            else rType = lab.rollingType;
          } else if (!lab) {
            rType = "-";
          }

          mergedData.push({
            date: dateStr,
            isEdited,
            lastUpdatedDate,
            editedBy,
            greenLeafId: gl ? gl._id : null,
            productionId: prod ? prod._id : null,
            labourId: lab ? lab._id : null,
            totalWeight: gl ? gl.totalWeight : 0,
            selectedWeight: gl ? gl.selectedWeight : 0,
            returnedWeight: gl ? gl.returnedWeight : 0,
            teaType: prod ? prod.teaType || "-" : "-",
            selectedTeaWeight: prod ? prod.selectedTeaWeight || 0 : 0,
            madeTeaWeight: prod ? prod.madeTeaWeight || 0 : 0,
            dryerName: prod?.dryerDetails?.dryerName || "-",
            meterStart: prod?.dryerDetails?.meterStart ?? "-",
            meterEnd: prod?.dryerDetails?.meterEnd ?? "-",
            units: prod?.dryerDetails?.units ?? 0,
            rollerPoints: prod?.dryerDetails?.rollerPoints ?? 0,
            dryerUpdatedDate:
              prod?.dryerDetails?.dryerName && prod?.updatedAt
                ? new Date(prod.updatedAt).toISOString().split("T")[0]
                : "-",
            workerCount: lab ? lab.workerCount : 0,
            rollingType: rType,
            rollingWorkerCount:
              lab && lab.rollingType === "Hand Rolling"
                ? lab.rollingWorkerCount
                : 0,
          });
        }
      });

      mergedData.sort((a, b) => new Date(b.date) - new Date(a.date));
      setRecords(mergedData);
    } catch (error) {
      console.error("Fetch Error:", error);
      toast.error(error.message || "Could not load data from server.");
    } finally {
      setLoading(false);
    }
  };

  const filteredRecords = records.filter((record) => {
    const recordMonth = record.date.slice(0, 7); // YYYY-MM
    const monthMatch = !filterMonth || recordMonth === filterMonth;
    const dateMatch =
      (!startDate || record.date >= startDate) &&
      (!endDate || record.date <= endDate);
    const typeMatch = teaType === "All" || record.teaType === teaType;
    const dryerMatch = dryerType === "All" || record.dryerName === dryerType;

    return monthMatch && dateMatch && typeMatch && dryerMatch;
  });

  const groupedRecordsByDate = filteredRecords.reduce((acc, record) => {
    if (!acc[record.date]) {
      acc[record.date] = [];
    }
    acc[record.date].push(record);
    return acc;
  }, {});

  const groupMap = {};
  filteredRecords.forEach((r) => {
    if (
      r.meterStart !== "-" &&
      r.meterEnd !== "-" &&
      r.meterStart !== "" &&
      r.meterEnd !== ""
    ) {
      const key = `${r.dryerName}_${r.meterStart}_${r.meterEnd}`;
      if (!groupMap[key]) {
        groupMap[key] = { count: 0, uiColor: "", pdfColor: [] };
      }
      groupMap[key].count += 1;
    }
  });

  // Calculate Grouped OutTurn % (By Date and Tea Type)
  const outTurnGroups = {};
  filteredRecords.forEach((r) => {
    if (r.teaType !== "-" && r.teaType !== "") {
      const key = `${r.date}_${r.teaType}`;
      if (!outTurnGroups[key]) {
        outTurnGroups[key] = { selectedSum: 0, madeTeaSum: 0 };
      }
      
      // BACKWARD COMPATIBILITY FALLBACK: 
      // If selectedTeaWeight is 0 (old data), fall back to the overall selectedWeight
      const weightToUse = Number(r.selectedTeaWeight) > 0 ? Number(r.selectedTeaWeight) : Number(r.selectedWeight);
      
      outTurnGroups[key].selectedSum += weightToUse || 0;
      outTurnGroups[key].madeTeaSum += Number(r.madeTeaWeight) || 0;
    }
  });

  // Highlight colors updated to gray for shared dryers
  const highlightColors = [
    { ui: "bg-gray-100 dark:bg-zinc-800/40", pdf: "#f3f4f6" },
  ];
  
  let colorIndex = 0;

  Object.keys(groupMap).forEach((key) => {
    if (groupMap[key].count > 1) {
      const colorObj = highlightColors[colorIndex % highlightColors.length];
      groupMap[key].uiColor = colorObj.ui;
      groupMap[key].pdfColor = colorObj.pdf;
      colorIndex++;
    }
  });

  const totalGL = filteredRecords.reduce((sum, r) => sum + (Number(r.totalWeight) || 0), 0);
  const totalSelectedGL = filteredRecords.reduce((sum, r) => sum + (Number(r.selectedWeight) || 0), 0);
  const totalReturnedGL = filteredRecords.reduce((sum, r) => sum + (Number(r.returnedWeight) || 0), 0);
  
  const totalSelectedTeaWeight = filteredRecords.reduce((sum, r) => sum + (Number(r.selectedTeaWeight) || 0), 0);
  
  const totalMadeTea = filteredRecords.reduce((sum, r) => sum + (Number(r.madeTeaWeight) || 0), 0);
  const totalSelectionLabour = filteredRecords.reduce((sum, r) => sum + (Number(r.workerCount) || 0), 0);
  const totalHandRollingLabour = filteredRecords.reduce((sum, r) => sum + (Number(r.rollingWorkerCount) || 0), 0);

  // Calculate Total Out Turn % for Footer using new selectedTeaWeight
  let totalOutTurnDisplay = "-";
  if (totalSelectedTeaWeight > 0 && totalMadeTea > 0) {
    totalOutTurnDisplay = ((totalMadeTea / totalSelectedTeaWeight) * 100).toFixed(2) + "%";
  }

  const totalUnits = filteredRecords.reduce((sum, r) => {
    if (
      r.meterStart !== "-" &&
      r.meterEnd !== "-" &&
      r.meterStart !== "" &&
      r.meterEnd !== ""
    ) {
      const key = `${r.dryerName}_${r.meterStart}_${r.meterEnd}`;
      const count = groupMap[key]?.count || 1;
      return sum + (Number(r.units) || 0) / count;
    }
    return sum + (Number(r.units) || 0);
  }, 0);

  const totalRollerPoints = filteredRecords.reduce((sum, r) => {
    if (
      r.meterStart !== "-" &&
      r.meterEnd !== "-" &&
      r.meterStart !== "" &&
      r.meterEnd !== ""
    ) {
      const key = `${r.dryerName}_${r.meterStart}_${r.meterEnd}`;
      const count = groupMap[key]?.count || 1;
      return sum + (Number(r.rollerPoints) || 0) / count;
    }
    return sum + (Number(r.rollerPoints) || 0);
  }, 0);

  const handleEditClick = (record) => {
    navigation("/edit-record", { state: { recordData: record } });
  };

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    const { greenLeafId, productionId, labourId } = recordToDelete;
    const toastId = toast.loading("Deleting record...");
    try {
      const token = localStorage.getItem("token");
      const authHeaders = { Authorization: `Bearer ${token}` };

      const promises = [];
      if (greenLeafId)
        promises.push(
          fetch(`${BACKEND_URL}/api/green-leaf/${greenLeafId}`, {
            method: "DELETE",
            headers: authHeaders,
          }),
        );
      if (productionId)
        promises.push(
          fetch(`${BACKEND_URL}/api/production/${productionId}`, {
            method: "DELETE",
            headers: authHeaders,
          }),
        );
      if (labourId)
        promises.push(
          fetch(`${BACKEND_URL}/api/labour/${labourId}`, {
            method: "DELETE",
            headers: authHeaders,
          }),
        );

      await Promise.all(promises);
      toast.success("Record deleted successfully!", { id: toastId });
      fetchMergedRecords();
    } catch (error) {
      console.error("Delete Error:", error);
      toast.error("Failed to delete record.", { id: toastId });
    } finally {
      setRecordToDelete(null);
    }
  };

  const getPdfData = () => {
    const dateRowSpans = {};
    filteredRecords.forEach((record) => {
      const d = record.date;
      dateRowSpans[d] = (dateRowSpans[d] || 0) + 1;
    });

    const seenDates = new Set();
    const seenPdfOutTurns = new Set();

    const tableRows = filteredRecords.map((record) => {
      let displayUnits = record.units;
      let displayRollerPoints = record.rollerPoints;
      let rowColor = null;

      if (
        record.meterStart !== "-" &&
        record.meterEnd !== "-" &&
        record.meterStart !== "" &&
        record.meterEnd !== ""
      ) {
        const key = `${record.dryerName}_${record.meterStart}_${record.meterEnd}`;
        const groupInfo = groupMap[key];
        if (groupInfo && groupInfo.count > 1) {
          displayUnits = Number(record.units) / groupInfo.count;
          displayRollerPoints = Number(record.rollerPoints) / groupInfo.count;
          rowColor = groupInfo.pdfColor;
        }
      }

      const pdfDryerName =
        record.dryerName !== "-"
          ? `${record.dryerName}\n(${record.dryerUpdatedDate})`
          : "-";

      let pdfDateCell = null;
      const dateKey = record.date;
      let dateText = record.isEdited
        ? `${record.date}\n(Edited: ${record.lastUpdatedDate} by ${record.editedBy})`
        : record.date;

      if (!seenDates.has(dateKey)) {
        pdfDateCell = {
          content: dateText,
          rowSpan: dateRowSpans[dateKey],
        };
        seenDates.add(dateKey);
      }

      const rollingText =
        record.rollingType === "H/R" && record.rollingWorkerCount > 0
          ? `H/R\n(${record.rollingWorkerCount} wkrs)`
          : record.rollingType;

      let outTurnDisplay = "-";
      if (record.teaType !== "-" && record.teaType !== "") {
        const key = `${record.date}_${record.teaType}`;

        if (!seenPdfOutTurns.has(key)) {
          const groupInfo = outTurnGroups[key];
          if (
            groupInfo &&
            groupInfo.selectedSum > 0 &&
            groupInfo.madeTeaSum > 0
          ) {
            outTurnDisplay =
              ((groupInfo.madeTeaSum / groupInfo.selectedSum) * 100).toFixed(
                2,
              ) + "%";
          }
          seenPdfOutTurns.add(key);
        } else {
          outTurnDisplay = ""; 
        }
      }

      const rowData = [
        formatFixed2(record.totalWeight),
        formatFixed2(record.selectedWeight),
        formatFixed2(record.returnedWeight),
        record.teaType,
        formatFixed2(record.selectedTeaWeight),
        formatFixed2(record.madeTeaWeight),
        outTurnDisplay,
        pdfDryerName,
        formatClean2(record.meterStart),
        formatClean2(record.meterEnd),
        formatFixed2(displayUnits),
        formatFixed2(displayRollerPoints),
        Number(record.workerCount) === 0 || record.workerCount === "-"
          ? "-"
          : formatClean2(record.workerCount),
        rollingText,
      ];

      if (pdfDateCell) {
        rowData.unshift(pdfDateCell);
      }

      return {
        data: rowData,
        fillColor: rowColor,
      };
    });

    tableRows.push({
      data: [
        "TOTAL",
        formatFixed2(totalGL),
        formatFixed2(totalSelectedGL),
        formatFixed2(totalReturnedGL),
        "-",
        formatFixed2(totalSelectedTeaWeight),
        formatFixed2(totalMadeTea),
        totalOutTurnDisplay,
        "-",
        "-",
        "-",
        formatFixed2(totalUnits),
        formatFixed2(totalRollerPoints),
        totalSelectionLabour === 0 ? "-" : formatClean2(totalSelectionLabour),
        totalHandRollingLabour === 0 ? "-" : formatClean2(totalHandRollingLabour),
      ],
      isFooter: true,
    });

    return tableRows;
  };

  const uniqueCode = `HT/DR/${new Date().toLocaleString("default", { month: "long" }).toUpperCase()}.${new Date().getFullYear()}`;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 transition-colors duration-300">
      <div className="p-3 sm:p-5 md:p-8 max-w-[1600px] mx-auto font-sans relative">
        {/* --- HEADER SECTION --- */}
        <div className="mb-5 md:mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1B6A31] dark:text-green-500 flex items-center gap-2">
              <Leaf className="w-6 h-6 sm:w-7 sm:h-7" /> Daily Production Log
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              Master overview of Green Leaf, Production, & Labour
            </p>
          </div>

          <div className="flex flex-row flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 w-full md:w-auto">
            <div className="flex-1 sm:flex-none min-w-[140px]">
              <PDFDownloader
                title="Daily Production Log"
                subtitle={`Filters Applied -> Date: ${startDate || "All"} to ${endDate || "All"} | Tea: ${teaType} | Dryer: ${dryerType}`}
                headers={[
                  "Date",
                  "Received GL",
                  "Selected GL",
                  "Return GL",
                  "Tea Type",
                  "Sel. Tea",
                  "Made Tea",
                  "Out Turn %",
                  "Dryer",
                  "Start",
                  "End",
                  "Units",
                  "Roller",
                  "Sel. Lab",
                  "Rolling",
                ]}
                data={getPdfData()}
                uniqueCode={uniqueCode}
                fileName={`Production_Log_${new Date().toISOString().split("T")[0]}.pdf`}
                orientation="landscape"
                disabled={loading || filteredRecords.length === 0}
              />
            </div>

            <AIReportAnalyzer
              reportTitle="Daily Production Log"
              sectionName="H/T Factory"
              disabled={loading || filteredRecords.length === 0}
              reportData={
                filteredRecords.length === 0
                  ? null
                  : {
                      recordCount: filteredRecords.length,
                      filters: {
                        month: filterMonth || "All",
                        startDate: startDate || "All",
                        endDate: endDate || "All",
                        teaType,
                        dryerType,
                      },
                      totals: {
                        totalGL: Number(totalGL.toFixed(2)),
                        totalSelectedGL: Number(totalSelectedGL.toFixed(2)),
                        totalReturnedGL: Number(totalReturnedGL.toFixed(2)),
                        totalSelectedTeaWeight: Number(totalSelectedTeaWeight.toFixed(2)),
                        totalMadeTea: Number(totalMadeTea.toFixed(2)),
                        outTurnPct:
                          totalSelectedTeaWeight > 0 && totalMadeTea > 0
                            ? Number(((totalMadeTea / totalSelectedTeaWeight) * 100).toFixed(2))
                            : 0,
                        totalUnits: Number(totalUnits.toFixed(2)),
                        totalRollerPoints: Number(totalRollerPoints.toFixed(2)),
                        totalSelectionLabour,
                        totalHandRollingLabour,
                      },
                      rows: filteredRecords.slice(0, 25).map((r) => ({
                        date: r.date,
                        teaType: r.teaType,
                        totalGL: Number(r.totalWeight) || 0,
                        selectedGL: Number(r.selectedWeight) || 0,
                        returnedGL: Number(r.returnedWeight) || 0,
                        madeTea: Number(r.madeTeaWeight) || 0,
                        dryer: r.dryerName,
                        units: Number(r.units) || 0,
                      })),
                    }
              }
            />

            <button
              onClick={fetchMergedRecords}
              disabled={loading}
              className={`flex-1 sm:flex-none justify-center px-3 sm:px-4 py-2 sm:py-2.5 bg-white dark:bg-zinc-800 text-[#1B6A31] dark:text-[#8CC63F] border border-[#8CC63F] rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all duration-300 ${loading ? "opacity-70 cursor-not-allowed" : "hover:bg-[#F8FAF8] dark:hover:bg-zinc-700"}`}
            >
              <RefreshCw
                className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${loading ? "animate-spin" : ""}`}
              />
              Sync Data
            </button>
          </div>
        </div>

        {/* --- FILTER SECTION --- */}
        <div className="mb-5 md:mb-6 grid grid-cols-1 min-[450px]:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 bg-white dark:bg-zinc-900 p-3 sm:p-4 rounded-xl border border-gray-300 dark:border-zinc-800 shadow-sm transition-colors duration-300">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
              MONTH
            </label>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="border border-gray-300 dark:border-zinc-700 rounded p-2 sm:p-2.5 text-xs sm:text-sm outline-none focus:border-[#8CC63F] bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors w-full"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
              FROM DATE
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-300 dark:border-zinc-700 rounded p-2 sm:p-2.5 text-xs sm:text-sm outline-none focus:border-[#8CC63F] bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors w-full"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
              TO DATE
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-300 dark:border-zinc-700 rounded p-2 sm:p-2.5 text-xs sm:text-sm outline-none focus:border-[#8CC63F] bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors w-full"
            />
          </div>
          <div className="flex flex-col gap-1.5 min-[450px]:col-span-2 lg:col-span-1">
            <label className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
              TEA TYPE
            </label>
            <select
              value={teaType}
              onChange={(e) => setTeaType(e.target.value)}
              className="border border-gray-300 dark:border-zinc-700 rounded p-2 sm:p-2.5 text-xs sm:text-sm outline-none focus:border-[#8CC63F] bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors w-full"
            >
              <option value="All">All Types</option>
              <option value="Purple Tea">Purple Tea</option>
              <option value="Pink Tea">Pink Tea</option>
              <option value="White Tea">White Tea</option>
              <option value="Silver Tips">Silver Tips</option>
              <option value="Silver Green">Silver Green</option>
              <option value="VitaGlow Tea">VitaGlow Tea</option>
              <option value="Slim Beauty">Slim Beauty</option>
              <option value="Golden Tips">Golden Tips</option>
              <option value="Flower">Flower</option>
              <option value="Chakra">Chakra</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 min-[450px]:col-span-2 lg:col-span-1">
            <label className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400">
              DRYER
            </label>
            <select
              value={dryerType}
              onChange={(e) => setDryerType(e.target.value)}
              className="border border-gray-300 dark:border-zinc-700 rounded p-2 sm:p-2.5 text-xs sm:text-sm outline-none focus:border-[#8CC63F] bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors w-full"
            >
              <option value="All">All Dryers</option>
              <option value="Dryer 1">Dryer 1</option>
              <option value="Dryer 2">Dryer 2</option>
            </select>
          </div>
        </div>

        {/* --- DATA TABLE SECTION --- */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-gray-200 dark:border-zinc-800 overflow-hidden self-start w-full max-w-full transition-colors duration-300">
          {loading ? (
            <div className="p-8 sm:p-12 text-center text-gray-500 dark:text-gray-400 flex flex-col items-center justify-center h-48 sm:h-64">
              <div className="w-6 sm:w-8 h-6 sm:h-8 border-4 border-[#8CC63F] dark:border-green-700 border-t-[#1B6A31] dark:border-t-green-400 rounded-full animate-spin mb-4"></div>
              <p className="text-xs sm:text-sm font-medium">
                Loading production records...
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-zinc-700 w-full">
              <table className="w-full text-xs sm:text-sm text-left border-collapse whitespace-nowrap min-w-[1000px] md:min-w-max">
                <thead>
                  <tr className="bg-gray-50 dark:bg-zinc-950/50 text-gray-500 dark:text-gray-400 uppercase text-[10px] sm:text-xs tracking-wider border-b border-gray-200 dark:border-zinc-800">
                    {/* Sticky Date Header */}
                    <th
                      rowSpan="2"
                      className="sticky left-0 z-20 bg-gray-50 dark:bg-zinc-950/95 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] px-3 sm:px-4 py-2 sm:py-3 font-semibold border-r border-gray-200 dark:border-zinc-800 align-bottom w-20 sm:w-24"
                    >
                      Date
                    </th>

                    <th
                      colSpan="3"
                      className="px-3 sm:px-4 py-2 font-bold text-[#1B6A31] dark:text-green-500 border-r border-gray-200 dark:border-zinc-800 bg-[#eef8f2] dark:bg-green-900/20 text-center uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <Leaf size={14} className="hidden sm:inline" /> Raw
                        Material
                      </div>
                    </th>
                    <th
                      colSpan="4"
                      className="px-3 sm:px-4 py-2 font-bold text-purple-700 dark:text-purple-400 border-r border-gray-200 dark:border-zinc-800 bg-[#f5f0ff] dark:bg-purple-900/20 text-center uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <Factory size={14} className="hidden sm:inline" />{" "}
                        Output
                      </div>
                    </th>
                    <th
                      colSpan="5"
                      className="px-3 sm:px-4 py-2 font-bold text-orange-700 dark:text-orange-400 border-r border-gray-200 dark:border-zinc-800 bg-[#fff5eb] dark:bg-orange-900/20 text-center uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <Zap size={14} className="hidden sm:inline" /> Machine
                        Usage
                      </div>
                    </th>
                    <th
                      colSpan="2"
                      className="px-3 sm:px-4 py-2 font-bold text-blue-700 dark:text-blue-400 border-r border-gray-200 dark:border-zinc-800 bg-[#f0f4ff] dark:bg-blue-900/30 text-center uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <Users size={14} className="hidden sm:inline" /> Labour
                        Info
                      </div>
                    </th>
                    {!isViewer && (
                      <th
                        rowSpan="2"
                        className="px-3 sm:px-4 py-2 sm:py-3 font-semibold align-bottom text-center w-20 sm:w-24 bg-gray-50 dark:bg-zinc-950/50"
                      >
                        Action
                      </th>
                    )}
                  </tr>
                  <tr className="bg-gray-50 dark:bg-zinc-950/50 text-gray-500 dark:text-gray-400 text-[10px] sm:text-[11px] border-b border-gray-200 dark:border-zinc-800 uppercase tracking-wider">
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#eef8f2]/50 dark:bg-green-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Received
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#eef8f2]/50 dark:bg-green-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Selected
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#eef8f2]/50 dark:bg-green-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Return
                    </th>

                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f5f0ff]/50 dark:bg-purple-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Type
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f5f0ff]/50 dark:bg-purple-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Sel. Tea
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f5f0ff]/50 dark:bg-purple-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Made (kg)
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f5f0ff]/50 dark:bg-purple-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      OutTurn %
                    </th>

                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#fff5eb]/50 dark:bg-orange-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Dryer
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#fff5eb]/50 dark:bg-orange-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Start
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#fff5eb]/50 dark:bg-orange-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      End
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#fff5eb]/50 dark:bg-orange-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Units
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#fff5eb]/50 dark:bg-orange-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Roller
                    </th>

                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f0f4ff]/50 dark:bg-blue-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Selection
                    </th>
                    <th className="px-2 sm:px-3 py-2 font-semibold bg-[#f0f4ff]/50 dark:bg-blue-900/10 text-center border-r border-gray-200 dark:border-zinc-800">
                      Rolling
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white dark:bg-zinc-950 text-gray-700 dark:text-gray-300">
                  {Object.keys(groupedRecordsByDate).length > 0 ? (
                    Object.entries(groupedRecordsByDate).map(
                      ([date, dayRecords]) => {
                        const isMulti = dayRecords.length > 1;
                        const totalRowSpan = dayRecords.length;
                        const paddingY = isMulti
                          ? "py-1 sm:py-1.5"
                          : "py-2 sm:py-3";

                        const seenTeaTypes = new Set();

                        return (
                          <React.Fragment key={date}>
                            {dayRecords.map((record, index) => {
                              const isLastDataRow =
                                index === dayRecords.length - 1;
                              const cellBottomBorder = isLastDataRow
                                ? "border-b border-gray-200 dark:border-zinc-800"
                                : "border-b-0";

                              let displayUnits = record.units;
                              let displayRollerPoints = record.rollerPoints;
                              let isSharedDryer = false;

                              if (
                                record.meterStart !== "-" &&
                                record.meterEnd !== "-" &&
                                record.meterStart !== "" &&
                                record.meterEnd !== ""
                              ) {
                                const key = `${record.dryerName}_${record.meterStart}_${record.meterEnd}`;
                                const groupInfo = groupMap[key];

                                if (groupInfo && groupInfo.count > 1) {
                                  isSharedDryer = true;
                                  displayUnits =
                                    Number(record.units) / groupInfo.count;
                                  displayRollerPoints =
                                    Number(record.rollerPoints) /
                                    groupInfo.count;
                                }
                              }

                              let outTurnDisplay = "-";
                              if (
                                record.teaType !== "-" &&
                                record.teaType !== ""
                              ) {
                                if (!seenTeaTypes.has(record.teaType)) {
                                  const key = `${record.date}_${record.teaType}`;
                                  const groupInfo = outTurnGroups[key];
                                  if (
                                    groupInfo &&
                                    groupInfo.selectedSum > 0 &&
                                    groupInfo.madeTeaSum > 0
                                  ) {
                                    outTurnDisplay =
                                      (
                                        (groupInfo.madeTeaSum /
                                          groupInfo.selectedSum) *
                                        100
                                      ).toFixed(2) + "%";
                                  }
                                  seenTeaTypes.add(record.teaType); 
                                } else {
                                  outTurnDisplay = ""; 
                                }
                              }

                              return (
                                <tr
                                  key={record.productionId || index}
                                  className={`transition-colors group ${
                                    isSharedDryer 
                                      ? "bg-gray-100 dark:bg-zinc-800/40 hover:bg-gray-200/70 dark:hover:bg-zinc-800/60"
                                      : "hover:bg-gray-50/50 dark:hover:bg-zinc-800/20"
                                  }`}
                                >
                                  {index === 0 && (
                                    /* Sticky Date Body */
                                    <td
                                      rowSpan={totalRowSpan}
                                      className="sticky left-0 z-10 bg-gray-50/90 dark:bg-zinc-900/90 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] px-3 sm:px-4 py-2 sm:py-3 border-r border-b border-gray-200 dark:border-zinc-800 align-top"
                                    >
                                      <div className="flex flex-col items-start gap-1 mt-1">
                                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                                          {record.date}
                                        </span>
                                        {record.isEdited && (
                                          <span className="text-[9px] bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/50 px-1.5 py-0.5 rounded font-bold w-max text-left leading-tight mt-1 hidden sm:block">
                                            Edited: {record.lastUpdatedDate}{" "}
                                            <br />
                                            {record.editedBy &&
                                              `by ${record.editedBy}`}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  )}

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="font-medium">
                                      {formatFixed2(record.totalWeight)}
                                    </div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div>
                                      {formatFixed2(record.selectedWeight) === "-" ? (
                                        "-"
                                      ) : (
                                        <span className="text-[#1B6A31] dark:text-[#8CC63F] font-bold text-[10px] sm:text-xs bg-[#eef8f2] dark:bg-[#8CC63F]/20 px-1.5 sm:px-2 py-0.5 rounded-full inline-block">
                                          {formatFixed2(record.selectedWeight)}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 text-gray-500 align-middle ${cellBottomBorder}`}
                                  >
                                    <div>
                                      {formatFixed2(record.returnedWeight)}
                                    </div>
                                  </td>

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div>
                                      {record.teaType !== "-" ? (
                                        <span className="text-purple-700 dark:text-purple-300 font-medium text-[10px] sm:text-xs bg-purple-50 dark:bg-purple-900/30 px-1.5 sm:px-2 py-0.5 rounded truncate max-w-[100px] inline-block">
                                          {record.teaType}
                                        </span>
                                      ) : (
                                        "-"
                                      )}
                                    </div>
                                  </td>

                                  {/* Added Cell for selectedTeaWeight */}
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="font-medium text-purple-700 dark:text-purple-400">
                                      {formatFixed2(record.selectedTeaWeight)}
                                    </div>
                                  </td>

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="font-bold">
                                      {formatFixed2(record.madeTeaWeight)}
                                    </div>
                                  </td>
                                  
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="font-bold text-purple-600 dark:text-purple-400">
                                      {outTurnDisplay}
                                    </div>
                                  </td>

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    {record.dryerName !== "-" ? (
                                      <div className="flex flex-col items-center">
                                        <span className="font-semibold leading-tight text-[10px] sm:text-sm">
                                          {record.dryerName}
                                        </span>
                                        <span className="text-[8px] sm:text-[9px] text-orange-600 dark:text-orange-400 px-1 py-0.5 rounded mt-0.5 font-bold truncate max-w-[80px] sm:max-w-none">
                                          {record.dryerUpdatedDate}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </td>

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 text-[10px] sm:text-xs align-middle ${cellBottomBorder}`}
                                  >
                                    <div>{formatClean2(record.meterStart)}</div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 text-[10px] sm:text-xs align-middle ${cellBottomBorder}`}
                                  >
                                    <div>{formatClean2(record.meterEnd)}</div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div>
                                      {formatFixed2(displayUnits) === "-" ? (
                                        "-"
                                      ) : (
                                        <span className="font-bold text-orange-600 dark:text-orange-400">
                                          {formatFixed2(displayUnits)}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div>
                                      {formatFixed2(displayRollerPoints) === "-" ? (
                                        "-"
                                      ) : (
                                        <span className="font-bold text-orange-600 dark:text-orange-400">
                                          {formatFixed2(displayRollerPoints)}
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="font-bold text-blue-700 dark:text-blue-400">
                                      {Number(record.workerCount) === 0
                                        ? "-"
                                        : formatClean2(record.workerCount)}
                                    </div>
                                  </td>
                                  <td
                                    className={`px-2 sm:px-3 ${paddingY} text-center border-r border-gray-200 dark:border-zinc-800 align-middle ${cellBottomBorder}`}
                                  >
                                    <div className="flex flex-col items-center gap-0.5">
                                      <span className="font-medium text-[10px] sm:text-sm text-blue-700 dark:text-blue-400">
                                        {record.rollingType}
                                      </span>
                                      {record.rollingWorkerCount > 0 && (
                                        <span className="text-[8px] sm:text-[9px] font-bold text-blue-600 bg-blue-50 px-1 sm:px-1.5 py-0.5 rounded whitespace-nowrap">
                                          {record.rollingWorkerCount} wkrs
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  {!isViewer && (
                                    <td
                                      className={`px-2 sm:px-3 ${paddingY} text-center align-middle bg-white dark:bg-zinc-950 ${cellBottomBorder}`}
                                    >
                                      <div className="flex items-center justify-center gap-1">
                                        <button
                                          onClick={() =>
                                            handleEditClick(record)
                                          }
                                          className="p-1 sm:p-1.5 text-gray-400 hover:text-[#1B6A31] transition-all"
                                        >
                                          <MdOutlineEdit className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                                        </button>
                                        {isAdmin && (
                                          <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                              <button
                                                onClick={() =>
                                                  setRecordToDelete(record)
                                                }
                                                className="p-1 sm:p-1.5 text-gray-400 hover:text-red-500 transition-all"
                                              >
                                                <MdOutlineDeleteOutline className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                                              </button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="bg-white dark:bg-zinc-900 rounded-2xl max-w-sm sm:max-w-md w-[90vw]">
                                              <AlertDialogHeader>
                                                <AlertDialogTitle className="text-lg sm:text-xl font-bold dark:text-white">
                                                  Delete Record
                                                </AlertDialogTitle>
                                                <AlertDialogDescription className="text-sm sm:text-base dark:text-gray-400">
                                                  Permanently delete data for{" "}
                                                  {record.date}?
                                                </AlertDialogDescription>
                                              </AlertDialogHeader>
                                              <AlertDialogFooter className="mt-4 sm:mt-6">
                                                <AlertDialogCancel
                                                  onClick={() =>
                                                    setRecordToDelete(null)
                                                  }
                                                >
                                                  Cancel
                                                </AlertDialogCancel>
                                                <AlertDialogAction
                                                  onClick={handleConfirmDelete}
                                                  className="bg-red-600 hover:bg-red-700 text-white"
                                                >
                                                  Delete
                                                </AlertDialogAction>
                                              </AlertDialogFooter>
                                            </AlertDialogContent>
                                          </AlertDialog>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      },
                    )
                  ) : (
                    <tr>
                      <td
                        colSpan={isViewer ? "15" : "16"}
                        className="p-8 sm:p-16 text-center text-gray-400 dark:text-gray-500"
                      >
                        <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-3 opacity-20" />
                        <p className="text-sm sm:text-lg font-medium">
                          No records found matching filters
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>

                {/* --- GRAND TOTAL ROW AT THE END --- */}
                {filteredRecords.length > 0 && (
                  <tfoot className="bg-gray-100/80 dark:bg-zinc-900/80 border-t-[3px] border-gray-300 dark:border-zinc-700 font-bold text-center shadow-[inset_0_4px_6px_-4px_rgba(0,0,0,0.05)] text-[11px] sm:text-[13px] tracking-wide">
                    <tr>
                      {/* Sticky Total Cell */}
                      <td className="sticky left-0 z-10 bg-gray-100/95 dark:bg-zinc-900/95 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] px-3 sm:px-4 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-gray-900 dark:text-white uppercase text-xs sm:text-sm">
                        Total
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-[#1B6A31] dark:text-green-500">
                        {formatFixed2(totalGL)}
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-[#1B6A31] dark:text-green-500">
                        {formatFixed2(totalSelectedGL)}
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-gray-400">
                        {formatFixed2(totalReturnedGL)}
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800">
                        -
                      </td>
                      
                      {/* Added Footer Total for Sel. Tea */}
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-purple-700 dark:text-purple-400">
                        {formatFixed2(totalSelectedTeaWeight)}
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-purple-700 dark:text-purple-400">
                        {formatFixed2(totalMadeTea)}
                      </td>
                      
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-purple-700 dark:text-purple-400">
                        {totalOutTurnDisplay}
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800">
                        -
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800">
                        -
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800">
                        -
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-orange-600 dark:text-orange-500">
                        {formatFixed2(totalUnits)}
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-orange-600 dark:text-orange-500">
                        {formatFixed2(totalRollerPoints)}
                      </td>

                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-blue-700 dark:text-blue-500">
                        {totalSelectionLabour === 0
                          ? "-"
                          : formatClean2(totalSelectionLabour)}
                      </td>
                      <td className="px-2 sm:px-3 py-3 sm:py-4 border-r border-gray-200 dark:border-zinc-800 text-blue-700 dark:text-blue-500">
                        {totalHandRollingLabour === 0
                          ? "-"
                          : formatClean2(totalHandRollingLabour)}
                      </td>

                      {!isViewer && (
                        <td className="px-2 sm:px-3 py-3 sm:py-4"></td>
                      )}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}