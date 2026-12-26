import { GreenLeaf } from '../models/GreenLeaf.js';
import { paginate } from '../utils/paginate.js';

// Create new Green Leaf record
export const createGreenLeaf = async (req, res) => {
    try {
        const { date, totalWeight, selectedWeight } = req.body;
        // Logic: returnedWeight = totalWeight - selectedWeight (rounded to 2 decimals)
        const returnedWeight = Number(
            (Number(totalWeight || 0) - Number(selectedWeight || 0)).toFixed(2)
        );
        
        const newRecord = new GreenLeaf({
            date,
            totalWeight,
            selectedWeight,
            returnedWeight
        });
        
        await newRecord.save();
        res.status(201).json(newRecord);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Get all Green Leaf records (supports ?page=&limit= or bounded list)
export const getAllGreenLeaf = async (req, res) => {
    try {
        await paginate(GreenLeaf, req, res, { dateField: 'date' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update record
export const updateGreenLeaf = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedData = req.body;
        
        if (updatedData.totalWeight !== undefined && updatedData.selectedWeight !== undefined) {
            updatedData.returnedWeight = Number(
                (Number(updatedData.totalWeight) - Number(updatedData.selectedWeight)).toFixed(2)
            );
        }

        const record = await GreenLeaf.findByIdAndUpdate(id, updatedData, { new: true });
        res.status(200).json(record);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Delete record
export const deleteGreenLeaf = async (req, res) => {
    try {
        await GreenLeaf.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Record deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};