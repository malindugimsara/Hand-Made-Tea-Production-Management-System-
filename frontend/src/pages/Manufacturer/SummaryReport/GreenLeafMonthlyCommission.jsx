import React, { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import { Calendar, RefreshCw, Calculator, Settings, Save, FileDown, FileSpreadsheet, Download, ChevronDown } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import * as XLSX from "xlsx-js-style";

const DEFAULT_RATES = {
    basePercentage: 30,
    baseRate: 5,
    incrementRate: 0.10
};

const routeOptions = [
    "C1 - MATHTHAKA",
    "C2 - WALALLAWITA",
    "C3 - PELAWATHTHA",
    "C4 - POLGAMPALA",
    "C5 - MANAMPITA",
    "C7 - GANEGODA",
    "C8 - THUNDOLA",
    "FA - FACTORY",
    "E - ESTATE TEA"
];

const formatNumber = (value) => Number(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const getRouteKey = (route) => (route || "").split(" - ")[0].trim().toUpperCase();

const getNumericValue = (value) => {
    if (value === null || value === undefined || String(value).trim() === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
};

export default function GreenLeafMonthlyCommission() {
    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
    const currentUsername = localStorage.getItem("username") || "System User";
    const userRole = localStorage.getItem("userRole") || "Authorized User";

    const getCurrentMonth = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    };

    const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
    const [selectedRoute, setSelectedRoute] = useState("all");
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [showSettings, setShowSettings] = useState(false);
    const [showDownloadMenu, setShowDownloadMenu] = useState(false);
    const [rates, setRates] = useState({ ...DEFAULT_RATES });
    const [draftRates, setDraftRates] = useState({ ...DEFAULT_RATES });

    // --- FETCH MONTHLY RECORDS ---
    useEffect(() => {
        const controller = new AbortController();

        const fetchRecords = async () => {
            setLoading(true);
            setFetchError(false);
            setRecords([]);

            try {
                const token = localStorage.getItem("token");

                const response = await fetch(`${BACKEND_URL}/api/factory-loft-leaf/report?month=${selectedMonth}`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal
                });

                if (!response.ok) throw new Error("Failed to fetch records.");

                const result = await response.json();

                if (!Array.isArray(result.data)) throw new Error("Invalid report data.");

                if (!controller.signal.aborted) setRecords(result.data);
            } catch (error) {
                if (error.name === "AbortError" || controller.signal.aborted) return;

                console.error("Fetch Error:", error);
                setFetchError(true);
                toast.error("Could not load commission records.");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        fetchRecords();

        return () => controller.abort();
    }, [BACKEND_URL, selectedMonth, refreshKey]);

    // --- COMMISSION SETTINGS ---
    const handleRateChange = (e) => {
        const { name, value } = e.target;
        setDraftRates(prev => ({ ...prev, [name]: value }));
    };

    const applyRates = () => {
        const basePercentage = getNumericValue(draftRates.basePercentage);
        const baseRate = getNumericValue(draftRates.baseRate);
        const incrementRate = getNumericValue(draftRates.incrementRate);

        if (
            basePercentage === null || baseRate === null || incrementRate === null ||
            basePercentage < 0 || basePercentage > 100 ||
            baseRate < 0 || incrementRate < 0
        ) {
            toast.error("Please enter valid commission rates.");
            return;
        }

        setRates({ basePercentage, baseRate, incrementRate });
        setShowSettings(false);
        toast.success("Commission rates applied successfully.");
    };

    // --- DAILY COMMISSION CALCULATION ---
    const dailyCommissionRecords = useMemo(() => {
        return records
            .filter(record => record.date && String(record.date).slice(0, 7) === selectedMonth)
            .map((record, index) => {
                const quantity = getNumericValue(record.totalLeafQtyKg);
                const sampleBest = getNumericValue(record.factorySample?.bestPct);

                const hasFactorySample = record.factorySample?.isEntered &&
                    sampleBest !== null && sampleBest >= 0 && sampleBest <= 100;

                const hasValidQuantity = quantity !== null && quantity >= 0;
                const bestPct = hasFactorySample ? sampleBest : null;

                const routeKey = getRouteKey(record.route) || "UNKNOWN";
                const routeName = routeOptions.find(route => getRouteKey(route) === routeKey) ||
                    (record.route || "Unknown Route").toUpperCase();

                const isPending = !hasFactorySample || !hasValidQuantity;
                const isEligible = !isPending && bestPct >= rates.basePercentage;

                const commissionRate = isPending ? null : isEligible
                    ? roundMoney(rates.baseRate + (bestPct - rates.basePercentage) * rates.incrementRate)
                    : 0;

                const commissionAmount = isPending ? null : roundMoney(quantity * commissionRate);

                return {
                    id: record._id || `${routeKey}-${record.date}-${index}`,
                    date: String(record.date).slice(0, 10),
                    routeKey,
                    routeName,
                    totalKg: hasValidQuantity ? quantity : null,
                    bestPct,
                    commissionRate,
                    commissionAmount,
                    isEligible,
                    isPending,
                    status: !hasFactorySample ? "Pending Sample" : !hasValidQuantity ? "Invalid Weight" : isEligible ? "Eligible" : "Below Minimum"
                };
            })
            .sort((a, b) => a.date.localeCompare(b.date) || a.routeKey.localeCompare(b.routeKey));
    }, [records, selectedMonth, rates]);

    // --- ROUTE FILTER ---
    const availableRoutes = useMemo(() => {
        const routeMap = new Map(routeOptions.map(route => [getRouteKey(route), route]));

        dailyCommissionRecords.forEach(record => {
            if (!routeMap.has(record.routeKey)) routeMap.set(record.routeKey, record.routeName);
        });

        return Array.from(routeMap.entries()).map(([key, name]) => ({ key, name }));
    }, [dailyCommissionRecords]);

    const filteredRecords = useMemo(() => {
        if (selectedRoute === "all") return dailyCommissionRecords;
        return dailyCommissionRecords.filter(record => record.routeKey === selectedRoute);
    }, [dailyCommissionRecords, selectedRoute]);

    const selectedRouteName = selectedRoute === "all" ? "All Routes" :
        availableRoutes.find(route => route.key === selectedRoute)?.name || selectedRoute;

    // --- MONTHLY ROUTE SUMMARY ---
    const routeSummary = useMemo(() => {
        const routeMap = new Map();

        filteredRecords.forEach(record => {
            if (!routeMap.has(record.routeKey)) {
                routeMap.set(record.routeKey, {
                    routeKey: record.routeKey,
                    routeName: record.routeName,
                    totalKg: 0,
                    eligibleKg: 0,
                    totalDays: new Set(),
                    eligibleDays: new Set(),
                    pendingRecords: 0,
                    totalCommission: 0
                });
            }

            const route = routeMap.get(record.routeKey);

            route.totalKg += record.totalKg ?? 0;
            route.totalDays.add(record.date);

            if (record.isPending) route.pendingRecords++;

            if (record.isEligible) {
                route.eligibleKg += record.totalKg;
                route.eligibleDays.add(record.date);
                route.totalCommission += record.commissionAmount;
            }
        });

        return Array.from(routeMap.values()).map(route => ({
            ...route,
            totalDays: route.totalDays.size,
            eligibleDays: route.eligibleDays.size,
            totalCommission: roundMoney(route.totalCommission)
        })).sort((a, b) => a.routeKey.localeCompare(b.routeKey));
    }, [filteredRecords]);

    // --- GRAND TOTALS ---
    const totals = useMemo(() => {
        return routeSummary.reduce((acc, route) => ({
            totalKg: acc.totalKg + route.totalKg,
            eligibleKg: acc.eligibleKg + route.eligibleKg,
            pendingRecords: acc.pendingRecords + route.pendingRecords,
            totalCommission: roundMoney(acc.totalCommission + route.totalCommission)
        }), { totalKg: 0, eligibleKg: 0, pendingRecords: 0, totalCommission: 0 });
    }, [routeSummary]);

    // --- DAILY COMMISSION MATRIX ---
    const dailyMatrix = useMemo(() => {
        const dates = [...new Set(filteredRecords.map(record => record.date))].sort();

        const routes = routeSummary.map(route => ({
            key: route.routeKey,
            name: route.routeName,
            totalCommission: route.totalCommission
        }));

        const data = new Map();
        const dailyTotals = {};

        filteredRecords.forEach(record => {
            const key = `${record.date}|${record.routeKey}`;

            if (!data.has(key)) data.set(key, []);
            data.get(key).push(record);

            dailyTotals[record.date] = roundMoney(
                (dailyTotals[record.date] || 0) + (record.commissionAmount ?? 0)
            );
        });

        return { dates, routes, data, dailyTotals };
    }, [filteredRecords, routeSummary]);

    // --- PDF EXPORT (ORIGINAL HTML PRINT METHOD) ---
    const downloadPDF = async () => {
        setShowDownloadMenu(false);

        if (loading || fetchError || filteredRecords.length === 0) {
            toast.error("No records available to generate PDF.");
            return;
        }

        const toastId = toast.loading("Generating PDF Report...");
        let cloneWrapper = null;

        try {
            const originalElement = document.getElementById("commission-pdf-print-area");

            if (!originalElement) throw new Error("Print area not found.");

            const targetWidth = 1122;

            cloneWrapper = document.createElement("div");
            cloneWrapper.style.position = "absolute";
            cloneWrapper.style.top = "-9999px";
            cloneWrapper.style.left = "-9999px";
            cloneWrapper.style.width = `${targetWidth}px`;
            cloneWrapper.style.backgroundColor = "#ffffff";
            cloneWrapper.style.zIndex = "-9999";

            const clone = originalElement.cloneNode(true);
            clone.style.display = "block";
            clone.style.width = `${targetWidth}px`;

            cloneWrapper.appendChild(clone);
            document.body.appendChild(cloneWrapper);

            // Wait for company logo and fonts
            await Promise.all(Array.from(clone.querySelectorAll("img")).map(img => img.decode()));

            if (document.fonts?.ready) await document.fonts.ready;

            await new Promise(resolve => setTimeout(resolve, 300));

            const canvas = await html2canvas(cloneWrapper, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
                width: targetWidth,
                windowWidth: targetWidth
            });

            const imgData = canvas.toDataURL("image/jpeg", 1.0);
            const pdf = new jsPDF("landscape", "pt", "a4");

            const pdfPageWidth = pdf.internal.pageSize.getWidth();
            const pdfPageHeight = pdf.internal.pageSize.getHeight();

            const margin = 15;
            const maxW = pdfPageWidth - margin * 2;
            const maxH = pdfPageHeight - margin * 2 - 15;

            let finalW = maxW;
            let finalH = (canvas.height * finalW) / canvas.width;

            if (finalH > maxH) {
                finalH = maxH;
                finalW = (canvas.width * finalH) / canvas.height;
            }

            const x = (pdfPageWidth - finalW) / 2;
            const y = margin;

            pdf.addImage(imgData, "JPEG", x, y, finalW, finalH);

            pdf.setFontSize(8);
            pdf.setTextColor(128, 128, 128);

            pdf.text(
                "Page 1 of 1 - Generated by Unified Management System",
                pdfPageWidth / 2,
                pdfPageHeight - 15,
                { align: "center" }
            );

            pdf.save(`Green_Leaf_Commission_${selectedMonth}_${selectedRoute}.pdf`);

            toast.success("Report downloaded successfully!", { id: toastId });

        } catch (error) {
            console.error("PDF Generation Error:", error);
            toast.error("Failed to generate PDF.", { id: toastId });
        } finally {
            cloneWrapper?.remove();
        }
    };

    // --- EXCEL EXPORT ---
    const downloadExcel = () => {
        setShowDownloadMenu(false);

        if (loading || fetchError || filteredRecords.length === 0) {
            toast.error("No records available to export.");
            return;
        }

        const toastId = toast.loading("Generating Excel...");

        try {
            const wb = XLSX.utils.book_new();

            const titleStyle = { font: { bold: true, sz: 16, color: { rgb: "1B6A31" } } };

            const headerStyle = {
                font: { bold: true, color: { rgb: "FFFFFF" } },
                fill: { patternType: "solid", fgColor: { rgb: "1B6A31" } },
                alignment: { horizontal: "center", vertical: "center" }
            };

            const numberStyle = {
                numFmt: "#,##0.00",
                alignment: { horizontal: "right" }
            };

            const totalStyle = {
                ...numberStyle,
                font: { bold: true, color: { rgb: "166534" } },
                fill: { patternType: "solid", fgColor: { rgb: "DCFCE7" } }
            };

            const lowBestStyle = {
                font: { bold: true, color: { rgb: "B91C1C" } },
                fill: { patternType: "solid", fgColor: { rgb: "FECACA" } },
                alignment: { horizontal: "center" },
                numFmt: "0.00%"
            };

            const pendingStyle = {
                font: { bold: true, color: { rgb: "92400E" } },
                fill: { patternType: "solid", fgColor: { rgb: "FEF3C7" } }
            };

            // --- SHEET 1: MONTHLY ROUTE SUMMARY ---
            const summaryData = [
                [{ v: "GREEN LEAF MONTHLY COMMISSION", s: titleStyle }],
                [`Reporting Month: ${selectedMonth}`],
                [`Route: ${selectedRouteName}`],
                [`Minimum Best: ${rates.basePercentage}% | Base Rate: Rs. ${formatNumber(rates.baseRate)}/kg | Increment: Rs. ${formatNumber(rates.incrementRate)} per 1%`],
                [],
                ["Route", "Total KG", "Total Days", "Eligible Days", "Eligible KG", "Pending Records", "Commission (Rs.)"].map(v => ({ v, s: headerStyle }))
            ];

            routeSummary.forEach(route => {
                summaryData.push([
                    route.routeName,
                    { v: route.totalKg, t: "n", s: numberStyle },
                    route.totalDays,
                    route.eligibleDays,
                    { v: route.eligibleKg, t: "n", s: numberStyle },
                    route.pendingRecords,
                    { v: route.totalCommission, t: "n", s: numberStyle }
                ]);
            });

            summaryData.push([
                { v: "GRAND TOTAL", s: totalStyle },
                { v: totals.totalKg, t: "n", s: totalStyle },
                "",
                "",
                { v: totals.eligibleKg, t: "n", s: totalStyle },
                { v: totals.pendingRecords, t: "n", s: totalStyle },
                { v: totals.totalCommission, t: "n", s: totalStyle }
            ]);

            const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);

            summarySheet["!cols"] = [
                { wch: 25 }, { wch: 15 }, { wch: 14 }, { wch: 15 },
                { wch: 16 }, { wch: 18 }, { wch: 22 }
            ];

            summarySheet["!merges"] = [0, 1, 2, 3].map(row => ({
                s: { r: row, c: 0 }, e: { r: row, c: 6 }
            }));

            // --- SHEET 2: DAILY COMMISSION DETAILS ---
            const dailyData = [
                [{ v: "DAILY COMMISSION DETAILS", s: titleStyle }],
                [`Reporting Month: ${selectedMonth}`],
                [`Route: ${selectedRouteName}`],
                [`Minimum Best: ${rates.basePercentage}% | Base Rate: Rs. ${formatNumber(rates.baseRate)}/kg | Increment: Rs. ${formatNumber(rates.incrementRate)} per 1%`],
                [],
                ["Date", "Route", "Total KG", "Factory Best %", "Rate (Rs./KG)", "Commission (Rs.)", "Status"].map(v => ({ v, s: headerStyle }))
            ];

            filteredRecords.forEach(record => {
                const isLowBest = record.bestPct !== null && record.bestPct < rates.basePercentage;

                dailyData.push([
                    record.date,
                    record.routeName,
                    record.totalKg === null ? "" : { v: record.totalKg, t: "n", s: numberStyle },

                    record.bestPct === null ? "" : {
                        v: record.bestPct / 100,
                        t: "n",
                        s: isLowBest ? lowBestStyle : { numFmt: "0.00%", alignment: { horizontal: "center" } }
                    },

                    record.commissionRate === null ? "" : {
                        v: record.commissionRate, t: "n", s: numberStyle
                    },

                    record.commissionAmount === null ? "" : {
                        v: record.commissionAmount, t: "n", s: numberStyle
                    },

                    { v: record.status, s: record.isPending ? pendingStyle : {} }
                ]);
            });

            dailyData.push([
                { v: "TOTAL", s: totalStyle },
                "",
                { v: totals.totalKg, t: "n", s: totalStyle },
                "",
                "",
                { v: totals.totalCommission, t: "n", s: totalStyle },
                ""
            ]);

            const dailySheet = XLSX.utils.aoa_to_sheet(dailyData);

            dailySheet["!cols"] = [
                { wch: 15 }, { wch: 25 }, { wch: 16 },
                { wch: 16 }, { wch: 18 }, { wch: 22 }, { wch: 20 }
            ];

            dailySheet["!merges"] = [0, 1, 2, 3].map(row => ({
                s: { r: row, c: 0 }, e: { r: row, c: 6 }
            }));

            XLSX.utils.book_append_sheet(wb, summarySheet, "Route Summary");
            XLSX.utils.book_append_sheet(wb, dailySheet, "Daily Commission");

            XLSX.writeFile(wb, `Green_Leaf_Commission_${selectedMonth}_${selectedRoute}.xlsx`);

            toast.success("Excel downloaded successfully!", { id: toastId });

        } catch (error) {
            console.error("Excel Export Error:", error);
            toast.error("Failed to generate Excel.", { id: toastId });
        }
    };

    const inputClass = "w-full px-3 py-2.5 border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 rounded-lg text-sm font-semibold text-gray-800 dark:text-gray-200 outline-none focus:ring-2 focus:ring-green-500/40";

    const cellClass = "px-4 py-3 border-b border-r border-gray-100 dark:border-zinc-800 whitespace-nowrap";

    const headerClass = "px-4 py-3 border-b border-r border-gray-200 dark:border-zinc-700 whitespace-nowrap font-bold";

    const pdfCellClass = "border border-[#8F8F8F] px-3 py-3";

    const uniqueCode = `GLC/${selectedMonth.replace(/-/g, "")}`;

    return (
        <div className="p-4 sm:p-8 max-w-[1500px] mx-auto min-h-screen font-sans">

            {/* --- HEADER --- */}
            <div className="mb-6 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-4 sm:p-5 shadow-sm">

                <div className="pb-4 border-b border-gray-100 dark:border-zinc-800">
                    <h2 className="text-xl sm:text-2xl font-bold text-green-800 dark:text-green-500 flex items-center gap-2">
                        <Calculator size={24} /> Green Leaf Monthly Commission
                    </h2>

                    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Daily factory sample-based commission calculation and monthly route summary
                    </p>
                </div>

                {/* --- CONTROLS --- */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 mt-4">

                    {/* MONTH PICKER */}
                    <div className="relative w-full lg:w-auto">
                        <Calendar size={18} className="absolute left-3 top-3 text-green-600" />

                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={e => {
                                if (e.target.value) setSelectedMonth(e.target.value);
                                setShowDownloadMenu(false);
                            }}
                            className={`${inputClass} pl-10`}
                        />
                    </div>

                    {/* ROUTE FILTER */}
                    <select value={selectedRoute} onChange={e => setSelectedRoute(e.target.value)} className={`${inputClass} lg:w-auto`}>
                        <option value="all">All Routes</option>
                        {availableRoutes.map(route => (
                            <option key={route.key} value={route.key}>{route.name}</option>
                        ))}
                    </select>

                    <div className="flex flex-wrap gap-2 lg:ml-auto">

                        {/* COMMISSION SETTINGS BUTTON */}
                        <button
                            onClick={() => {
                                setDraftRates({ ...rates });
                                setShowSettings(!showSettings);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-200 rounded-lg font-bold text-sm"
                        >
                            <Settings size={17} /> Commission Rates
                        </button>

                        {/* DOWNLOAD DROPDOWN */}
                        <div className="relative">

                            <button
                                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                                disabled={loading || fetchError || filteredRecords.length === 0}
                                aria-expanded={showDownloadMenu}
                                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm disabled:opacity-50"
                            >
                                <Download size={17} /> Download
                                <ChevronDown size={15} className={showDownloadMenu ? "rotate-180" : ""} />
                            </button>

                            {showDownloadMenu && !loading && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowDownloadMenu(false)} />

                                    <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-xl z-50 overflow-hidden">

                                        <button
                                            onClick={downloadPDF}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-left text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-950/30"
                                        >
                                            <FileDown size={18} className="text-red-600" /> Download PDF
                                        </button>

                                        <button
                                            onClick={downloadExcel}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-left text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-green-950/30 border-t border-gray-100 dark:border-zinc-800"
                                        >
                                            <FileSpreadsheet size={18} className="text-green-600" /> Download Excel
                                        </button>

                                    </div>
                                </>
                            )}

                        </div>

                        {/* REFRESH BUTTON */}
                        <button
                            onClick={() => {
                                setShowDownloadMenu(false);
                                setRefreshKey(prev => prev + 1);
                            }}
                            disabled={loading}
                            title="Refresh Records"
                            className="p-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-green-600 disabled:opacity-50"
                        >
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </button>

                    </div>

                </div>

                {/* --- COMMISSION SETTINGS --- */}
                {showSettings && (
                    <div className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800">

                        <h3 className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2 mb-4">
                            <Settings size={18} /> Configure Commission Rates
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                            <div>
                                <label htmlFor="basePercentage" className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">
                                    Minimum Best Percentage (%)
                                </label>

                                <input
                                    id="basePercentage"
                                    type="number"
                                    name="basePercentage"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={draftRates.basePercentage}
                                    onChange={handleRateChange}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="baseRate" className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">
                                    Base Commission (Rs./KG)
                                </label>

                                <input
                                    id="baseRate"
                                    type="number"
                                    name="baseRate"
                                    min="0"
                                    step="0.01"
                                    value={draftRates.baseRate}
                                    onChange={handleRateChange}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="incrementRate" className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">
                                    Increment per Additional 1% (Rs./KG)
                                </label>

                                <input
                                    id="incrementRate"
                                    type="number"
                                    name="incrementRate"
                                    min="0"
                                    step="0.01"
                                    value={draftRates.incrementRate}
                                    onChange={handleRateChange}
                                    className={inputClass}
                                />
                            </div>

                        </div>

                        <div className="flex flex-wrap justify-end gap-2 mt-4">

                            <button
                                onClick={() => setDraftRates({ ...DEFAULT_RATES })}
                                className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-zinc-800 rounded-lg"
                            >
                                Reset Defaults
                            </button>

                            <button
                                onClick={() => setShowSettings(false)}
                                className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-zinc-800 rounded-lg"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={applyRates}
                                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold"
                            >
                                <Save size={16} /> Apply Rates
                            </button>

                        </div>

                    </div>
                )}

                {/* --- APPLIED RATES --- */}
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 px-4 py-3 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/40 rounded-xl text-xs sm:text-sm text-green-800 dark:text-green-400">
                    <span>Minimum Best: <strong>{rates.basePercentage}%</strong></span>
                    <span>Base Rate: <strong>Rs. {formatNumber(rates.baseRate)}/kg</strong></span>
                    <span>Increment: <strong>+Rs. {formatNumber(rates.incrementRate)} per 1%</strong></span>
                </div>

            </div>

            {/* --- LOADING STATE --- */}
            {loading ? (
                <div className="py-24 flex flex-col items-center justify-center">
                    <div className="w-9 h-9 border-4 border-green-200 border-t-green-600 rounded-full animate-spin mb-4" />
                    <p className="text-gray-500 font-medium">Calculating daily commissions...</p>
                </div>
            ) : fetchError ? (
                <div className="py-16 text-center text-red-600 font-medium">
                    Failed to load records. Please refresh and try again.
                </div>
            ) : (

                <div className="space-y-6">

                    {/* --- SUMMARY CARDS --- */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                        <div className="p-5 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm">
                            <p className="text-xs font-bold text-gray-500 uppercase">Total Green Leaf</p>
                            <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-2">
                                {formatNumber(totals.totalKg)} <span className="text-sm text-gray-500">kg</span>
                            </h3>
                        </div>

                        <div className="p-5 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm">
                            <p className="text-xs font-bold text-gray-500 uppercase">Eligible Green Leaf</p>
                            <h3 className="text-2xl font-black text-green-700 dark:text-green-400 mt-2">
                                {formatNumber(totals.eligibleKg)} <span className="text-sm">kg</span>
                            </h3>
                        </div>

                        <div className="p-5 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm">
                            <p className="text-xs font-bold text-gray-500 uppercase">Pending Records</p>
                            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">
                                {totals.pendingRecords}
                            </h3>
                        </div>

                        <div className="p-5 bg-green-700 dark:bg-green-800 rounded-xl shadow-sm text-white">
                            <p className="text-xs font-bold text-green-200 uppercase">Total Commission</p>
                            <h3 className="text-2xl font-black mt-2">
                                Rs. {formatNumber(totals.totalCommission)}
                            </h3>
                        </div>

                    </div>

                    {totals.pendingRecords > 0 && (
                        <div className="px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-sm text-amber-800 dark:text-amber-300">
                            {totals.pendingRecords} record(s) require a valid factory sample or green leaf quantity. These records are excluded from the commission total.
                        </div>
                    )}

                    {/* --- MONTHLY ROUTE SUMMARY --- */}
                    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm overflow-hidden">

                        <div className="px-5 py-4 bg-green-50 dark:bg-green-950/30 border-b border-green-100 dark:border-green-900/40">
                            <h3 className="font-extrabold text-green-800 dark:text-green-400">Monthly Route Commission Summary</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total of individual daily commission amounts</p>
                        </div>

                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-center border-collapse min-w-[850px]">

                                <thead className="bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 text-xs uppercase">
                                    <tr>
                                        <th className={`${headerClass} text-left`}>Route</th>
                                        <th className={headerClass}>Total Green Leaf (KG)</th>
                                        <th className={headerClass}>Total Days</th>
                                        <th className={headerClass}>Eligible Days</th>
                                        <th className={headerClass}>Eligible KG</th>
                                        <th className={headerClass}>Pending Records</th>
                                        <th className={`${headerClass} bg-green-700 text-white`}>Total Commission (Rs.)</th>
                                    </tr>
                                </thead>

                                <tbody className="text-gray-700 dark:text-gray-300">

                                    {routeSummary.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-10 text-gray-500">
                                                No records available for the selected month and route.
                                            </td>
                                        </tr>
                                    ) : routeSummary.map(route => (
                                        <tr key={route.routeKey} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50">

                                            <td className={`${cellClass} text-left font-bold`}>{route.routeName}</td>

                                            <td className={`${cellClass} font-semibold`}>{formatNumber(route.totalKg)}</td>

                                            <td className={cellClass}>{route.totalDays}</td>

                                            <td className={`${cellClass} text-green-700 dark:text-green-400 font-bold`}>{route.eligibleDays}</td>

                                            <td className={cellClass}>{formatNumber(route.eligibleKg)}</td>

                                            <td className={`${cellClass} ${route.pendingRecords > 0 ? "text-amber-600 font-bold" : ""}`}>
                                                {route.pendingRecords}
                                            </td>

                                            <td className={`${cellClass} font-black text-green-800 dark:text-green-400 bg-green-50 dark:bg-green-950/20`}>
                                                {formatNumber(route.totalCommission)}
                                            </td>

                                        </tr>
                                    ))}

                                </tbody>

                                <tfoot>
                                    <tr className="bg-green-100 dark:bg-green-950/50 font-black text-green-900 dark:text-green-300">
                                        <td className="px-4 py-4 text-left">GRAND TOTAL</td>
                                        <td className="px-4 py-4">{formatNumber(totals.totalKg)}</td>
                                        <td className="px-4 py-4">-</td>
                                        <td className="px-4 py-4">-</td>
                                        <td className="px-4 py-4">{formatNumber(totals.eligibleKg)}</td>
                                        <td className="px-4 py-4">{totals.pendingRecords}</td>
                                        <td className="px-4 py-4 bg-green-700 text-white text-base whitespace-nowrap">
                                            Rs. {formatNumber(totals.totalCommission)}
                                        </td>
                                    </tr>
                                </tfoot>

                            </table>

                        </div>

                    </div>

                    {/* --- DAILY COMMISSION MATRIX --- */}
                    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm overflow-hidden">

                        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-zinc-800">

                            <div>
                                <h3 className="font-bold text-base text-gray-800 dark:text-gray-200">Daily Commission Breakdown</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Daily commission comparison across routes
                                </p>
                            </div>

                            <span className="px-3 py-1.5 bg-gray-100 dark:bg-zinc-800 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300">
                                {selectedMonth}
                            </span>

                        </div>

                        <div className="overflow-auto max-h-[70vh]">

                            <table className="w-full min-w-max border-separate border-spacing-0 text-center text-sm">

                                {/* MATRIX HEADER */}
                                <thead className="sticky top-0 z-20">

                                    <tr className="bg-gray-100 dark:bg-zinc-800 text-xs uppercase">

                                        <th className="sticky left-0 z-30 bg-gray-100 dark:bg-zinc-800 px-5 py-4 border-b border-r border-gray-200 dark:border-zinc-700 text-left font-bold text-gray-600 dark:text-gray-300">
                                            Date
                                        </th>

                                        {dailyMatrix.routes.map(route => (
                                            <th
                                                key={route.key}
                                                title={route.name}
                                                className="min-w-[115px] px-4 py-3 border-b border-r border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-200"
                                            >
                                                <div className="font-black text-sm">{route.key}</div>

                                                <div className="text-[9px] font-medium text-gray-500 dark:text-gray-400 mt-0.5">
                                                    {route.name.split(" - ")[1] || route.name}
                                                </div>
                                            </th>
                                        ))}

                                        <th className="sticky right-0 z-30 bg-green-700 min-w-[140px] px-5 py-3 border-b border-green-800 font-bold text-white">
                                            Daily Total
                                        </th>

                                    </tr>

                                </thead>

                                {/* MATRIX BODY */}
                                <tbody className="bg-white dark:bg-zinc-950">

                                    {dailyMatrix.dates.length === 0 ? (
                                        <tr>
                                            <td colSpan={dailyMatrix.routes.length + 2} className="py-12 text-gray-500">
                                                No commission records available.
                                            </td>
                                        </tr>
                                    ) : dailyMatrix.dates.map(date => (

                                        <tr key={date} className="hover:bg-gray-50 dark:hover:bg-zinc-900/40">

                                            {/* DATE */}
                                            <td className="sticky left-0 z-10 bg-white dark:bg-zinc-950 border-b border-r border-gray-200 dark:border-zinc-800 px-5 py-3 text-left whitespace-nowrap font-bold text-gray-700 dark:text-gray-300">

                                                {new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
                                                    day: "2-digit",
                                                    month: "short"
                                                })}

                                            </td>

                                            {/* ROUTE COMMISSION CELLS */}
                                            {dailyMatrix.routes.map(route => {

                                                const dayRecords = dailyMatrix.data.get(`${date}|${route.key}`) || [];

                                                return (
                                                    <td key={`${date}-${route.key}`} className="border-b border-r border-gray-100 dark:border-zinc-800 p-1.5">

                                                        {dayRecords.length === 0 ? (
                                                            <span className="text-gray-300 dark:text-zinc-600">-</span>
                                                        ) : (

                                                            <div className="flex flex-col gap-1">

                                                                {dayRecords.map(record => {

                                                                    const isLowBest = record.bestPct !== null && record.bestPct < rates.basePercentage;

                                                                    return (
                                                                        <div
                                                                            key={record.id}
                                                                            title={`Weight: ${record.totalKg ?? "-"} kg | Rate: Rs. ${record.commissionRate ?? "-"} | Status: ${record.status}`}
                                                                            className={`rounded-md px-2 py-2 ${record.isPending
                                                                                ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400"
                                                                                : isLowBest
                                                                                    ? "bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-400"
                                                                                    : "bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-400"
                                                                                }`}
                                                                        >

                                                                            <div className="font-bold text-sm tabular-nums">
                                                                                {record.commissionAmount === null ? "-" : formatNumber(record.commissionAmount)}
                                                                            </div>

                                                                            <div className="text-[10px] font-semibold mt-0.5 opacity-80">
                                                                                {record.isPending ? record.status : `${record.bestPct}% Best`}
                                                                            </div>

                                                                        </div>
                                                                    );
                                                                })}

                                                            </div>

                                                        )}

                                                    </td>
                                                );
                                            })}

                                            {/* DAILY TOTAL */}
                                            <td className="sticky right-0 z-10 bg-green-50 dark:bg-green-950 border-b border-green-100 dark:border-green-900 px-4 py-3 font-black text-green-800 dark:text-green-400 tabular-nums">
                                                {formatNumber(dailyMatrix.dailyTotals[date] || 0)}
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                                {/* MATRIX FOOTER */}
                                <tfoot className="sticky bottom-0 z-20">

                                    <tr className="bg-green-700 text-white font-bold">

                                        <td className="sticky left-0 z-30 bg-green-800 px-5 py-4 text-left whitespace-nowrap border-r border-green-600">
                                            TOTAL
                                        </td>

                                        {dailyMatrix.routes.map(route => (
                                            <td key={route.key} className="px-4 py-4 border-r border-green-600 tabular-nums">
                                                {formatNumber(route.totalCommission)}
                                            </td>
                                        ))}

                                        <td className="sticky right-0 z-30 bg-green-900 px-5 py-4 font-black text-base whitespace-nowrap tabular-nums">
                                            {formatNumber(totals.totalCommission)}
                                        </td>

                                    </tr>

                                </tfoot>

                            </table>

                        </div>

                        {/* MATRIX LEGEND */}
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 border-t border-gray-200 dark:border-zinc-800 text-xs text-gray-500 dark:text-gray-400">

                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-sm bg-green-100 dark:bg-green-900" />
                                Eligible
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-sm bg-red-100 dark:bg-red-900" />
                                Below {rates.basePercentage}%
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-sm bg-amber-100 dark:bg-amber-900" />
                                Pending
                            </div>

                            <span className="sm:ml-auto">All amounts in LKR</span>

                        </div>

                    </div>

                </div>

            )}

            {/* ========================================================= */}
            {/* --- HIDDEN PRINT AREA FOR PDF DIRECT DOWNLOAD --- */}
            {/* ========================================================= */}

            <div
                id="commission-pdf-print-area"
                className="bg-[#ffffff] p-10 font-sans text-[#000000]"
                style={{ width: "1122px", minHeight: "793px", display: "none" }}
            >

                {/* --- ORIGINAL COMPANY HEADER --- */}
                <div className="flex justify-between items-start mb-6 border-b border-[#d1d5db] pb-4">

                    <div className="flex items-center gap-4">

                        <img
                            src="/logo.png"
                            alt="Logo"
                            className="w-16 h-16 object-contain"
                        />

                        <div>

                            <h1 className="text-[26px] font-bold text-[#1B6A31] uppercase" style={{ fontFamily: "sans-serif" }}>
                                Athukorala Group (Pvt) Ltd
                            </h1>

                            <h2 className="text-[24px] font-bold mt-1" style={{ fontFamily: "sans-serif" }}>
                                Green Leaf Monthly Commission
                            </h2>

                            <p className="text-[#4b5563] text-[18px] mt-1">
                                Reporting Month: {selectedMonth}
                            </p>

                        </div>

                    </div>

                    <div className="text-right text-[14px] text-[#6b7280] flex flex-col gap-1">

                        <p>
                            <strong className="text-[#4b5563]">Document Ref:</strong> {uniqueCode}
                        </p>

                        <p>
                            <strong className="text-[#4b5563]">Generated:</strong>{" "}
                            {new Date().toLocaleString("en-GB")}
                        </p>

                        <p>
                            <strong className="text-[#4b5563]">Route:</strong> {selectedRouteName}
                        </p>

                    </div>

                </div>

                {/* --- PDF COMMISSION SETTINGS --- */}
                <div className="mb-5 border border-[#bbf7d0] bg-[#f0fdf4] p-4">

                    <h3 className="text-[16px] font-bold text-[#166534] mb-3">
                        Applied Commission Rates
                    </h3>

                    <div className="grid grid-cols-3 gap-4 text-[15px]">

                        <div>
                            Minimum Best:
                            <strong className="ml-2">{rates.basePercentage}%</strong>
                        </div>

                        <div>
                            Base Rate:
                            <strong className="ml-2">Rs. {formatNumber(rates.baseRate)}/kg</strong>
                        </div>

                        <div>
                            Increment per 1%:
                            <strong className="ml-2">Rs. {formatNumber(rates.incrementRate)}</strong>
                        </div>

                    </div>

                </div>

                {/* --- PDF MONTHLY COMMISSION SUMMARY --- */}
                <table className="w-full border-collapse text-[15px] text-center">

                    <thead>

                        <tr className="bg-[#1B6A31] text-[#ffffff]">

                            <th className={`${pdfCellClass} text-left`}>Route</th>
                            <th className={pdfCellClass}>Total Green Leaf (KG)</th>
                            <th className={pdfCellClass}>Total Days</th>
                            <th className={pdfCellClass}>Eligible Days</th>
                            <th className={pdfCellClass}>Eligible KG</th>
                            <th className={pdfCellClass}>Pending Records</th>
                            <th className={pdfCellClass}>Commission (Rs.)</th>

                        </tr>

                    </thead>

                    <tbody>

                        {routeSummary.map((route, index) => (

                            <tr
                                key={route.routeKey}
                                style={{ backgroundColor: index % 2 === 0 ? "#ffffff" : "#f9fafb" }}
                            >

                                <td className={`${pdfCellClass} text-left font-bold`}>
                                    {route.routeName}
                                </td>

                                <td className={`${pdfCellClass} font-semibold`}>
                                    {formatNumber(route.totalKg)}
                                </td>

                                <td className={pdfCellClass}>
                                    {route.totalDays}
                                </td>

                                <td className={`${pdfCellClass} font-bold text-[#166534]`}>
                                    {route.eligibleDays}
                                </td>

                                <td className={pdfCellClass}>
                                    {formatNumber(route.eligibleKg)}
                                </td>

                                <td className={`${pdfCellClass} ${route.pendingRecords > 0 ? "text-[#b45309] font-bold" : ""}`}>
                                    {route.pendingRecords}
                                </td>

                                <td className={`${pdfCellClass} font-bold text-[#166534] bg-[#f0fdf4]`}>
                                    {formatNumber(route.totalCommission)}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                    {/* PDF GRAND TOTAL */}
                    <tfoot>

                        <tr className="bg-[#dcfce7] text-[#14532d] font-bold">

                            <td className={`${pdfCellClass} text-left`}>GRAND TOTAL</td>

                            <td className={pdfCellClass}>{formatNumber(totals.totalKg)}</td>

                            <td className={pdfCellClass}>-</td>

                            <td className={pdfCellClass}>-</td>

                            <td className={pdfCellClass}>{formatNumber(totals.eligibleKg)}</td>

                            <td className={pdfCellClass}>{totals.pendingRecords}</td>

                            <td className={`${pdfCellClass} bg-[#1B6A31] text-[#ffffff] text-[16px]`}>
                                Rs. {formatNumber(totals.totalCommission)}
                            </td>

                        </tr>

                    </tfoot>

                </table>

                {/* --- PDF REPORT NOTE --- */}
                <div className="mt-4 text-[13px] text-[#4b5563]">

                    <p>
                        Commission is calculated using individual daily factory sample Best percentages and green leaf quantities.
                    </p>

                    {totals.pendingRecords > 0 && (
                        <p className="mt-1 text-[#b45309] font-semibold">
                            Note: {totals.pendingRecords} pending record(s) are excluded from the commission calculation.
                        </p>
                    )}

                </div>

                {/* --- PDF FOOTER --- */}
                <div className="mt-12 pt-4 border-t border-[#d1d5db] flex justify-between">

                    <div className="text-[14px]">
                        <p className="font-semibold text-[#4b5563]">Generated By:</p>
                        <p className="font-bold mt-1">{currentUsername}</p>
                        <p className="text-[#6b7280]">{userRole}</p>
                    </div>

                    <div className="text-center text-[14px] pt-4">
                        <div className="w-[180px] border-t border-[#6b7280] mb-2" />
                        <p>Checked By</p>
                    </div>

                    <div className="text-center text-[14px] pt-4">
                        <div className="w-[180px] border-t border-[#6b7280] mb-2" />
                        <p>Approved By</p>
                    </div>

                </div>

            </div>

        </div>
    );
}