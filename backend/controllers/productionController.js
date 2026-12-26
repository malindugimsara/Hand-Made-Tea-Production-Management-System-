import { Production } from '../models/Production.js'; // Adjust path if needed
import { paginate } from '../utils/paginate.js';

export const createProduction = async (req, res) => {
    try {
        // Add selectedTeaWeight to the destructured body
        const { date, teaType, selectedTeaWeight, madeTeaWeight, expectedDryerDate, dryerDetails } = req.body;
        
        let processedDryerDetails = dryerDetails;

        // Safely auto-calculate dryer units ONLY IF dryer details are actually provided
        if (dryerDetails && dryerDetails.meterStart !== undefined && dryerDetails.meterEnd !== undefined) {
            const units = Number(
                (Number(dryerDetails.meterEnd) - Number(dryerDetails.meterStart)).toFixed(2)
            );
            // rollerPoints will automatically be included via spread operator
            processedDryerDetails = { ...dryerDetails, units };
        }
        
        const newProduction = new Production({
            date,
            teaType,
            selectedTeaWeight: selectedTeaWeight || 0, // Map the new field here
            madeTeaWeight,
            expectedDryerDate, 
            dryerDetails: processedDryerDetails
        });

        await newProduction.save();
        res.status(201).json(newProduction);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Get production summary (supports ?page=&limit= or bounded list)
export const getProductionSummary = async (req, res) => {
    try {
        await paginate(Production, req, res, { dateField: 'date' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Simple CRUD: Delete
export const deleteProduction = async (req, res) => {
    try {
        await Production.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Production record removed" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update production record with new data (Used by Day 2 Pop-Up)
export const updateProduction = async (req, res) => {
    try {
        const { id } = req.params;
        
        // updatedData will now automatically contain selectedTeaWeight from the frontend payload
        const updatedData = req.body; 
        
        // Safely Auto-calculate dryer units if meter readings are provided in the update
        if (updatedData.dryerDetails && 
            updatedData.dryerDetails.meterEnd !== undefined && 
            updatedData.dryerDetails.meterStart !== undefined) {
            
            updatedData.dryerDetails.units = Number(
                (Number(updatedData.dryerDetails.meterEnd) - Number(updatedData.dryerDetails.meterStart)).toFixed(2)
            );
        }
        
        // Note: updatedData.selectedTeaWeight is automatically applied to the document via findByIdAndUpdate

        const record = await Production.findByIdAndUpdate(id, updatedData, { new: true });
        
        if (!record) {
            return res.status(404).json({ message: "Production record not found" });
        }

        res.status(200).json(record);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};