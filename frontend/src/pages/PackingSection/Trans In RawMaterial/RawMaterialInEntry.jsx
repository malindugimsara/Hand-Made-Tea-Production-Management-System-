import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast'; 
import { PlusCircle, Trash2, ListChecks, Save, Package, Calendar, X, Calculator, AlertTriangle, Box, Leaf, FileText, Truck, Layers, Image as ImageIcon } from "lucide-react"; 
import { useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';
import imageCompression from 'browser-image-compression';

// 💡 SUPABASE CONFIGURATION 
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const RAW_MATERIALS = [
   "Bag-200g half bag 13*18.5", "Bag - A/T Diamond B/T", "Bag - A/T Diamond G/T", "Bag-BOPF 100G",
    "Bag - BOPF 200G", "Bag - BOPF 400G", "Bag - Black (not Transparent) - 12*20", "Bag - Black (not Transparent) - 14*20",
    "Bag - Black (not Transparent) - 16*24", "Bag - Black (not Transparent) - 18*26", "Bag - Black (not Transparent) - 20*30",
    "Bag - Black (Transparent) - 14*20", "Bag - Black (Transparent) - 15*22", "Bag - Black (Transparent) - 16*24",
    "Bag - Black (Transparent) - 18*26", "Bag - Black (Transparent) - 20*30", "Bag-Black-10 15", "Bag - Black T/B",
    "Bag - Black T/B (Welfare)", "Bag - Black colour - 16*24 (BOPF SP 400G)", "Bag - Black colour - 18*28",
    "Bag - Blue colour - 18*15", "Bag-Cloth Bag 100g - BOP", "Bag-Cloth Bag 100g - OP", "Bag-Cloth Bag 100g - OP1",
    "Bag-Cloth Bag 100g - OPA", "Bag-Cloth Bag 100g - PEKОЕ", "Bag - G/T 25", "Bag - Golden (light) - 14*20",
    "Bag Golden (light) - 15*22", "Bag - Golden (light) - 16*24", "Bag - Golden (light) - 2618*", "Bag - Golden (light) - Drinking tea bag",
    "Bag - Golden (transparent on both side) - 28*18", "Bag - Golden Transparent (Dark) - 15*21", "Bag - Golden Transparent (Dark) - 2416*",
    "Bag - Golden colour (dark) - 16*24", "Bag - Golden colour (dark) - 19.512*", "Bag - Golden colour - 14*24",
    "Bag - Golden colour - 15*32.5", "Bag - Golden colour - 16*24", "Bag - Golden tips (fully transparent - 1015*",
    "Bag - Golden tips (fully transparent - 12*19.5", "Bag - Golden tips (fully transparent - 20.512*", "Bag - Golden zip bag (-13*20 (FF EX sp)",
    "Bag - Golden zip bag (-9*18 (40)", "Bag - Golden zip bag (transparent on both side) - 18*24", "Bag Golder colour 13 26.5",
    "Bag - Golder colour - 23*9", "Bag Green (transparent on both side) - 24*14", "Bag - Green (transparent on both side) - 24*15",
    "Bag - Green (transparent on both side) - 28*18", "Bag - Green T/B (welfare)", "Bag - Green colour infront transparent - 10*15",
    "Bag - Green colour infront transparent - 12 *19", "Bag - Green colour infront transparent - 15*22", "Bag - Green colour infront transparent - 18* 26",
    "Bag - Green colour infront transparent - 20\" 14", "Bag - Green colour infront transparent - 30\" 20", "Bag - Green colour infront transparent-913",
    "Bag-OP (E/L) 200g", "Bag-OP1 (E/L) 200g", "Bag-OPA (E/L) 200g", "Bag-Paper bag - 11*18", "Bag - Paper bag - 12 19.5",
    "Bag-Paper bag - 13*26", "Bag - Paper bag - 14*20", "Bag - Paper bag - 19.5*12", "Bag - Paper bag - 22*16", "Bag - Paper bag - 23*35",
    "Bag - Paper bag - 25*18", "Bag - Paper bag - Sample bag", "Bag - PeKoe (E/L) 200g", "Bag-Pink-10*15", "Bag-Pink-10*20",
    "Bag - Pitigala 200g", "Bag - Pitigala 400g", "Bag - Pitigala T/B 100", "Bag - Pitigala T/B 25", "Bag - Purple Colour (dark) - 1015*",
    "Bag - Purple Colour (dark) - 12*20", "Bag - Purple Colour (dark) - 13*9", "Bag - Purple Colour (dark) - 14*20",
    "Bag - Purple Colour (dark) - 22*15", "Bag - Purple Colour (dark) - 2416*", "Bag - Purple Colour (dark) - 26*18",
    "Bag - Purple Colour (dark) - 30*20", "Bag - Purple Colour (light) - 14.5*9.5", "Bag - Red (infront transparent) - 10*15",
    "Bag-Red (infront transparent) - 1219.5*", "Bag - Red (infront transparent) - 13*9", "Bag - Red (infront transparent) - 14*20",
    "Bag - Red (infront transparent) - 15 21.5", "Bag - Red (infront transparent) - 16*24", "Bag-Red (infront transparent) - 18*26",
    "Bag - Red (infront transparent) - 30*20", "Bag-Red-10*15", "Bag - Silver (fully Transparent) - 14*20", "Bag - Silver (infront Transparent) - 14*20",
    "Bag - Silver zip bag (silver tips 40g) - 9*18", "Bag - Silver zip bag (Premium 200g) - 13*20", "Bag - Silver zip bag - 15*32.5",
    "Bag - Transparent/Azlfoil (vacum) - 1015.5*", "Bag - Transparent /Azlfoil (vacum) - 13.5 13.8", "Bag - Transparent /Azifoil (vacum) - 14*21",
    "Bag - Transparent/Azifoil (vacum) - 14*22.5", "Bag - Transparent /Azlfoil (vacum) - 14.5*20", "Bag - Transparent/Azlfoil (vacum) - 15*22",
    "Bag - Transparent /Azlfoil (vacum) - 16*24", "Bag - Transparent/Azifoil (vacum) - 16.5*27", "Bag - Transparent/Azifoil (vacum) - 18.513.5*",
    "Bag - Transparent /Azlfoil (vacum) - 26.517.5*", "Bag - Transparent/Azlfoil (vacum) - 29.8*22", "Bag - Transparent /Azlfoil (vacum) - 8.513.5*",
    "Bag - Transparent/Azlfoil (vacum) - 9.8*8", "Bag - White (Not Transparent) - 10*15", "Bag - White (Not Transparent) - 2416*",
    "Bag - White Zip bag - 13 20 (Bop)", "Bag - White Zip bag - 9*18 (Pekoe 100g)", "Bag - White colour (transparent) - 16*23.5",
    "Bag - White infront transparent - 10*15", "Bag - White infront transparent - 12*20", "Bag - White infront transparent - 14*20",
    "Bag-White infront transparent - 16*24", "Bag - White infront transparent - 18*26", "Bag - White infront transparent - 20 30",
    "Bag - White infront transparent - 22*15", "Bag - Yellow Infront Transparent - 9*13", "Bag-orange (infront transparent) - 9*13",
    "Bag-white (Transparent on both side) - 14*24", "Bag-white (Transparent on both side) - 16*24", "Bag-white (Transparent on both side) - 18*28",
    "Sticker - B/T Lemongrass 100g", "Sticker - BOP 200g", "Sticker - BOPF 100g", "Sticker - BOPF 200g", "Sticker - BOPF 400g",
    "Sticker - BOPF SP 200g", "Sticker - BOPF SP 400g", "Sticker Bop 150g", "Sticker - Ceylon premium 125g", "Sticker - Chakra 25g",
    "Sticker - Cinnamon 100g", "Sticker - Earl grey 100g", "Sticker - English Afternoon 125g", "Sticker - English Breakfast 125g",
    "Sticker - FBOP 150g", "Sticker - FF EX SP 150g", "Sticker - FF SP 125g", "Sticker G/T Lemongrass 100g", "Sticker Gift Pack",
    "Sticker - Golden Tips 40g", "Sticker - Golden Tips 80g", "Sticker Golden tips 20g", "Sticker Green tea 200g", "Sticker - Masala 100g",
    "Sticker - OP 200g", "Sticker - OP1 200g", "Sticker - OPA 200g", "Sticker - OPA 50g", "Sticker - Pekoe 200g", "Sticker - Premium 200g",
    "Sticker - Premium 400g", "Sticker - Silver Tips 20g", "Sticker - Silver Tips 40g", "Sticker Vita glow 25g", "Sticker - White tea 25g",
    "Sticker pekoe 100g", "Stickers - Ginger 100g", "Stickers - Silver tips 80g"
];

const FLAVOR_NAMES = [
    "Cinnamon", "Chakra", "Ginger", "Masala", "Vanilla", "Mint", 
    "Moringa", "Curry Leaves", "Gotukola", "Heen Bovitiya", "Cardamom", 
    "Rose", "Strawberry", "Peach", "Mix Fruit", "Pineapple", "Mango", 
    "Honey", "Earl Grey", "Lime", "Soursop", "Jasmine", "Flower", "Turmeric", "Black Pepper", "Nutmeg","Vasavasi", "Karabunati"
];

const UNITS = ["kg", "pcs", "rolls", "bundles", "boxes", "meters"];

export default function RawMaterialInEntry() {
    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
    const [showSpinner, setShowSpinner] = useState(false);
    const [pendingRecords, setPendingRecords] = useState([]);
    const navigate = useNavigate();

    const [entryType, setEntryType] = useState('');
    const [stockMaterials, setStockMaterials] = useState([]);

    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        invoiceNo: '',
        supplierName: '',
        remarks: ''
    });

    const [itemsList, setItemsList] = useState([
        { id: Date.now(), materialName: '', quantity: '', unit: '' } 
    ]);
    
    // 💡 File State
    const [billFile, setBillFile] = useState(null);

    const [openDropdownId, setOpenDropdownId] = useState(null);
    const dropdownRefs = useRef({}); 

    useEffect(() => {
        const handleClickOutside = (event) => {
            let isOutside = true;
            Object.values(dropdownRefs.current).forEach(ref => {
                if (ref && ref.contains(event.target)) isOutside = false;
            });
            if (isOutside) setOpenDropdownId(null);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const fetchStockNames = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`${BACKEND_URL}/api/raw-materials-in/stock`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) return;
                const json = await res.json();
                const list = Array.isArray(json.data || json) ? (json.data || json) : [];
                setStockMaterials(list);
            } catch (error) {
                console.error("Error fetching raw material stock names:", error);
            }
        };
        fetchStockNames();
    }, [BACKEND_URL]);

    const summaryMap = {};
    pendingRecords.forEach(record => {
        record.items.forEach(item => {
            const key = `${item.materialName}-${item.unit}`;
            if (!summaryMap[key]) {
                summaryMap[key] = { 
                    materialName: item.materialName, 
                    unit: item.unit, 
                    category: item.category, 
                    qty: 0 
                };
            }
            summaryMap[key].qty += Number(item.quantity) || 0;
        });
    });
    const summaryArray = Object.values(summaryMap).sort((a, b) => b.qty - a.qty);

    const handleTypeChange = (e) => {
        const val = e.target.value;
        setEntryType(val);
        setItemsList([{ id: Date.now(), materialName: '', quantity: '', unit: val === 'flavor' ? 'kg' : 'pcs' }]);
    };

    const handleAddItemRow = () => {
        if (!entryType) return; 
        setItemsList([...itemsList, { id: Date.now(), materialName: '', quantity: '', unit: entryType === 'flavor' ? 'kg' : 'pcs' }]);
    };

    const handleRemoveItemRow = (idToRemove) => {
        if (itemsList.length === 1) return; 
        setItemsList(itemsList.filter(row => row.id !== idToRemove));
    };

    const handleItemChange = (id, field, value) => {
        if (field === 'quantity' && value !== '' && (Number(value) < 0 || value.includes('-'))) return;
        
        setItemsList(itemsList.map(row => {
            if (row.id === id) {
                return { ...row, [field]: value };
            }
            return row;
        }));
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // 💡 File Selection
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            setBillFile(e.target.files[0]);
        }
    };

    const handleAddToList = (e) => {
        e.preventDefault();

        if (!entryType) {
            toast.error("Please select a Category (Spicy or Other Raw Materials) first!");
            return;
        }

        if (!formData.invoiceNo.trim() || !formData.supplierName.trim()) {
            toast.error("Please enter Invoice No and Supplier Name!");
            return;
        }

        const hasEmptyItem = itemsList.some(row => !row.materialName || row.quantity === '');
        if (hasEmptyItem) {
            toast.error("Please fill out all Material Name and Quantity details completely!");
            return;
        }

        const newRecord = { 
            ...formData,
            items: itemsList.map(item => ({ ...item, category: entryType })),
            billFile: billFile // 💡 Add file to pending record
        };

        setPendingRecords([...pendingRecords, newRecord]);
        toast.success(`Record added to list!`);
        
        setItemsList([{ id: Date.now(), materialName: '', quantity: '', unit: entryType === 'flavor' ? 'kg' : 'pcs' }]);
        setFormData(prev => ({ ...prev, invoiceNo: '', remarks: '' })); 
        setBillFile(null); // Clear file input
    };

    const handleRemoveFromList = (indexToRemove) => {
        const updatedList = pendingRecords.filter((_, index) => index !== indexToRemove);
        setPendingRecords(updatedList);
    };

    // 💡 Upload & Compress Function
    const uploadImageToSupabase = async (file) => {
        if (!file) return null; 

        let fileToUpload = file;

        if (file.type.startsWith('image/')) {
            const options = {
                maxSizeMB: 0.5,            
                maxWidthOrHeight: 1600,   
                useWebWorker: true,
                fileType: 'image/jpeg'    
            };

            try {
                fileToUpload = await imageCompression(file, options);
            } catch (error) {
                console.error("Compression error:", error);
            }
        }

        const fileExt = fileToUpload.type === 'application/pdf' ? 'pdf' : 'jpg';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `bills/${fileName}`;

        const { error } = await supabase.storage
            .from('raw-material-bills') 
            .upload(filePath, fileToUpload);

        if (error) {
            console.error("Upload error: ", error);
            throw new Error("Image upload failed");
        }

        const { data } = supabase.storage
            .from('raw-material-bills')
            .getPublicUrl(filePath);

        return data.publicUrl;
    };

    const handleSaveAll = async () => {
        if (pendingRecords.length === 0) {
            toast.error("No records in the list to save!");
            return;
        }

        setShowSpinner(true);
        
        // State variables for batch upload progress bar
        const total = pendingRecords.length;
        let completed = 0;

        // 1. Initial progress toast notification (0%)
        const toastId = toast.loading(
            <div className="flex flex-col gap-1.5 min-w-[200px]">
                <div className="text-sm font-bold text-gray-700">
                    Saving 0 of {total} records... (0%)
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div className="bg-[#0f766e] h-2 rounded-full transition-all duration-300" style={{ width: '0%' }}></div>
                </div>
            </div>
        );

        try {
            const token = localStorage.getItem('token');
            
            const promises = pendingRecords.map(async (record) => {
                
                // Upload File if exists
                let uploadedUrl = null;
                if (record.billFile) {
                    uploadedUrl = await uploadImageToSupabase(record.billFile);
                }

                const payload = {
                    date: record.date,
                    invoiceNo: record.invoiceNo,
                    supplierName: record.supplierName,
                    remarks: record.remarks,
                    billImageUrl: uploadedUrl, 
                    items: record.items.map(item => ({
                        materialName: item.materialName,
                        quantity: Number(item.quantity),
                        unit: item.unit,
                        category: item.category 
                    }))
                };

                const res = await fetch(`${BACKEND_URL}/api/raw-materials-in/`, { 
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });
                
                if (!res.ok) {
                    if (res.status === 403) throw new Error('Access Denied');
                    throw new Error('Failed');
                }

                // 2. Increment progress bar upon each saved record
                completed += 1;
                const percentage = Math.round((completed / total) * 100);
                
                toast.loading(
                    <div className="flex flex-col gap-1.5 min-w-[200px]">
                        <div className="text-sm font-bold text-gray-700">
                            Saving {completed} of {total} records... ({percentage}%)
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                            <div className="bg-[#0f766e] h-2 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(15,118,110,0.6)]" style={{ width: `${percentage}%` }}></div>
                        </div>
                    </div>,
                    { id: toastId } // Update the active toast notification instance
                );

                return res.json();
            });

            // Await batch persistence of all queued records
            await Promise.all(promises);

            // 3. Display completion toast once all records have been persisted
            toast.success("All records saved successfully!", { id: toastId });
            setPendingRecords([]);
            
            setTimeout(() => navigate('/packing/trans-in-view-raw-material'), 1000);

        } catch (error) {
            console.error(error);
            toast.error("Error saving some records. Please check.", { id: toastId });
        } finally {
            setShowSpinner(false);
        }
    };

    const handleCancel = () => {
        if (pendingRecords.length > 0) {
            if (window.confirm("You have unsaved records in the list. Are you sure you want to leave?")) navigate(-1);
        } else {
            navigate(-1);
        }
    };

    const currentAutocompleteList = (() => {
        const baseList = entryType === 'flavor' ? FLAVOR_NAMES : RAW_MATERIALS;
        const dynamicNames = stockMaterials
            .filter(rm => ((rm.category || 'other').toLowerCase() === 'flavor') === (entryType === 'flavor'))
            .map(rm => rm.materialName)
            .filter(Boolean);

        const seen = new Set(baseList.map(name => name.trim().toLowerCase()));
        const merged = [...baseList];
        for (const name of dynamicNames) {
            const key = name.trim().toLowerCase();
            if (!seen.has(key)) {
                seen.add(key);
                merged.push(name);
            }
        }
        return merged;
    })();

    return (
        <div className="p-8 max-w-[1400px] mx-auto font-sans  dark:bg-zinc-950 transition-colors duration-300 min-h-screen">
            
            <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-[#0f766e] dark:text-teal-400">Trans In (Raw Material & Spicy)</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Record incoming spices, packaging, and raw materials</p>
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                
                {/* --- LEFT SIDE: DATA ENTRY FORM --- */}
                <div className="lg:col-span-3">
                    <form onSubmit={handleAddToList} className="bg-white dark:bg-zinc-900 p-6 md:p-8 rounded-2xl shadow-lg border border-[#99f6e4] dark:border-zinc-800 transition-colors duration-300">
                        
                        {/* --- ENTRY TYPE SELECTOR --- */}
                        <div className={`mb-8 p-5 rounded-xl border ${!entryType ? 'border-amber-300 bg-amber-50 dark:border-amber-700/50 dark:bg-amber-900/10' : 'border-gray-200 bg-gray-50 dark:border-zinc-800 dark:bg-zinc-900/50'}`}>
                            <label className="block text-sm font-bold text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-wider">
                                Select Category <span className="text-red-500">*</span>
                            </label>
                            <div className="flex flex-wrap gap-4">
                                <label className={`flex items-center gap-2 px-5 py-3 rounded-lg border-2 cursor-pointer transition-all ${entryType === 'flavor' ? 'border-[#0d9488] bg-[#f0fdfa] dark:bg-teal-900/30 text-[#0f766e] dark:text-teal-400 shadow-sm' : 'border-gray-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 text-gray-500 dark:text-gray-400'}`}>
                                    <input type="radio" name="entryType" value="flavor" checked={entryType === 'flavor'} onChange={handleTypeChange} className="hidden" />
                                    <Leaf size={20} className={entryType === 'flavor' ? 'animate-pulse' : ''} /> 
                                    <span className="font-bold">Spicy (Kg Only)</span>
                                </label>
                                <label className={`flex items-center gap-2 px-5 py-3 rounded-lg border-2 cursor-pointer transition-all ${entryType === 'other' ? 'border-[#0d9488] bg-[#f0fdfa] dark:bg-teal-900/30 text-[#0f766e] dark:text-teal-400 shadow-sm' : 'border-gray-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 text-gray-500 dark:text-gray-400'}`}>
                                    <input type="radio" name="entryType" value="other" checked={entryType === 'other'} onChange={handleTypeChange} className="hidden" />
                                    <Box size={20} /> 
                                    <span className="font-bold">Other Raw Materials</span>
                                </label>
                            </div>
                            {!entryType && <p className="text-xs font-bold text-amber-600 dark:text-amber-500 mt-3 flex items-center gap-1"><AlertTriangle size={14}/> Required: Please select a category before adding items.</p>}
                        </div>

                        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                                    <Calendar size={16} className="text-[#0d9488]"/> Date
                                </label>
                                <input type="date" name="date" value={formData.date} onChange={handleInputChange} required className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-md focus:ring-2 focus:ring-[#2dd4bf]/50 outline-none bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors" />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                                    <FileText size={16} className="text-[#0d9488]"/> Invoice No
                                </label>
                                <input type="text" name="invoiceNo" value={formData.invoiceNo} onChange={handleInputChange} required placeholder="e.g. INV-2024-001" className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-md focus:ring-2 focus:ring-[#2dd4bf]/50 outline-none bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors" />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                                    <Truck size={16} className="text-[#0d9488]"/> Supplier
                                </label>
                                <input type="text" name="supplierName" value={formData.supplierName} onChange={handleInputChange} required placeholder="e.g. ABC Packaging" className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-md focus:ring-2 focus:ring-[#2dd4bf]/50 outline-none bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors" />
                            </div>
                        </div>

                        {/* 💡 BILL IMAGE UPLOAD SECTION */}
                        <div className="mb-8">
                            <label className="block text-sm font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                                <ImageIcon size={16} className="text-[#0d9488]"/> Bill / Invoice Image (Optional)
                            </label>
                            <input 
                                type="file" 
                                accept="image/png, image/jpeg, image/jpg, application/pdf"
                                onChange={handleFileChange}
                                className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 rounded-md focus:ring-2 focus:ring-[#2dd4bf]/50 outline-none bg-gray-50 dark:bg-zinc-900/50 dark:text-gray-300 cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-bold file:bg-[#0f766e] file:text-white hover:file:bg-[#0d9488] transition-colors" 
                            />
                            {billFile && (
                                <p className="text-xs text-[#0f766e] font-semibold mt-2 flex items-center gap-1">
                                    <ListChecks size={14}/> Selected: {billFile.name}
                                </p>
                            )}
                        </div>

                        <div className={`mb-8 border rounded-lg p-6 transition-colors duration-300 ${!entryType ? 'bg-gray-50/50 dark:bg-zinc-900/30 border-gray-200 dark:border-zinc-800 opacity-60' : 'bg-[#f0fdfa] dark:bg-teal-950/20 border-[#99f6e4] dark:border-teal-800/50'}`}>
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-[#0f766e] dark:text-teal-500 flex items-center gap-2">
                                    <Layers size={20} /> 
                                    {!entryType ? 'Items Received' : entryType === 'flavor' ? 'Spicy Received' : 'Materials Received'}
                                </h3>
                            </div>

                            <div className="space-y-4">
                                {itemsList.map((row) => (
                                    <div key={row.id} className={`relative bg-white dark:bg-zinc-950 p-4 rounded-xl border shadow-sm ${!entryType ? 'border-gray-200 dark:border-zinc-800' : 'border-[#99f6e4] dark:border-teal-900/40'}`}>
                                        {itemsList.length > 1 && (
                                            <button type="button" onClick={() => handleRemoveItemRow(row.id)} className="absolute -top-2 -right-2 bg-red-100 hover:bg-red-200 dark:bg-red-900/50 text-red-600 dark:text-red-400 rounded-full p-1.5 transition-colors shadow-sm z-10">
                                                <X size={14} />
                                            </button>
                                        )}

                                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                            {/* Material Name */}
                                            <div className="md:col-span-2 relative" ref={el => dropdownRefs.current[`mat-${row.id}`] = el}>
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase flex items-center gap-1">
                                                    {entryType === 'flavor' ? <Leaf size={12} className="text-[#0d9488]"/> : entryType === 'other' ? <Box size={12} className="text-[#0d9488]"/> : <Package size={12} className="text-gray-400" />} 
                                                    {!entryType ? 'Item Name' : entryType === 'flavor' ? 'Spicy Name' : 'Material Name'}
                                                </label>
                                                <input 
                                                    type="text" 
                                                    placeholder={!entryType ? "Select category first..." : "Type or Select..."} 
                                                    value={row.materialName} 
                                                    onChange={(e) => handleItemChange(row.id, 'materialName', e.target.value)}
                                                    onFocus={() => { if(entryType) setOpenDropdownId(`mat-${row.id}`) }} 
                                                    required
                                                    disabled={!entryType}
                                                    className={`w-full p-2.5 border rounded-md outline-none transition-colors ${!entryType ? 'bg-gray-100 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 cursor-not-allowed text-gray-400' : 'border-[#99f6e4] dark:border-teal-800/50 focus:ring-2 focus:ring-[#2dd4bf]/50 bg-white dark:bg-zinc-950 dark:text-gray-100'}`}
                                                />
                                                {openDropdownId === `mat-${row.id}` && entryType && (
                                                    <ul className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md shadow-xl z-50 overflow-y-auto max-h-[220px] custom-scrollbar">
                                                        {currentAutocompleteList.filter(m => m.toLowerCase().includes(row.materialName.toLowerCase())).map((mat, idx) => (
                                                            <li key={idx} onMouseDown={(e) => e.preventDefault()} onClick={() => { handleItemChange(row.id, 'materialName', mat); setOpenDropdownId(null); }} className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-[#f0fdfa] dark:hover:bg-teal-900/30 cursor-pointer border-b border-gray-100 dark:border-zinc-700/50 last:border-0">
                                                                {mat}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>

                                            {/* Quantity */}
                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase flex items-center gap-1">
                                                    <Calculator size={12} className={entryType ? "text-[#0d9488]" : "text-gray-400"}/> Quantity
                                                </label>
                                                <input 
                                                    type="number" step="any" min="0" value={row.quantity} 
                                                    onChange={(e) => handleItemChange(row.id, 'quantity', e.target.value)} 
                                                    onWheel={(e) => e.target.blur()} 
                                                    required 
                                                    disabled={!entryType}
                                                    placeholder={!entryType ? "-" : entryType === 'flavor' ? "e.g. 50" : "e.g. 5000"} 
                                                    className={`w-full p-2.5 border rounded-md outline-none transition-colors ${!entryType ? 'bg-gray-100 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 cursor-not-allowed text-gray-400' : 'border-[#99f6e4] dark:border-teal-800/50 focus:ring-2 focus:ring-[#2dd4bf]/50 bg-white dark:bg-zinc-950 dark:text-gray-100'}`} 
                                                />
                                            </div>

                                            {/* Unit */}
                                            <div className="md:col-span-1">
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">Unit</label>
                                                
                                                {!entryType ? (
                                                    <input type="text" value="" placeholder="-" disabled className="w-full p-2.5 border border-gray-200 dark:border-zinc-700 rounded-md bg-gray-100 dark:bg-zinc-800 text-center cursor-not-allowed" />
                                                ) : entryType === 'flavor' ? (
                                                    <input 
                                                        type="text" 
                                                        value="kg" 
                                                        disabled 
                                                        className="w-full p-2.5 border border-[#99f6e4] dark:border-teal-800/50 rounded-md bg-teal-50 dark:bg-teal-900/30 text-[#0f766e] dark:text-teal-400 font-bold cursor-not-allowed transition-colors text-center" 
                                                    />
                                                ) : (
                                                    <select value={row.unit} onChange={(e) => handleItemChange(row.id, 'unit', e.target.value)} className="w-full p-2.5 border border-[#99f6e4] dark:border-teal-800/50 rounded-md focus:ring-2 focus:ring-[#2dd4bf]/50 outline-none bg-white dark:bg-zinc-950 dark:text-gray-100 transition-colors cursor-pointer">
                                                        {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                                    </select>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            <div className="flex justify-end w-full">
                                <button type="button" onClick={handleAddItemRow} disabled={!entryType} className={`mt-4 text-sm font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors ml-auto border ${!entryType ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-[#f0fdfa] hover:bg-[#99f6e4]/50 dark:bg-teal-900/40 text-[#0f766e] dark:text-teal-400 border-[#99f6e4] dark:border-transparent'}`}>
                                    <PlusCircle size={16} /> {!entryType ? 'Add Item' : entryType === 'flavor' ? 'Add Another Spicy' : 'Add Another Material'}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="w-full py-4 rounded-xl text-[#0f766e] dark:text-teal-400 bg-[#f0fdfa] dark:bg-teal-900/30 border border-[#0d9488] dark:border-teal-700 font-bold flex justify-center items-center gap-2 hover:bg-[#ccfbf1] dark:hover:bg-teal-900/50 transition-all shadow-sm">
                            <PlusCircle size={20} /> Add Record to Pending List
                        </button>
                    </form>
                </div>

                {/* --- RIGHT SIDE: PENDING LIST & SUMMARY --- */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    
                    <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-lg border border-[#99f6e4] dark:border-teal-900/50 flex flex-col max-h-[60vh] transition-colors duration-300">
                        <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-[#ccfbf1] dark:bg-teal-900/40 rounded-lg text-[#0f766e] dark:text-teal-400"><ListChecks size={20} /></div>
                                <h3 className="font-bold text-gray-800 dark:text-gray-200 text-lg">Pending Invoices</h3>
                            </div>
                            <span className="bg-[#ccfbf1] dark:bg-teal-900/40 text-[#0f766e] dark:text-teal-400 text-xs font-bold px-3 py-1 rounded-full">{pendingRecords.length} Invoices</span>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar min-h-[150px]">
                            {pendingRecords.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-8">
                                    <ListChecks size={32} className="mb-2 opacity-20" />
                                    <p className="text-sm font-medium">List is empty.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {pendingRecords.map((record, index) => (
                                        <div key={index} className="p-4 border border-gray-200 dark:border-zinc-700 rounded-xl bg-gray-50 dark:bg-zinc-800/50 relative group hover:border-[#0d9488] transition-colors">
                                            <button onClick={() => handleRemoveFromList(index)} className="absolute top-3 right-3 text-gray-400 hover:text-red-500 bg-white dark:bg-zinc-900 p-1.5 rounded-md shadow-sm border border-gray-100 dark:border-zinc-700 transition-colors" title="Remove"><Trash2 size={16} /></button>
                                            
                                            <div className="flex flex-col gap-2 pr-8">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-black text-gray-800 dark:text-gray-200 text-lg">{record.invoiceNo}</span>
                                                    <span className="text-xs font-bold bg-gray-200 dark:bg-zinc-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded">{record.date}</span>
                                                </div>
                                                <div className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                                    <Truck size={12}/> {record.supplierName}
                                                </div>
                                                {/* 💡 Display file attachment status */}
                                                {record.billFile && (
                                                    <div className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded inline-flex items-center gap-1 mt-1 w-fit">
                                                        <ImageIcon size={10}/> Image Attached
                                                    </div>
                                                )}
                                                
                                                <div className="bg-white dark:bg-zinc-900 p-2.5 rounded border border-gray-100 dark:border-zinc-700/50 text-xs mt-1 space-y-2">
                                                    {record.items.map((item, i) => (
                                                        <div key={i} className="flex justify-between items-center border-b border-gray-50 dark:border-zinc-800 pb-2 last:border-0 last:pb-0">
                                                            <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                                                {item.category === 'flavor' ? <Leaf size={12} className="text-emerald-500"/> : <Box size={12} className="text-blue-500"/>}
                                                                {item.materialName}
                                                                <span className={`ml-1 text-[9px] uppercase px-1.5 py-0.5 rounded tracking-widest ${item.category === 'flavor' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'}`}>
                                                                    {item.category}
                                                                </span>
                                                            </span>
                                                            <span className="font-bold text-[#0f766e] dark:text-teal-400 bg-[#f0fdfa] dark:bg-teal-900/30 px-2 py-1 rounded">{item.quantity} {item.unit}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-zinc-800 space-y-3">
                            <button type="button" onClick={handleCancel} disabled={showSpinner} className="w-full py-3 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 font-bold rounded-xl transition-colors disabled:opacity-50">Cancel</button>
                            <button onClick={handleSaveAll} disabled={showSpinner || pendingRecords.length === 0} className={`w-full py-4 rounded-xl text-white text-lg font-bold flex justify-center items-center gap-2 shadow-lg transition-all ${showSpinner || pendingRecords.length === 0 ? 'bg-gray-400 dark:bg-zinc-700 cursor-not-allowed' : 'bg-gradient-to-r from-[#0f766e] to-[#34d399] hover:shadow-[#0d9488]/40 hover:-translate-y-1'}`}>
                                <Save size={20} /> {showSpinner ? "Uploading & Saving..." : `Save All To Inventory`}
                            </button>
                        </div>
                    </div>

                    {pendingRecords.length > 0 && (
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-lg border border-gray-200 dark:border-zinc-800 overflow-hidden flex flex-col">
                            <div className="bg-gray-100 dark:bg-zinc-800 px-4 py-3 border-b border-gray-200 dark:border-zinc-700">
                                <h3 className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2"><Layers size={18} className="text-[#0d9488]" /> Pending Items Summary</h3>
                            </div>
                            <div className="p-4 overflow-y-auto max-h-[30vh] custom-scrollbar">
                                <table className="w-full text-sm border border-gray-300 dark:border-zinc-700 border-collapse">
                                    <thead>
                                        <tr className="bg-gray-200 dark:bg-zinc-800 border-b border-gray-300 dark:border-zinc-700">
                                            <th className="px-3 py-2 text-left font-bold border-r border-gray-300 dark:border-zinc-700 text-gray-800 dark:text-gray-200">Material/Spicy</th>
                                            <th className="px-3 py-2 text-right font-bold text-gray-800 dark:text-gray-200">Category</th>
                                            <th className="px-3 py-2 text-right font-bold text-gray-800 dark:text-gray-200">Total Qty</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {summaryArray.map((item, idx) => (
                                            <tr key={idx} className="border-b border-gray-300 dark:border-zinc-700">
                                                <td className="px-3 py-2 font-semibold border-r border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                                                    {item.category === 'flavor' ? <Leaf size={12} className="text-emerald-500"/> : <Box size={12} className="text-blue-500"/>}
                                                    {item.materialName}
                                                </td>
                                                <td className="px-3 py-2 border-r border-gray-300 dark:border-zinc-700 text-right">
                                                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded tracking-widest ${
                                                        item.category === 'flavor' 
                                                            ? 'bg-emerald-100 text-emerald-700' 
                                                            : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                        {item.category === 'flavor' ? 'SPICY' : 'OTHER'}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2 text-right font-bold text-[#0f766e] dark:text-teal-400">{item.qty} {item.unit}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}