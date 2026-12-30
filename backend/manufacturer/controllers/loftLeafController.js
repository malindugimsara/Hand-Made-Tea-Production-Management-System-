import LoftLeaf from '../models/LoftLeaf.js';
import { escapeRegex } from '../../utils/sanitize.js';

// Helper function to calculate percentages
const calculatePercentages = (best, belowBest, poor) => {
    const total = Number(best) + Number(belowBest) + Number(poor);
    if (total === 0) return { bestPct: 0, belowBestPct: 0, poorPct: 0 };

    return {
        bestPct: Math.round((Number(best) / total) * 100),
        belowBestPct: Math.round((Number(belowBest) / total) * 100),
        poorPct: Math.round((Number(poor) / total) * 100),
    };
};

// 1. Add or Update Factory Sample
export const saveFactorySample = async (req, res) => {
    try {
        // Retrieve factorySupervisorName from request
        const { date, route, arrivalTime, totalLeafQtyKg, bestG, belowBestG, poorG, factorySupervisorName } = req.body;

        const { bestPct, belowBestPct, poorPct } = calculatePercentages(bestG, belowBestG, poorG);

        const totalKg = Number(totalLeafQtyKg) || 0;
        const bestKg = Number(((totalKg * bestPct) / 100).toFixed(2));
        const belowBestKg = Number(((totalKg * belowBestPct) / 100).toFixed(2));
        const poorKg = Number(((totalKg * poorPct) / 100).toFixed(2));

        const updateData = {
            arrivalTime,
            factorySupervisorName, 
            totalLeafQtyKg: totalKg,
            factorySample: {
                isEntered: true,
                bestG: Number(bestG),
                belowBestG: Number(belowBestG),
                poorG: Number(poorG),
                bestPct,
                belowBestPct,
                poorPct
            },
            calculatedKg: { bestKg, belowBestKg, poorKg }
        };

        const record = await LoftLeaf.findOneAndUpdate(
            { date, route },
            { $set: updateData },
            { new: true, upsert: true }
        );

        res.status(200).json({ success: true, message: 'Factory sample saved successfully', data: record });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Add or Update Collector Sample
export const saveCollectorSample = async (req, res) => {
    try {
        // Retrieve leafCollectorName from request
        const { date, route, bestG, belowBestG, poorG, leafCollectorName } = req.body;

        const { bestPct, belowBestPct, poorPct } = calculatePercentages(bestG, belowBestG, poorG);

        const updateData = {
            leafCollectorName, 
            collectorSample: {
                isEntered: true,
                bestG: Number(bestG),
                belowBestG: Number(belowBestG),
                poorG: Number(poorG),
                bestPct,
                belowBestPct,
                poorPct
            }
        };

        const record = await LoftLeaf.findOneAndUpdate(
            { date, route },
            { $set: updateData },
            { new: true, upsert: true }
        );

        res.status(200).json({ success: true, message: 'Collector sample saved successfully', data: record });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. Get Daily or Monthly Report Data
export const getDailyReport = async (req, res) => {
    try {
        const { date, month } = req.query;
        let query = {};

        if (date) {
            query.date = date;
        } else if (month) {
            query.date = { $regex: `^${escapeRegex(month)}` }; 
        } else {
            return res.status(400).json({ success: false, message: "Date or Month is required" });
        }

        let records = await LoftLeaf.find(query).lean();

        // Sort by Factory Best % descending to calculate the Rank
        records.sort((a, b) => (b.factorySample?.bestPct || 0) - (a.factorySample?.bestPct || 0));

        // Add Rank property
        records = records.map((record, index) => ({
            ...record,
            gradeRank: (record.factorySample && record.factorySample.bestPct > 0) ? index + 1 : '-'
        }));

        // Sort back by Route name
        records.sort((a, b) => a.route.localeCompare(b.route, undefined, { numeric: true }));

        res.status(200).json({ success: true, data: records });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 4. Edit / Update Existing Record 
export const updateRecord = async (req, res) => {
    try {
        const { id } = req.params;
        
        const { route, arrivalTime, totalLeafQtyKg, factorySample, collectorSample, editedBy, factorySupervisorName, leafCollectorName } = req.body;

        let updateData = { 
            route, 
            arrivalTime,
            totalLeafQtyKg: Number(totalLeafQtyKg) || 0,
            factorySupervisorName, 
            leafCollectorName,     
            editedBy 
        };

        // Recalculate Factory Sample if provided
        if (factorySample) {
            const { bestPct, belowBestPct, poorPct } = calculatePercentages(factorySample.bestG, factorySample.belowBestG, factorySample.poorG);
            const totalKg = updateData.totalLeafQtyKg;
            
            updateData.factorySample = {
                isEntered: true,
                bestG: Number(factorySample.bestG),
                belowBestG: Number(factorySample.belowBestG),
                poorG: Number(factorySample.poorG),
                bestPct, belowBestPct, poorPct
            };

            updateData.calculatedKg = {
                bestKg: Number(((totalKg * bestPct) / 100).toFixed(2)),
                belowBestKg: Number(((totalKg * belowBestPct) / 100).toFixed(2)),
                poorKg: Number(((totalKg * poorPct) / 100).toFixed(2))
            };
        }

        // Recalculate Collector Sample if provided
        if (collectorSample) {
            const { bestPct, belowBestPct, poorPct } = calculatePercentages(collectorSample.bestG, collectorSample.belowBestG, collectorSample.poorG);
            
            updateData.collectorSample = {
                isEntered: true,
                bestG: Number(collectorSample.bestG),
                belowBestG: Number(collectorSample.belowBestG),
                poorG: Number(collectorSample.poorG),
                bestPct, belowBestPct, poorPct
            };
        }

        const updatedRecord = await LoftLeaf.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true } // Return the updated document
        );

        if (!updatedRecord) {
            return res.status(404).json({ success: false, message: "Record not found" });
        }

        res.status(200).json({ success: true, message: "Record updated successfully", data: updatedRecord });
    } catch (error) {
        console.error("Update Error:", error); 
        res.status(500).json({ success: false, message: error.message });
    }
};

// 5. Delete Record
export const deleteRecord = async (req, res) => {
    try {
        const { id } = req.params;
        
        const deletedRecord = await LoftLeaf.findByIdAndDelete(id);
        
        if (!deletedRecord) {
            return res.status(404).json({ success: false, message: "Record not found" });
        }

        res.status(200).json({ success: true, message: "Record deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const describeLoftConflict = (source, target, newDate) => {
    const reasons = [];
    if (source.date === newDate) {
        reasons.push(`Record is already on ${newDate}.`);
    } else if (target) {
        reasons.push(`Route "${source.route}" already exists on ${newDate} (unique index on date + route).`);
        if (source.factorySample?.isEntered && !target.factorySample?.isEntered) {
            reasons.push('Source has Factory Sample while target is missing Factory Sample (can Merge).');
        } else if (source.collectorSample?.isEntered && !target.collectorSample?.isEntered) {
            reasons.push('Source has Collector Sample while target is missing Collector Sample (can Merge).');
        } else if (source.factorySample?.isEntered && target.factorySample?.isEntered) {
            reasons.push('Both source and target already contain Factory Sample data.');
        }
    }
    return reasons.join(' ');
};

const summarizeLoftRecord = (rec) => ({
    _id: rec._id,
    date: rec.date,
    route: rec.route,
    arrivalTime: rec.arrivalTime || '',
    totalLeafQtyKg: Number(rec.totalLeafQtyKg) || 0,
    factorySupervisorName: rec.factorySupervisorName || '',
    leafCollectorName: rec.leafCollectorName || '',
    factorySample: {
        isEntered: Boolean(rec.factorySample?.isEntered),
        bestPct: Number(rec.factorySample?.bestPct) || 0,
        belowBestPct: Number(rec.factorySample?.belowBestPct) || 0,
        poorPct: Number(rec.factorySample?.poorPct) || 0,
    },
    collectorSample: {
        isEntered: Boolean(rec.collectorSample?.isEntered),
        bestPct: Number(rec.collectorSample?.bestPct) || 0,
        belowBestPct: Number(rec.collectorSample?.belowBestPct) || 0,
        poorPct: Number(rec.collectorSample?.poorPct) || 0,
    },
    updatedAt: rec.updatedAt || null,
});

// 6. Pre-Save Conflict Check for Developer Date Fixer
export const checkLoftLeafDateConflicts = async (req, res) => {
    try {
        const { recordIds = [], newDate } = req.body;
        if (!DATE_REGEX.test(newDate || '')) {
            return res.status(400).json({ success: false, message: 'Valid target date (YYYY-MM-DD) is required.' });
        }
        if (!Array.isArray(recordIds) || recordIds.length === 0) {
            return res.status(400).json({ success: false, message: 'Please select at least one Loft Leaf record.' });
        }

        const [sourceRecords, targetRecords] = await Promise.all([
            LoftLeaf.find({ _id: { $in: recordIds } }).lean(),
            LoftLeaf.find({ date: newDate }).lean(),
        ]);

        const targetByRoute = new Map(targetRecords.map((r) => [r.route, r]));

        const items = sourceRecords.map((src) => {
            const target = src.date === newDate ? null : targetByRoute.get(src.route) || null;
            const sameDate = src.date === newDate;
            const hasConflict = sameDate || Boolean(target);
            const conflictType = sameDate ? 'SAME_DATE' : target ? 'ROUTE_EXISTS' : 'READY';

            return {
                recordId: String(src._id),
                route: src.route,
                source: summarizeLoftRecord(src),
                conflictingTarget: target ? summarizeLoftRecord(target) : null,
                hasConflict,
                conflictType,
                conflictReason: hasConflict ? describeLoftConflict(src, target, newDate) : '',
            };
        });

        const conflictCount = items.filter((i) => i.hasConflict).length;

        return res.status(200).json({
            success: true,
            newDate,
            totalSelected: items.length,
            readyCount: items.length - conflictCount,
            conflictCount,
            items,
        });
    } catch (error) {
        console.error('Check Date Conflicts Error:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

// 7. Apply Developer Date Fix with Explicit Conflict Resolutions
export const fixLoftLeafDates = async (req, res) => {
    try {
        const { recordIds = [], newDate, resolutions = {} } = req.body;
        if (!DATE_REGEX.test(newDate || '')) {
            return res.status(400).json({ success: false, message: 'Valid target date (YYYY-MM-DD) is required.' });
        }
        if (!Array.isArray(recordIds) || recordIds.length === 0) {
            return res.status(400).json({ success: false, message: 'No records selected to update.' });
        }

        const editorName = req.user?.name || req.user?.username || 'Developer';

        const [sourceRecords, existingTargets] = await Promise.all([
            LoftLeaf.find({ _id: { $in: recordIds } }),
            LoftLeaf.find({ date: newDate }),
        ]);

        const targetByRoute = new Map(existingTargets.map((r) => [r.route, r]));

        // Pre-validate every record BEFORE mutating anything
        const unresolvedConflicts = [];
        for (const src of sourceRecords) {
            const idStr = String(src._id);
            const target = src.date === newDate ? null : targetByRoute.get(src.route) || null;
            const sameDate = src.date === newDate;

            if (sameDate) {
                if (resolutions[idStr] !== 'skip') {
                    unresolvedConflicts.push({
                        recordId: idStr,
                        route: src.route,
                        reason: describeLoftConflict(src, null, newDate),
                    });
                }
            } else if (target) {
                const action = resolutions[idStr];
                if (!['skip', 'overwrite', 'merge'].includes(action)) {
                    unresolvedConflicts.push({
                        recordId: idStr,
                        route: src.route,
                        reason: describeLoftConflict(src, target, newDate),
                    });
                }
            }
        }

        if (unresolvedConflicts.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Conflicts detected. Please review and select a resolution before saving.',
                conflicts: unresolvedConflicts,
            });
        }

        let movedCount = 0;
        let mergedCount = 0;
        let overwrittenCount = 0;
        let skippedCount = 0;

        for (const src of sourceRecords) {
            const idStr = String(src._id);
            const target = src.date === newDate ? null : targetByRoute.get(src.route) || null;

            if (src.date === newDate) {
                skippedCount++;
                continue;
            }

            if (!target) {
                src.date = newDate;
                src.editedBy = editorName;
                await src.save();
                movedCount++;
                continue;
            }

            const action = resolutions[idStr];
            if (action === 'skip') {
                skippedCount++;
                continue;
            }

            if (action === 'overwrite') {
                await LoftLeaf.findByIdAndDelete(target._id);
                src.date = newDate;
                src.editedBy = editorName;
                await src.save();
                overwrittenCount++;
                continue;
            }

            if (action === 'merge') {
                const mergedQty = Number(src.totalLeafQtyKg) > 0
                    ? Number(src.totalLeafQtyKg)
                    : Number(target.totalLeafQtyKg) || 0;

                const useSrcFactory = Boolean(src.factorySample?.isEntered);
                const mergedFactory = useSrcFactory ? src.factorySample : target.factorySample;
                const mergedCollector = src.collectorSample?.isEntered ? src.collectorSample : target.collectorSample;

                const bestPct = Number(mergedFactory?.bestPct) || 0;
                const belowBestPct = Number(mergedFactory?.belowBestPct) || 0;
                const poorPct = Number(mergedFactory?.poorPct) || 0;

                target.totalLeafQtyKg = mergedQty;
                target.arrivalTime = src.arrivalTime || target.arrivalTime;
                target.factorySupervisorName = src.factorySupervisorName || target.factorySupervisorName;
                target.leafCollectorName = src.leafCollectorName || target.leafCollectorName;
                target.factorySample = mergedFactory;
                target.collectorSample = mergedCollector;
                target.calculatedKg = {
                    bestKg: Number(((mergedQty * bestPct) / 100).toFixed(2)),
                    belowBestKg: Number(((mergedQty * belowBestPct) / 100).toFixed(2)),
                    poorKg: Number(((mergedQty * poorPct) / 100).toFixed(2)),
                };
                target.editedBy = editorName;

                await target.save();
                await LoftLeaf.findByIdAndDelete(src._id);
                mergedCount++;
            }
        }

        return res.status(200).json({
            success: true,
            message: `Date fix completed (Moved: ${movedCount}, Merged: ${mergedCount}, Overwritten: ${overwrittenCount}, Skipped: ${skippedCount}).`,
            summary: { movedCount, mergedCount, overwrittenCount, skippedCount },
        });
    } catch (error) {
        console.error('Fix LoftLeaf Dates Error:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};