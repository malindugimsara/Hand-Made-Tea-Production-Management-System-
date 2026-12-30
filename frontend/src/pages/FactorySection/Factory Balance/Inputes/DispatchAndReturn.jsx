import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Save, Trash2, Package, RefreshCcw, ListChecks, PlusCircle, Truck, Store, Tag, FileUp, Loader2, Pencil, X, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- Shared Input Styles ---
const inputStyles = "w-full p-3.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-gray-700 dark:text-gray-200 focus:ring-4 focus:ring-teal-500/20 dark:focus:ring-teal-400/20 focus:outline-none transition-all";

// --- Tea Type Predefined Options ---
const teaTypeOptions = [
  "BOPF", "BOPF SP", "OPA", "OP 1", "OP", "Pekoe", "BOP", "FBOP",
  "FF SP", "FF EX SP", "Dust", "Dust 1", "Premium", "BM", "Bop",
  "BOP SP", "BOPSP", "BOP1", "BOP1A", "BOPA", "BOPF1", "BT",
  "FBOP1", "FBOPF1", "FNGS", "OP1", "Pekoe1"
];

// --- Custom Autocomplete Component ---
const TeaTypeAutocomplete = ({ id, name, value, onChange, placeholder, autoFocus, onEnterKeyPress }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const activeOptionRef = useRef(null); 

  const filteredOptions = teaTypeOptions.filter(opt =>
    opt.toLowerCase().includes((value || '').toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (activeOptionRef.current && isOpen) {
      activeOptionRef.current.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
      });
    }
  }, [highlightedIndex, isOpen]);

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        setIsOpen(true);
      } else if (e.key === "Enter") {
        e.preventDefault(); 
        if (onEnterKeyPress) onEnterKeyPress();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault(); 
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        onChange({ target: { name, value: filteredOptions[highlightedIndex] } });
        setIsOpen(false);
        setHighlightedIndex(-1);
        if (onEnterKeyPress) setTimeout(() => onEnterKeyPress(), 50);
      } else {
        setIsOpen(false);
        if (onEnterKeyPress) onEnterKeyPress();
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
      <input
        id={id}
        type="text"
        name={name}
        value={value}
        onChange={(e) => {
          onChange(e);
          setIsOpen(true);
          setHighlightedIndex(-1); 
        }}
        onFocus={() => {
          setIsOpen(true);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`${inputStyles} pl-10 relative z-0`}
        autoComplete="off"
        autoFocus={autoFocus} 
      />
      {isOpen && filteredOptions.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl max-h-56 overflow-y-auto custom-scrollbar overflow-hidden">
          {filteredOptions.map((opt, index) => {
            const isHighlighted = highlightedIndex === index;
            return (
              <li
                key={opt}
                ref={isHighlighted ? activeOptionRef : null} 
                className={`px-4 py-2.5 cursor-pointer text-sm font-bold transition-colors ${
                  isHighlighted
                    ? "bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange({ target: { name, value: opt } });
                  setIsOpen(false);
                  if (onEnterKeyPress) setTimeout(() => onEnterKeyPress(), 50);
                }}
                onMouseEnter={() => setHighlightedIndex(index)}
              >
                {opt}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// --- MAIN COMPONENT ---
export default function DispatchAndReturn() {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
  const navigate = useNavigate();
  
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [records, setRecords] = useState([]);
  const [pendingRecords, setPendingRecords] = useState([]);
  const [editingQueueIndex, setEditingQueueIndex] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const fileInputRef = useRef(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || false;
  });

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const initialFormState = {
    date: new Date().toISOString().split('T')[0],
    dispatches: [{ invoiceNo: '', teaType: '', weight: '' }],
    localSales: [{ teaType: '', weight: '' }],
    returns: [{ teaType: '', amount: '' }], 
    sellingRemark: '', 
    totalPacks: '', 
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    if (formData.date) {
      const selectedDateMonth = formData.date.substring(0, 7); 
      if (selectedDateMonth !== selectedMonth) {
        setSelectedMonth(selectedDateMonth);
      }
    }
  }, [formData.date, selectedMonth]);

  const username = localStorage.getItem('username') || 'Unknown User';
  const userRole = localStorage.getItem('userRole') || '';
  const isViewer = userRole.toLowerCase() === 'viewer' || userRole.toLowerCase() === 'view';

  const totalDispatch = formData.dispatches.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
  const totalLocalSale = formData.localSales.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
  const totalReturn = formData.returns.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  
  const calculatedTotalOut = totalDispatch + totalLocalSale;

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const fetchFactoryData = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BACKEND_URL}/api/factory-logs?month=${selectedMonth}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records || []);
      }
    } catch (error) {
      toast.error("Network error fetching previous records.");
    }
  };

  useEffect(() => {
    fetchFactoryData();
  }, [selectedMonth]);

  const handleArrayChange = (category, index, field, value) => {
    const updatedArray = [...formData[category]];
    updatedArray[index][field] = value;
    setFormData({ ...formData, [category]: updatedArray });
  };

  const addArrayItem = (category, defaultObj) => {
    setFormData({ ...formData, [category]: [...formData[category], defaultObj] });
  };

  const removeArrayItem = (category, index) => {
    const updatedArray = formData[category].filter((_, i) => i !== index);
    setFormData({ ...formData, [category]: updatedArray });
  };

 // =========================================================================
  // 💡 PDF AUTO-PARSING AND EXTRACTION LOGIC
  // =========================================================================
  const loadPdfJs = async () => {
    if (window.pdfjsLib) return window.pdfjsLib;
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error("Failed to load PDF processing library."));
      document.head.appendChild(script);
    });
  };

  const handlePdfUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (file.type !== 'application/pdf') {
        toast.error(`"${file.name}" is not a valid PDF file.`);
        return;
      }
    }

    setIsUploadingPdf(true);
    const toastId = toast.loading(`Processing ${files.length} PDF file(s)...`);

    try {
      const pdfjs = await loadPdfJs();
      const groupedDataByDate = {}; 
      const packingDataByDate = {}; 
      
      let totalExtractedInvoices = 0;
      let duplicateCount = 0; 

      const existingPendingInvoices = pendingRecords.flatMap(r => r.dispatches.map(d => d.invoiceNo?.trim()).filter(Boolean));
      const existingDbInvoices = records.flatMap(r => (r.dispatches || []).map(d => d.invoiceNo?.trim()).filter(inv => inv && inv !== 'N/A'));
      const allExistingInvoices = new Set([...existingPendingInvoices, ...existingDbInvoices]);

      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

        let fileDate = null;
        let lowestY = Infinity;
        const currentFileDispatches = [];
        
        let sellingRemark = "";
        let totalPacks = 0;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          const textItems = textContent.items;
          
         
          const fullPageTextUpper = textItems.map(t => t.str).join(" ").toUpperCase();
          if (fullPageTextUpper.includes("ATHUKORALA GROUP SUPER")) {
              sellingRemark = "SUPER";
          } else if (fullPageTextUpper.includes("ATHUKORALA GROUP")) {
              sellingRemark = "ATHUKORALA GROUP";
          }

          const rows = [];
          textItems.forEach(item => {
            const text = item.str.trim();
            if (!text) return;
            const x = item.transform[4];
            const y = Math.round(item.transform[5]);

            const dateMatch = text.match(/\b(\d{2})[\/\-](\d{2})[\/\-](\d{4})\b/);
            if (dateMatch) {
                if (y < lowestY) {
                    lowestY = y;
                    const [_, dd, mm, yyyy] = dateMatch;
                    fileDate = `${yyyy}-${mm}-${dd}`;
                }
            }

            let row = rows.find(r => Math.abs(r.y - y) <= 4);
            if (!row) {
              row = { y, items: [] };
              rows.push(row);
            }
            row.items.push({ x, text });
          });

          rows.sort((a, b) => b.y - a.y);
          rows.forEach(r => r.items.sort((a, b) => a.x - b.x));

          for (const r of rows) {
            const texts = r.items.map(i => i.text);
            
            // 💡 Extract Total Packs
            if (texts[0]?.toUpperCase() === 'TOTAL' && texts.length >= 2) {
                const val = parseInt(texts[1].replace(/,/g, ''), 10);
                if (!isNaN(val)) totalPacks = val;
            }

            if (texts.length < 5) continue;
            const firstCol = texts[0];
            if (!/^\d{4,8}$/.test(firstCol) || firstCol.toLowerCase().includes("total")) continue;

            const invoiceNo = firstCol;
            let weight = '';
            let teaType = '';

            if (texts.length >= 8) {
              weight = texts[6];
              let candidateGrade = texts[7];
              if (texts[8] && (texts[8].toUpperCase() === 'SP' || texts[8].toUpperCase() === '1' || texts[8].toUpperCase() === 'EX SP')) {
                candidateGrade += ' ' + texts[8];
              }

              const matchedGrade = teaTypeOptions.find(opt => opt.toLowerCase() === candidateGrade.toLowerCase());
              teaType = matchedGrade || candidateGrade.toUpperCase();
            }

            if (invoiceNo && (weight || teaType)) {
              if (allExistingInvoices.has(invoiceNo)) {
                duplicateCount++;
              } else {
                currentFileDispatches.push({
                  invoiceNo: invoiceNo,
                  teaType: teaType,
                  weight: weight ? String(Number(weight.replace(/,/g, '')) || weight) : ''
                });
                allExistingInvoices.add(invoiceNo); 
              }
            }
          }
        }

        const finalDate = fileDate || formData.date;

        console.log("--- PDF Parsing Debug ---");
        console.log("Date:", finalDate);
        console.log("Selling Remark Identified:", sellingRemark);
        console.log("Total Packs Found:", totalPacks);

        // Map packing data to the correct date
        if (!packingDataByDate[finalDate]) {
            packingDataByDate[finalDate] = { agSuper: 0, aGroup: 0, sampleBags: 0 };
        }
        if (sellingRemark === "SUPER") {
            packingDataByDate[finalDate].agSuper += totalPacks;
        } else if (sellingRemark === "ATHUKORALA GROUP") {
            packingDataByDate[finalDate].aGroup += totalPacks;
        }
        // 1 sample bag used per invoice table row
        packingDataByDate[finalDate].sampleBags += currentFileDispatches.length;

        if (currentFileDispatches.length > 0) {
            if (!groupedDataByDate[finalDate]) {
                groupedDataByDate[finalDate] = [];
            }
            groupedDataByDate[finalDate].push(...currentFileDispatches);
            totalExtractedInvoices += currentFileDispatches.length;
        }
      }

      const datesFound = Object.keys(groupedDataByDate);

      if (datesFound.length === 0 && duplicateCount > 0) {
        toast.error(`Found ${duplicateCount} duplicate invoice(s), but no new records to add.`, { id: toastId });
      } else if (datesFound.length === 0) {
        toast.error("No valid dispatch invoice rows found in the uploaded PDF(s).", { id: toastId });
      } else if (datesFound.length === 1) {
        const singleDate = datesFound[0];
        setFormData(prev => ({
          ...prev,
          date: singleDate,
          dispatches: [...prev.dispatches.filter(d => d.invoiceNo || d.teaType || d.weight), ...groupedDataByDate[singleDate]]
        }));
        
        handleDirectQueuePush(singleDate, groupedDataByDate[singleDate], packingDataByDate[singleDate]);
        
        const dupMsg = duplicateCount > 0 ? ` (Ignored ${duplicateCount} duplicates)` : '';
        toast.success(`Imported ${totalExtractedInvoices} items & Packing Data for ${singleDate}!${dupMsg}`, { id: toastId });
      } else {
        const newQueueItems = [];
        
        datesFound.forEach(dateStr => {
            const dispatchesForDate = groupedDataByDate[dateStr];
            const existingRecord = records.find(r => r.date.split('T')[0] === dateStr);
            const dbDispatches = (existingRecord?.dispatches || []).map(d => ({ ...d, _fromDb: true }));
            const mergedDispatches = [...dbDispatches, ...dispatchesForDate];
            const mergedLocalSales = existingRecord?.localSales?.length ? existingRecord.localSales.map(l => ({ ...l, _fromDb: true })) : [{ teaType: '', weight: '' }];
            const mergedReturns = existingRecord?.returns?.length ? existingRecord.returns.map(r => ({ ...r, _fromDb: true })) : [{ teaType: '', amount: '' }];

            const tDisp = mergedDispatches.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
            const tLocSale = mergedLocalSales.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
            const tRet = mergedReturns.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

            newQueueItems.push({
              date: dateStr,
              dispatches: mergedDispatches,
              localSales: mergedLocalSales,
              returns: mergedReturns,
              calculatedTotalOut: tDisp + tLocSale,
              totalDispatch: tDisp,
              totalLocalSale: tLocSale,
              totalReturn: tRet,
              greenLeafToday: existingRecord ? (existingRecord.greenLeaf?.today || existingRecord.greenLeafToday || 0) : 0, 
              agSuperReceived: packingDataByDate[dateStr]?.agSuper || 0,
              aGroupReceived: packingDataByDate[dateStr]?.aGroup || 0,
              sampleBagsUsed: packingDataByDate[dateStr]?.sampleBags || 0,
            });
        });

        setPendingRecords(prev => {
             const existingDates = prev.map(p => p.date);
             const uniqueNewItems = newQueueItems.filter(n => !existingDates.includes(n.date));
             
             if(uniqueNewItems.length < newQueueItems.length) {
                 setTimeout(() => toast.error("Some dates were already in the queue and were skipped."), 1000);
             }
             return [...prev, ...uniqueNewItems];
        });

        const dupMsg = duplicateCount > 0 ? ` (Ignored ${duplicateCount} duplicates)` : '';
        toast.success(`Grouped ${totalExtractedInvoices} items and Packing data into Queue!${dupMsg}`, { id: toastId, duration: 5000 });
      }

    } catch (error) {
      console.error("Multiple PDF Parsing Error:", error);
      toast.error("Failed to parse one or more PDF files.", { id: toastId });
    } finally {
      setIsUploadingPdf(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 💡 UPDATED HELPER for single date push (merges if date already exists in queue)
  const handleDirectQueuePush = (dateStr, dispatches, packingData) => {
    const existingRecord = records.find(r => r.date.split('T')[0] === dateStr);
    const agSuperAdd = packingData?.agSuper || 0;
    const aGroupAdd = packingData?.aGroup || 0;
    const sampleBagsAdd = packingData?.sampleBags || 0;

    setPendingRecords(prev => {
      const existingIndex = prev.findIndex(r => r.date === dateStr);

      if (existingIndex !== -1) {
        // Date already in queue -> Merge dispatches & add packing counts
        const updated = [...prev];
        const target = updated[existingIndex];
        const mergedDispatches = [...target.dispatches, ...dispatches];
        const tDisp = mergedDispatches.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);

        updated[existingIndex] = {
          ...target,
          dispatches: mergedDispatches,
          totalDispatch: tDisp,
          calculatedTotalOut: tDisp + (target.totalLocalSale || 0),
          agSuperReceived: (target.agSuperReceived || 0) + agSuperAdd,
          aGroupReceived: (target.aGroupReceived || 0) + aGroupAdd,
          sampleBagsUsed: (target.sampleBagsUsed || 0) + sampleBagsAdd,
        };
        return updated;
      }

      // Date not in queue -> Create new queue item
      const dbDispatches = (existingRecord?.dispatches || []).map(d => ({ ...d, _fromDb: true }));
      const mergedDispatches = [...dbDispatches, ...dispatches];
      const tDisp = mergedDispatches.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);

      const newRecord = {
        date: dateStr,
        dispatches: mergedDispatches,
        localSales: [{ teaType: '', weight: '' }],
        returns: [{ teaType: '', amount: '' }],
        totalDispatch: tDisp,
        totalLocalSale: 0,
        totalReturn: 0,
        calculatedTotalOut: tDisp,
        greenLeafToday: existingRecord ? (existingRecord.greenLeaf?.today || existingRecord.greenLeafToday || 0) : 0,
        agSuperReceived: agSuperAdd,
        aGroupReceived: aGroupAdd,
        sampleBagsUsed: sampleBagsAdd,
      };

      return [...prev, newRecord];
    });

    setFormData(prev => ({ ...prev, dispatches: [{ invoiceNo: '', teaType: '', weight: '' }] }));
  };

  // =========================================================================
  // 💡 FORM SUBMIT LOGIC (Safely Merge with Database Records)
  // =========================================================================
  const handleAddToList = (e) => {
    e.preventDefault();
    if (isViewer) {
      toast.error("Viewers cannot add records.");
      return;
    }

    const currentInvoices = formData.dispatches
      .map(d => d.invoiceNo?.trim())
      .filter(inv => inv !== ''); 

    const uniqueCurrentInvoices = new Set(currentInvoices);
    if (uniqueCurrentInvoices.size !== currentInvoices.length) {
      toast.error("Duplicate Invoice Numbers found in the current form!");
      return;
    }

    const pendingInvoices = pendingRecords.flatMap(r => 
      r.dispatches.map(d => d.invoiceNo?.trim()).filter(inv => inv !== '')
    );
    if (currentInvoices.some(inv => pendingInvoices.includes(inv))) {
      toast.error("One or more Invoice Numbers already exist in the pending queue!");
      return;
    }

    const dbInvoices = records.flatMap(r => 
      (r.dispatches || []).map(d => d.invoiceNo?.trim()).filter(inv => inv && inv !== 'N/A')
    );
    if (currentInvoices.some(inv => dbInvoices.includes(inv))) {
      toast.error("One or more Invoice Numbers already exist in the database!");
      return;
    }

    const isAlreadyInQueue = pendingRecords.some(r => r.date === formData.date);
    if (isAlreadyInQueue) {
      toast.error(`A record for ${formData.date} is already in the pending list!`);
      return;
    }

    const existingRecord = records.find(r => r.date.split('T')[0] === formData.date);

    const validNewDispatches = formData.dispatches.filter(d => Number(d.weight) > 0 || d.invoiceNo || d.teaType);
    const validNewLocalSales = formData.localSales.filter(l => Number(l.weight) > 0 || l.teaType);
    const validNewReturns = formData.returns.filter(r => Number(r.amount) > 0 || r.teaType);

    const dbDispatches = (existingRecord?.dispatches || []).map(d => ({ ...d, _fromDb: true }));
    const dbLocalSales = (existingRecord?.localSales || []).map(l => ({ ...l, _fromDb: true }));
    const dbReturns = (existingRecord?.returns || []).map(r => ({ ...r, _fromDb: true }));

    const mergedDispatches = [...dbDispatches, ...validNewDispatches];
    const mergedLocalSales = [...dbLocalSales, ...validNewLocalSales];
    const mergedReturns = [...dbReturns, ...validNewReturns];

    const newTotalDispatch = mergedDispatches.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    const newTotalLocalSale = mergedLocalSales.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    const newTotalReturn = mergedReturns.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const newCalculatedTotalOut = newTotalDispatch + newTotalLocalSale;

    // 💡 Manual Selling Mark & Total Packs ගණනය කිරීම
    const packsCount = Number(formData.totalPacks) || 0;
    const agSuperPacks = formData.sellingRemark === "SUPER" ? packsCount : 0;
    const aGroupPacks = formData.sellingRemark === "ATHUKORALA GROUP" ? packsCount : 0;
    const manualSampleBags = validNewDispatches.length;

    const newRecord = {
      ...formData,
      dispatches: mergedDispatches.length ? mergedDispatches : [{ invoiceNo: '', teaType: '', weight: '' }],
      localSales: mergedLocalSales.length ? mergedLocalSales : [{ teaType: '', weight: '' }],
      returns: mergedReturns.length ? mergedReturns : [{ teaType: '', amount: '' }],
      estateLeafToday: existingRecord?.greenLeaf?.estateLeaf?.today || 0,
      broughtLeafToday: existingRecord?.greenLeaf?.broughtLeaf?.today || 0,
      totalDispatch: newTotalDispatch,
      totalLocalSale: newTotalLocalSale,
      totalReturn: newTotalReturn,
      calculatedTotalOut: newCalculatedTotalOut,
      greenLeafToday: existingRecord ? (existingRecord.greenLeaf?.today || existingRecord.greenLeafToday || 0) : 0,    
      agSuperReceived: agSuperPacks,
      aGroupReceived: aGroupPacks,
      sampleBagsUsed: manualSampleBags
    };

    setPendingRecords([...pendingRecords, newRecord]);
    toast.success("Added to list securely without losing old data!");
    
    setFormData({ 
      ...initialFormState,
      date: formData.date
    });
  };

  const handleRemoveFromList = (indexToRemove) => {
    setPendingRecords(pendingRecords.filter((_, index) => index !== indexToRemove));
    if (editingQueueIndex === indexToRemove) {
      setEditingQueueIndex(null);
      setEditDraft(null);
    } else if (editingQueueIndex !== null && editingQueueIndex > indexToRemove) {
      setEditingQueueIndex(editingQueueIndex - 1);
    }
  };

  // --- QUEUE RECORD EDITING HELPERS (for PDF-uploaded or queued entries before saving) ---
  const recalculateQueueTotals = (draft) => {
    const tDisp = (draft.dispatches || []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    const tLocSale = (draft.localSales || []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    const tRet = (draft.returns || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    return {
      ...draft,
      totalDispatch: tDisp,
      totalLocalSale: tLocSale,
      totalReturn: tRet,
      calculatedTotalOut: tDisp + tLocSale,
    };
  };

  const applyQueueDateSwitch = (record, newDate) => {
    const existingRecord = records.find(r => r.date.split('T')[0] === newDate);
    const ownDispatches = (record.dispatches || []).filter(d => !d._fromDb);
    const dbDispatches = (existingRecord?.dispatches || []).map(d => ({ ...d, _fromDb: true }));
    const nextDispatches = [...dbDispatches, ...ownDispatches];

    const ownLocalSales = (record.localSales || []).filter(l => !l._fromDb);
    const dbLocalSales = (existingRecord?.localSales || []).map(l => ({ ...l, _fromDb: true }));
    const nextLocalSales = [...dbLocalSales, ...ownLocalSales];

    const ownReturns = (record.returns || []).filter(r => !r._fromDb);
    const dbReturns = (existingRecord?.returns || []).map(r => ({ ...r, _fromDb: true }));
    const nextReturns = [...dbReturns, ...ownReturns];

    return recalculateQueueTotals({
      ...record,
      date: newDate,
      dispatches: nextDispatches.length ? nextDispatches : [{ invoiceNo: '', teaType: '', weight: '' }],
      localSales: nextLocalSales.length ? nextLocalSales : [{ teaType: '', weight: '' }],
      returns: nextReturns.length ? nextReturns : [{ teaType: '', amount: '' }],
      estateLeafToday: existingRecord?.greenLeaf?.estateLeaf?.today ?? record.estateLeafToday ?? 0,
      broughtLeafToday: existingRecord?.greenLeaf?.broughtLeaf?.today ?? record.broughtLeafToday ?? 0,
      greenLeafToday: existingRecord ? (existingRecord.greenLeaf?.today || existingRecord.greenLeafToday || 0) : 0,
    });
  };

  const handleQueueQuickDateChange = (indexToUpdate, newDate) => {
    if (!newDate) return;
    if (pendingRecords.some((r, idx) => idx !== indexToUpdate && r.date === newDate)) {
      toast.error(`A record for ${newDate} is already in the queue!`);
      return;
    }
    setPendingRecords(prev =>
      prev.map((rec, idx) => (idx === indexToUpdate ? applyQueueDateSwitch(rec, newDate) : rec))
    );
    toast.success(`Updated date to ${newDate}`);
  };

  const openQueueEditor = (index) => {
    const rec = pendingRecords[index];
    setEditingQueueIndex(index);
    setEditDraft({
      ...rec,
      dispatches: (rec.dispatches || []).length
        ? rec.dispatches.map(d => ({ ...d }))
        : [{ invoiceNo: '', teaType: '', weight: '' }],
      localSales: (rec.localSales || []).length
        ? rec.localSales.map(l => ({ ...l }))
        : [{ teaType: '', weight: '' }],
      returns: (rec.returns || []).length
        ? rec.returns.map(r => ({ ...r }))
        : [{ teaType: '', amount: '' }],
      agSuperReceived: rec.agSuperReceived || 0,
      aGroupReceived: rec.aGroupReceived || 0,
      sampleBagsUsed: rec.sampleBagsUsed || 0,
    });
  };

  const handleEditDraftDateChange = (newDate) => {
    if (!editDraft || !newDate) {
      setEditDraft(prev => (prev ? { ...prev, date: newDate } : prev));
      return;
    }
    setEditDraft(prev => applyQueueDateSwitch(prev, newDate));
  };

  const handleEditDraftArrayChange = (category, idx, field, value) => {
    setEditDraft(prev => {
      const updated = prev[category].map((item, i) => (i === idx ? { ...item, [field]: value } : item));
      return recalculateQueueTotals({ ...prev, [category]: updated });
    });
  };

  const handleAddEditDraftRow = (category, defaultObj) => {
    setEditDraft(prev => {
      const next = {
        ...prev,
        [category]: [...prev[category], defaultObj],
        ...(category === 'dispatches' ? { sampleBagsUsed: (Number(prev.sampleBagsUsed) || 0) + 1 } : {}),
      };
      return recalculateQueueTotals(next);
    });
  };

  const handleRemoveEditDraftRow = (category, idx) => {
    setEditDraft(prev => {
      const removedItem = prev[category][idx];
      const remaining = prev[category].filter((_, i) => i !== idx);
      const nextSample =
        category === 'dispatches' && !removedItem?._fromDb
          ? Math.max(0, (Number(prev.sampleBagsUsed) || 0) - 1)
          : prev.sampleBagsUsed;
      return recalculateQueueTotals({
        ...prev,
        [category]: remaining,
        sampleBagsUsed: nextSample,
      });
    });
  };

  const handleSaveQueueEdit = (e) => {
    e.preventDefault();
    if (!editDraft) return;
    if (!editDraft.date) {
      toast.error("Please select a valid date.");
      return;
    }
    if (pendingRecords.some((r, idx) => idx !== editingQueueIndex && r.date === editDraft.date)) {
      toast.error(`A record for ${editDraft.date} is already in the queue!`);
      return;
    }

    const cleanedDraft = recalculateQueueTotals({
      ...editDraft,
      dispatches: editDraft.dispatches.length ? editDraft.dispatches : [{ invoiceNo: '', teaType: '', weight: '' }],
      localSales: editDraft.localSales.length ? editDraft.localSales : [{ teaType: '', weight: '' }],
      returns: editDraft.returns.length ? editDraft.returns : [{ teaType: '', amount: '' }],
      agSuperReceived: Number(editDraft.agSuperReceived) || 0,
      aGroupReceived: Number(editDraft.aGroupReceived) || 0,
      sampleBagsUsed: Number(editDraft.sampleBagsUsed) || 0,
    });

    setPendingRecords(prev => prev.map((rec, idx) => (idx === editingQueueIndex ? cleanedDraft : rec)));
    setEditingQueueIndex(null);
    setEditDraft(null);
    toast.success("Queue record updated! Click Save Records when ready.");
  };

  const handleSaveAll = async () => {
    if (pendingRecords.length === 0) return;
    setIsSavingAll(true);
    const toastId = toast.loading(`Saving ${pendingRecords.length} records...`);

    try {
      const token = localStorage.getItem('token');
      const authHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };

      for (const record of pendingRecords) {
        // --- 1. SAVE DISPATCH DATA ---
        const payload = {
          date: record.date,
          estateLeafToday: Number(record.estateLeafToday) || 0,
          broughtLeafToday: Number(record.broughtLeafToday) || 0,
          greenLeafToday: Number(record.greenLeafToday) || 0,
          dispatch: Number(record.totalDispatch) || 0,
          localSaleAndGratis: Number(record.totalLocalSale) || 0,
          returnAmount: Number(record.totalReturn) || 0,
          dispatches: record.dispatches
            .filter(d => Number(d.weight) > 0 || d.invoiceNo || d.teaType)
            .map(d => ({
              invoiceNo: d.invoiceNo || "N/A",
              teaType: d.teaType || "N/A",
              weight: Number(d.weight) || 0
            })),
          localSales: record.localSales
            .filter(l => Number(l.weight) > 0 || l.teaType)
            .map(l => ({
              teaType: l.teaType || "N/A",
              weight: Number(l.weight) || 0
            })),
          returns: record.returns
            .filter(r => Number(r.amount) > 0 || r.teaType)
            .map(r => ({
              teaType: r.teaType || "N/A",
              amount: Number(r.amount) || 0
            })),
          username: username
        };

        const res = await fetch(`${BACKEND_URL}/api/factory-logs`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Failed to save dispatch record for ${record.date}`);
        }

       // --- 2. SAVE FACTORY PACKING DATA ---
        const sampleBagsToUse = record.sampleBagsUsed || 0;
        if (record.agSuperReceived > 0 || record.aGroupReceived > 0 || sampleBagsToUse > 0) {
            const packingPayload = {
                date: record.date,
                agSuper: { used: record.agSuperReceived || 0 },
                aGroup: { used: record.aGroupReceived || 0 },
                sampleBags: { used: sampleBagsToUse },
                isDispatchUpdate: true
            };

            console.log("Sending Packing Payload:", packingPayload);

            const packingRes = await fetch(`${BACKEND_URL}/api/factory-packs`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify(packingPayload)
            });

            if (!packingRes.ok) {
                const packErr = await packingRes.json().catch(() => ({}));
                console.error("Packing Save Error:", packErr);
                toast.error(`Packing save failed: ${packErr.message || 'Unknown error'}`);
            } else {
                window.dispatchEvent(new CustomEvent("factoryPackingUpdated"));
                console.log("Packing Data Saved Successfully!");
            }
        }
        
      }

      toast.success("Dispatch & Packing records saved successfully!", { id: toastId });
      setPendingRecords([]);
      navigate("/factory/view");
    } catch (error) {
      console.error("Save Error:", error);
      toast.error(error.message || "Error saving records.", { id: toastId, duration: 6000 });
    } finally {
      setIsSavingAll(false);
    }
  };

  const focusNextInput = (nextId) => {
    const nextInput = document.getElementById(nextId);
    if (nextInput) {
      nextInput.focus();
    }
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 md:p-8 font-sans transition-colors duration-300 bg-[#f3faf7] dark:bg-gray-900">
      <div className="max-w-[1200px] mx-auto">
        
        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-sm border bg-[#f0fdfa] dark:bg-teal-900/30 border-[#99f6e4] dark:border-teal-800 text-[#0d5e4d] dark:text-teal-400 transition-colors">
              <Package size={32} />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0d5e4d] dark:text-teal-400 transition-colors">Dispatch & Returns</h2>
              <p className="font-semibold mt-1 uppercase tracking-wider text-sm text-[#0f766e] dark:text-teal-500 transition-colors">Daily Outgoing Logs</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* FORM SIDE */}
          <div className="lg:col-span-7 space-y-6">
            <form 
              onSubmit={handleAddToList} 
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}
              className="bg-white dark:bg-gray-800 p-5 sm:p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors"
            >
               {/* 💡 Upload PDF Button */}
              <div className="flex justify-end w-full mb-2">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handlePdfUpload} 
                  accept="application/pdf" 
                  multiple
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPdf || isViewer}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-50"
                  title="Upload Tea Invoice PDF to auto-fill"
                >
                  {isUploadingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
                  {isUploadingPdf ? "Reading PDF..." : "Upload Invoice PDF"}
                </button>
              </div>
              
              <div className="mb-6 pb-6 border-b border-gray-100 dark:border-gray-700">
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Record Date</label>
                <input 
                  type="date" name="date" value={formData.date} 
                  onChange={(e) => setFormData({...formData, date: e.target.value})} required 
                  className={inputStyles}
                  onKeyDown={(e) => {
                    if(e.key === "Enter"){
                      e.preventDefault();
                      focusNextInput('dispatch-invoice-0');
                    }
                  }}
                />
              </div>

              {/* 1. DISPATCH SECTION */}
              <div className="bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm mb-6 transition-colors">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300"><Truck size={18}/></div>
                    <h3 className="text-lg font-bold text-[#0f766e] dark:text-teal-400">Dispatch Details</h3>
                  </div>

                </div>
                
                {formData.dispatches.map((dispatchItem, index) => (
                  <div key={index} className="relative mb-5 pb-5 border-b border-gray-200 dark:border-gray-700/60 border-dashed last:border-0 last:mb-0 last:pb-0">
                    
                    {formData.dispatches.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeArrayItem('dispatches', index)}
                        className="absolute -top-1 right-0 text-red-400 hover:text-red-600 dark:hover:text-red-400 p-1 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 shadow-sm z-10 transition-colors"
                        title="Remove dispatch"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 mt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Invoice No.</label>
                        <input 
                          id={`dispatch-invoice-${index}`}
                          type="text" 
                          value={dispatchItem.invoiceNo} 
                          onChange={(e) => handleArrayChange('dispatches', index, 'invoiceNo', e.target.value)} 
                          placeholder="Enter Invoice Number" className={inputStyles} 
                          autoFocus={index > 0 && index === formData.dispatches.length - 1}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              focusNextInput(`dispatch-tea-${index}`);
                            }
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tea Type</label>
                        <TeaTypeAutocomplete
                          id={`dispatch-tea-${index}`}
                          name={`dispatchTeaType-${index}`}
                          value={dispatchItem.teaType}
                          onChange={(e) => handleArrayChange('dispatches', index, 'teaType', e.target.value)}
                          placeholder="E.g. BOPF, Pekoe"
                          onEnterKeyPress={() => focusNextInput(`dispatch-weight-${index}`)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Total Gross Weight (kg)</label>
                      <input 
                        id={`dispatch-weight-${index}`}
                        type="number" step="0.01" min="0" 
                        value={dispatchItem.weight} 
                        onChange={(e) => handleArrayChange('dispatches', index, 'weight', e.target.value)} 
                        onWheel={(e) => e.target.blur()} placeholder="0.00 kg" className={inputStyles} 
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault(); 
                            if (dispatchItem.invoiceNo || dispatchItem.teaType || dispatchItem.weight) {
                              addArrayItem('dispatches', { invoiceNo: '', teaType: '', weight: '' });
                            }
                          }
                        }}
                      />
                    </div>
                  </div>
                ))}

                {/* 💡 Selling Mark & Total Packs (Same as PDF) */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-1.5">
                      Selling Mark (Packing Category)
                    </label>
                    <select
                      value={formData.sellingRemark}
                      onChange={(e) => setFormData({ ...formData, sellingRemark: e.target.value })}
                      className={inputStyles}
                    >
                      <option value="">-- Select Category --</option>
                      <option value="SUPER">ATHUKORALA GROUP SUPER</option>
                      <option value="ATHUKORALA GROUP">ATHUKORALA GROUP</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1.5">
                      Total Packs (Bags)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.totalPacks}
                      onChange={(e) => setFormData({ ...formData, totalPacks: e.target.value })}
                      onWheel={(e) => e.target.blur()}
                      placeholder="0"
                      className={inputStyles}
                    />
                  </div>
                </div>

                <button 
                  type="button" 
                  onClick={() => addArrayItem('dispatches', { invoiceNo: '', teaType: '', weight: '' })}
                  className="mt-2 w-full py-2.5 rounded-xl border-2 border-dashed border-teal-200 dark:border-teal-800/50 text-teal-600 dark:text-teal-400 font-bold flex items-center justify-center gap-2 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors text-sm"
                >
                  <PlusCircle size={16} /> Add New Dispatch
                </button>                            
              </div>

              {/* 2. LOCAL SALES SECTION */}
              <div className="bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm mb-6 transition-colors">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-[#b45309] dark:text-orange-400 border-b border-gray-200 dark:border-gray-700 pb-3">
                  <div className="p-1.5 rounded-lg bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300"><Store size={18}/></div>
                  Local Sales Details
                </h3>
                
                {formData.localSales.map((saleItem, index) => (
                   <div key={index} className="relative mb-5 pb-5 border-b border-gray-200 dark:border-gray-700/60 border-dashed last:border-0 last:mb-0 last:pb-0">
                    
                    {formData.localSales.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeArrayItem('localSales', index)}
                        className="absolute -top-1 right-0 text-red-400 hover:text-red-600 dark:hover:text-red-400 p-1 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 shadow-sm z-10 transition-colors"
                        title="Remove local sale"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tea Type</label>
                        <TeaTypeAutocomplete
                          id={`localSale-tea-${index}`}
                          name={`localSaleTeaType-${index}`}
                          value={saleItem.teaType}
                          onChange={(e) => handleArrayChange('localSales', index, 'teaType', e.target.value)}
                          placeholder="E.g. Dust, Fannings"
                          autoFocus={index > 0 && index === formData.localSales.length - 1}
                          onEnterKeyPress={() => focusNextInput(`localSale-weight-${index}`)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Total Qty (kg)</label>
                        <input 
                          id={`localSale-weight-${index}`}
                          type="number" step="0.01" min="0" 
                          value={saleItem.weight} 
                          onChange={(e) => handleArrayChange('localSales', index, 'weight', e.target.value)} 
                          onWheel={(e) => e.target.blur()} placeholder="0.00 kg" className={inputStyles} 
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault(); 
                              if (saleItem.teaType || saleItem.weight) {
                                addArrayItem('localSales', { teaType: '', weight: '' });
                              }
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button 
                  type="button" 
                  onClick={() => addArrayItem('localSales', { teaType: '', weight: '' })}
                  className="mt-2 w-full py-2.5 rounded-xl border-2 border-dashed border-orange-200 dark:border-orange-800/40 text-orange-600 dark:text-orange-400 font-bold flex items-center justify-center gap-2 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors text-sm"
                >
                  <PlusCircle size={16} /> Add New Local Sale
                </button>
              </div>

              {/* TOTAL OUT SUMMARY */}
              <div className="mb-6 p-4 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Total Out (All Dispatches + Local Sales)</label>
                <div className="w-full text-xl flex items-center font-black text-gray-800 dark:text-gray-200 transition-colors">
                  {calculatedTotalOut > 0 ? calculatedTotalOut.toFixed(2) : '0.00'} <span className="text-sm text-gray-500 ml-1">kg</span>
                </div>
              </div>

              {/* 3. RETURNS SECTION */}
              <div className="bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm mb-6 transition-colors">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700 pb-3">
                  <div className="p-1.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"><RefreshCcw size={18}/></div> 
                  Returns
                </h3>
                
                {formData.returns.map((returnItem, index) => (
                  <div key={index} className="relative mb-5 pb-5 border-b border-gray-200 dark:border-gray-700/60 border-dashed last:border-0 last:mb-0 last:pb-0">
                    
                    {formData.returns.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeArrayItem('returns', index)}
                        className="absolute -top-1 right-0 text-red-400 hover:text-red-600 dark:hover:text-red-400 p-1 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 shadow-sm z-10 transition-colors"
                        title="Remove return"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tea Type</label>
                        <TeaTypeAutocomplete
                          id={`return-tea-${index}`}
                          name={`returnTeaType-${index}`}
                          value={returnItem.teaType}
                          onChange={(e) => handleArrayChange('returns', index, 'teaType', e.target.value)}
                          placeholder="E.g. BOPF, Pekoe"
                          autoFocus={index > 0 && index === formData.returns.length - 1}
                          onEnterKeyPress={() => focusNextInput(`return-weight-${index}`)}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Return Amount (kg)</label>
                        <input 
                          id={`return-weight-${index}`}
                          type="number" step="0.01" min="0" 
                          value={returnItem.amount} 
                          onChange={(e) => handleArrayChange('returns', index, 'amount', e.target.value)} 
                          onWheel={(e) => e.target.blur()} placeholder="0.00" className={inputStyles} 
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault(); 
                              if (returnItem.teaType || returnItem.amount) {
                                addArrayItem('returns', { teaType: '', amount: '' });
                              }
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button 
                  type="button" 
                  onClick={() => addArrayItem('returns', { teaType: '', amount: '' })}
                  className="mt-2 w-full py-2.5 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-bold flex items-center justify-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm"
                >
                  <PlusCircle size={16} /> Add New Return
                </button>
              </div>

              <button 
                type="submit" 
                disabled={isViewer} 
                className="w-full py-4 rounded-2xl text-white font-black text-lg uppercase tracking-wider flex justify-center items-center gap-2 shadow-lg transition-all hover:-translate-y-0.5 bg-gradient-to-br from-[#163d2e] via-[#0d5e4d] to-[#0f766e] dark:from-teal-700 dark:via-teal-600 dark:to-teal-800 disabled:opacity-50"
              >
                <PlusCircle size={22} /> Add to Queue
              </button> 
            </form>
          </div>

          {/* QUEUE SIDE */}
          <div className="lg:col-span-5 flex flex-col h-full max-h-[85vh]">
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 flex-1 flex flex-col overflow-hidden sticky top-6 transition-colors">
              
              <div className="bg-gray-50 dark:bg-gray-800/80 p-5 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white dark:bg-gray-700 shadow-sm border border-gray-100 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">
                    <ListChecks size={18} />
                  </div>
                  <h3 className="font-bold text-gray-800 dark:text-gray-200">Dispatch Queue</h3>
                </div>
                <span className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-black px-3 py-1 rounded-full">
                  {pendingRecords.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50 dark:bg-gray-900/30">
                {pendingRecords.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-10">
                    <p className="text-sm font-bold">Queue is empty</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingRecords.map((item, index) => (
                      <div key={index} className="bg-white dark:bg-gray-800 p-4 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm relative group transition-colors">
                        
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-1.5 bg-teal-50/70 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800/50 rounded-lg px-2 py-1">
                            <Calendar size={13} className="text-teal-600 dark:text-teal-400 shrink-0" />
                            <input
                              type="date"
                              value={item.date}
                              onChange={(e) => handleQueueQuickDateChange(index, e.target.value)}
                              className="bg-transparent text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer"
                              title="Edit record date"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openQueueEditor(index)}
                              className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/50 rounded-lg transition-colors"
                              title="Edit queued data before saving"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button 
                              type="button"
                              onClick={() => handleRemoveFromList(index)} 
                              className="text-gray-400 hover:text-red-500 bg-white dark:bg-gray-700 p-1.5 rounded-lg border border-gray-100 dark:border-gray-600 transition-colors"
                              title="Remove from queue"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3">
                          
                          <div className="text-xs font-medium text-gray-600 dark:text-gray-300 space-y-2 mb-1">
                            
                            {/* Dispatch Summaries */}
                            {item.totalDispatch > 0 && (
                              <div className="flex flex-col bg-teal-50/50 dark:bg-teal-900/10 p-2 rounded-lg border border-teal-100 dark:border-teal-800/30">
                                <div className="flex justify-between items-center text-[#0f766e] dark:text-teal-400 mb-1 border-b border-teal-200/50 dark:border-teal-800/50 pb-1">
                                  <span className="font-bold flex items-center gap-1"><Truck size={12}/> Dispatches</span>
                                  <span className="font-black">{item.totalDispatch.toFixed(2)} kg</span>
                                </div>
                                {item.dispatches.map((d, i) => (d.weight || d.invoiceNo) && (
                                  <div key={i} className="text-[10px] text-gray-500 dark:text-gray-400 flex justify-between pt-1">
                                    <span>{d.invoiceNo ? `Inv: ${d.invoiceNo}` : 'No Inv'} {d.teaType && `(${d.teaType})`}</span>
                                    <span className="font-semibold">{d.weight || '0'} kg</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {/* Local Sale Summaries */}
                            {item.totalLocalSale > 0 && (
                              <div className="flex flex-col bg-orange-50/50 dark:bg-orange-900/10 p-2 rounded-lg border border-orange-100 dark:border-orange-800/30">
                                <div className="flex justify-between items-center text-[#b45309] dark:text-orange-400 mb-1 border-b border-orange-200/50 dark:border-orange-800/50 pb-1">
                                  <span className="font-bold flex items-center gap-1"><Store size={12}/> Local Sales</span>
                                  <span className="font-black">{item.totalLocalSale.toFixed(2)} kg</span>
                                </div>
                                {item.localSales.map((l, i) => (l.weight || l.teaType) && (
                                  <div key={i} className="text-[10px] text-gray-500 dark:text-gray-400 flex justify-between pt-1">
                                    <span>{l.teaType ? `Type: ${l.teaType}` : 'Unspecified'}</span>
                                    <span className="font-semibold">{l.weight || '0'} kg</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          
                          <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-lg border border-gray-200 dark:border-gray-600 flex justify-between px-3 text-xs font-bold text-gray-800 dark:text-gray-200 transition-colors mt-1">
                            <span>Total Out:</span><span>{item.calculatedTotalOut.toFixed(2)} kg</span>
                          </div>
                          
                          {/* Packing Bags Summary */}
                          {(item.agSuperReceived > 0 || item.aGroupReceived > 0 || item.sampleBagsUsed > 0) && (
                            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                              {item.agSuperReceived > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                                  AG Super: {item.agSuperReceived}
                                </span>
                              )}
                              {item.aGroupReceived > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40">
                                  A Group: {item.aGroupReceived}
                                </span>
                              )}
                              {item.sampleBagsUsed > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40">
                                  Sample Bags: {item.sampleBagsUsed}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Returns Summary */}
                          {item.totalReturn > 0 && (
                            <div className="flex flex-col bg-blue-50/50 dark:bg-blue-900/20 p-2 rounded-lg border border-blue-100 dark:border-blue-800/50">
                              <div className="flex justify-between items-center text-blue-800 dark:text-blue-400 mb-1 border-b border-blue-200/50 dark:border-blue-800/50 pb-1 px-1">
                                <span className="font-bold text-xs">Total Returns</span>
                                <span className="font-black text-xs">{item.totalReturn.toFixed(2)} kg</span>
                              </div>
                              {item.returns.map((r, i) => (r.amount || r.teaType) && (
                                <div key={i} className="text-[10px] text-blue-600/70 dark:text-blue-300/70 flex justify-between pt-1 px-1">
                                  <span>{r.teaType ? `Type: ${r.teaType}` : 'Unspecified'}</span>
                                  <span className="font-semibold">{r.amount || '0'} kg</span>
                                </div>
                              ))}
                            </div>
                          )}

                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 transition-colors">
                <button 
                  onClick={handleSaveAll} 
                  disabled={isSavingAll || pendingRecords.length === 0} 
                  className={`w-full py-4 rounded-2xl font-black flex justify-center items-center gap-2 transition-all ${
                    isSavingAll || pendingRecords.length === 0 
                      ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-500 cursor-not-allowed' 
                      : 'text-white shadow-lg hover:-translate-y-0.5 bg-gradient-to-br from-[#163d2e] via-[#0d5e4d] to-[#0f766e] dark:from-teal-700 dark:via-teal-600 dark:to-teal-800'
                  }`}
                >
                  <Save size={18} /> {isSavingAll ? "Saving..." : `Save Records (${pendingRecords.length})`}
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* EDIT QUEUE RECORD MODAL */}
      {editDraft && editingQueueIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/90">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300">
                  <Pencil size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-800 dark:text-gray-100">Edit Queued Dispatch Data</h3>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Modify date, invoices, tea types, weights, or packing bags before saving.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setEditingQueueIndex(null); setEditDraft(null); }}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveQueueEdit} className="flex-1 overflow-y-auto p-6 space-y-6">
              <datalist id="queue-edit-tea-types">
                {teaTypeOptions.map(opt => <option key={opt} value={opt} />)}
              </datalist>
              {/* Record Date & Packing Bags */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-gray-50 dark:bg-gray-900/40 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Record Date</label>
                  <input
                    type="date"
                    value={editDraft.date}
                    onChange={(e) => handleEditDraftDateChange(e.target.value)}
                    required
                    className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm text-gray-700 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1.5">AG Super Bags</label>
                  <input
                    type="number"
                    min="0"
                    value={editDraft.agSuperReceived}
                    onChange={(e) => setEditDraft(prev => ({ ...prev, agSuperReceived: e.target.value }))}
                    onWheel={(e) => e.target.blur()}
                    className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm text-gray-700 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1.5">A Group Bags</label>
                  <input
                    type="number"
                    min="0"
                    value={editDraft.aGroupReceived}
                    onChange={(e) => setEditDraft(prev => ({ ...prev, aGroupReceived: e.target.value }))}
                    onWheel={(e) => e.target.blur()}
                    className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm text-gray-700 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1.5">Sample Bags</label>
                  <input
                    type="number"
                    min="0"
                    value={editDraft.sampleBagsUsed}
                    onChange={(e) => setEditDraft(prev => ({ ...prev, sampleBagsUsed: e.target.value }))}
                    onWheel={(e) => e.target.blur()}
                    className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm text-gray-700 dark:text-gray-200"
                  />
                </div>
              </div>

              {/* Dispatches */}
              <div className="bg-teal-50/40 dark:bg-teal-900/10 border border-teal-100 dark:border-teal-800/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-[#0f766e] dark:text-teal-400 flex items-center gap-2">
                    <Truck size={16} /> Dispatches ({(editDraft.totalDispatch || 0).toFixed(2)} kg)
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleAddEditDraftRow('dispatches', { invoiceNo: '', teaType: '', weight: '' })}
                    className="text-xs font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-teal-200 dark:border-teal-700 hover:bg-teal-50"
                  >
                    <PlusCircle size={13} /> Add Row
                  </button>
                </div>

                {editDraft.dispatches.map((d, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-gray-800 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div className="col-span-3">
                      <input
                        type="text"
                        value={d.invoiceNo || ''}
                        onChange={(e) => handleEditDraftArrayChange('dispatches', idx, 'invoiceNo', e.target.value)}
                        placeholder="Invoice No"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-5">
                      <input
                        type="text"
                        list="queue-edit-tea-types"
                        value={d.teaType || ''}
                        onChange={(e) => handleEditDraftArrayChange('dispatches', idx, 'teaType', e.target.value)}
                        placeholder="Tea Type"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={d.weight ?? ''}
                        onChange={(e) => handleEditDraftArrayChange('dispatches', idx, 'weight', e.target.value)}
                        onWheel={(e) => e.target.blur()}
                        placeholder="Weight kg"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveEditDraftRow('dispatches', idx)}
                        className="p-1.5 text-red-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Remove row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Local Sales */}
              <div className="bg-orange-50/40 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-[#b45309] dark:text-orange-400 flex items-center gap-2">
                    <Store size={16} /> Local Sales ({(editDraft.totalLocalSale || 0).toFixed(2)} kg)
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleAddEditDraftRow('localSales', { teaType: '', weight: '' })}
                    className="text-xs font-bold text-orange-700 dark:text-orange-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-orange-200 dark:border-orange-700 hover:bg-orange-50"
                  >
                    <PlusCircle size={13} /> Add Row
                  </button>
                </div>

                {editDraft.localSales.map((l, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-gray-800 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div className="col-span-7">
                      <input
                        type="text"
                        list="queue-edit-tea-types"
                        value={l.teaType || ''}
                        onChange={(e) => handleEditDraftArrayChange('localSales', idx, 'teaType', e.target.value)}
                        placeholder="Tea Type"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-4">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={l.weight ?? ''}
                        onChange={(e) => handleEditDraftArrayChange('localSales', idx, 'weight', e.target.value)}
                        onWheel={(e) => e.target.blur()}
                        placeholder="Weight kg"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveEditDraftRow('localSales', idx)}
                        className="p-1.5 text-red-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Remove row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Returns */}
              <div className="bg-blue-50/40 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-blue-800 dark:text-blue-400 flex items-center gap-2">
                    <RefreshCcw size={16} /> Returns ({(editDraft.totalReturn || 0).toFixed(2)} kg)
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleAddEditDraftRow('returns', { teaType: '', amount: '' })}
                    className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-blue-200 dark:border-blue-700 hover:bg-blue-50"
                  >
                    <PlusCircle size={13} /> Add Row
                  </button>
                </div>

                {editDraft.returns.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-gray-800 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div className="col-span-7">
                      <input
                        type="text"
                        list="queue-edit-tea-types"
                        value={r.teaType || ''}
                        onChange={(e) => handleEditDraftArrayChange('returns', idx, 'teaType', e.target.value)}
                        placeholder="Tea Type"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-4">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={r.amount ?? ''}
                        onChange={(e) => handleEditDraftArrayChange('returns', idx, 'amount', e.target.value)}
                        onWheel={(e) => e.target.blur()}
                        placeholder="Amount kg"
                        className="w-full p-2 text-xs font-bold bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveEditDraftRow('returns', idx)}
                        className="p-1.5 text-red-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Remove row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm font-black text-gray-700 dark:text-gray-200">
                  Total Out: <span className="text-teal-700 dark:text-teal-400">{(editDraft.calculatedTotalOut || 0).toFixed(2)} kg</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => { setEditingQueueIndex(null); setEditDraft(null); }}
                    className="px-4 py-2.5 rounded-xl font-bold text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl font-black text-sm text-white bg-gradient-to-br from-[#163d2e] via-[#0d5e4d] to-[#0f766e] hover:opacity-95 shadow-md flex items-center gap-2"
                  >
                    <Save size={16} /> Apply Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}