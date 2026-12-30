import { GreenLeaf } from '../models/GreenLeaf.js';
import { Production } from '../models/Production.js';
import { Labour } from '../models/Labour.js';
import SellingDetails from '../models/SellingDetails.js';
import PackingStock from '../Packing/models/PackingStock.js';
import RawMaterialStock from '../Packing/models/RawMaterialStock.js';
import PendingTransfer from '../Packing/models/PendingTransfer.js';
import LocalSale from '../Packing/models/LocalSaleModel.js';
import TeaCenterIssue from '../Packing/models/TeaCenterIssueModel.js';
import FactoryLog from '../factory/models/FactoryLog.js';
import DailySummary from '../localsale/models/DailySummary.js';
import IssueTypeSummary from '../localsale/models/IssueTypeSummary.js';
import LoftLeaf from '../manufacturer/models/LoftLeaf.js';
import User from '../models/User.js';

const round2 = (n) => Number((Number(n) || 0).toFixed(2));

function getMonthBounds(monthStr) {
  const valid = /^\d{4}-\d{2}$/.test(monthStr || '')
    ? monthStr
    : new Date().toISOString().slice(0, 7);
  const [y, m] = valid.split('-').map(Number);
  const startDate = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
  return { month: valid, startDate, endDate };
}

export const getAdminExecutiveOverview = async (req, res) => {
  try {
    const { month, startDate, endDate } = getMonthBounds(req.query.month);
    const monthRegex = new RegExp(`^${month}`);
    const dateRangeQuery = { date: { $gte: startDate, $lte: endDate } };

    const [
      glRecords,
      prodRecords,
      labourRecords,
      sellingRecords,
      packingStocks,
      rawMaterialStocks,
      pendingTransfers,
      packingLocalSales,
      packingTeaCenter,
      factoryLogs,
      localDailySummaries,
      localIssueSummaries,
      loftLeafRecords,
      totalUsersCount,
    ] = await Promise.all([
      GreenLeaf.find(dateRangeQuery).sort({ date: 1 }).lean(),
      Production.find(dateRangeQuery).sort({ date: 1 }).lean(),
      Labour.find(dateRangeQuery).lean(),
      SellingDetails.find(dateRangeQuery).lean(),
      PackingStock.find({}).sort({ totalBulkStockKg: -1 }).lean(),
      RawMaterialStock.find({}).lean(),
      PendingTransfer.countDocuments({ status: 'Pending' }),
      LocalSale.find(dateRangeQuery).lean(),
      TeaCenterIssue.find(dateRangeQuery).lean(),
      FactoryLog.find(dateRangeQuery).sort({ date: 1 }).lean(),
      DailySummary.find({ date: monthRegex }).lean(),
      IssueTypeSummary.find({ date: monthRegex }).lean(),
      LoftLeaf.find({ date: monthRegex }).sort({ date: 1 }).lean(),
      User.countDocuments({}),
    ]);

    // 1. H/T FACTORY (HANDMADE)
    const hmReceivedGL = glRecords.reduce((s, r) => s + (Number(r.totalWeight) || 0), 0);
    const hmSelectedGL = glRecords.reduce((s, r) => s + (Number(r.selectedWeight) || 0), 0);
    const hmReturnedGL = glRecords.reduce((s, r) => s + (Number(r.returnedWeight) || 0), 0);
    const hmMadeTea = prodRecords.reduce((s, r) => s + (Number(r.madeTeaWeight) || 0), 0);
    const hmSelectedTea = prodRecords.reduce((s, r) => s + (Number(r.selectedTeaWeight) || 0), 0);
    const hmOutTurnPct =
      hmSelectedTea > 0
        ? (hmMadeTea / hmSelectedTea) * 100
        : hmSelectedGL > 0
        ? (hmMadeTea / hmSelectedGL) * 100
        : 0;
    const hmDryerUnits = prodRecords.reduce(
      (s, r) => s + (Number(r?.dryerDetails?.units) || 0),
      0
    );
    const hmSelectionWorkers = labourRecords.reduce((s, r) => s + (Number(r.workerCount) || 0), 0);
    const hmSalesLkr = sellingRecords.reduce(
      (s, doc) =>
        s +
        (doc.records || []).reduce((rs, item) => rs + (Number(item.totalLkr) || 0), 0),
      0
    );

    // Daily chart & tea-type breakdown for H/T Factory
    const hmDailyMap = {};
    glRecords.forEach((g) => {
      const d = g.date ? new Date(g.date).toISOString().slice(0, 10) : null;
      if (!d) return;
      if (!hmDailyMap[d]) hmDailyMap[d] = { date: d.slice(8, 10), fullDate: d, greenLeaf: 0, madeTea: 0 };
      hmDailyMap[d].greenLeaf += Number(g.selectedWeight) || 0;
    });
    const hmTeaTypeMap = {};
    prodRecords.forEach((p) => {
      const d = p.date ? new Date(p.date).toISOString().slice(0, 10) : null;
      if (d) {
        if (!hmDailyMap[d]) hmDailyMap[d] = { date: d.slice(8, 10), fullDate: d, greenLeaf: 0, madeTea: 0 };
        hmDailyMap[d].madeTea += Number(p.madeTeaWeight) || 0;
      }
      const t = p.teaType || 'Other';
      hmTeaTypeMap[t] = (hmTeaTypeMap[t] || 0) + (Number(p.madeTeaWeight) || 0);
    });

    const hmDailyChart = Object.values(hmDailyMap)
      .sort((a, b) => a.fullDate.localeCompare(b.fullDate))
      .map((item) => ({
        ...item,
        greenLeaf: round2(item.greenLeaf),
        madeTea: round2(item.madeTea),
      }));

    const hmTopTeas = Object.entries(hmTeaTypeMap)
      .map(([name, madeTeaKg]) => ({ name, madeTeaKg: round2(madeTeaKg) }))
      .sort((a, b) => b.madeTeaKg - a.madeTeaKg)
      .slice(0, 5);

    // 2. PACKING SECTION
    const pkTotalBulkKg = packingStocks.reduce(
      (s, item) => s + (Number(item.totalBulkStockKg) || 0),
      0
    );
    const pkLowTeaItems = packingStocks.filter(
      (item) => (Number(item.totalBulkStockKg) || 0) > 0 && (Number(item.totalBulkStockKg) || 0) < 15
    );
    const pkLowRawMaterials = rawMaterialStocks.filter(
      (rm) => (Number(rm.totalQuantity) || 0) <= 10
    );
    const pkLocalDispatchedKg = packingLocalSales.reduce(
      (s, r) => s + (Number(r.totalQtyKg) || 0),
      0
    );
    const pkTeaCenterDispatchedKg = packingTeaCenter.reduce(
      (s, r) => s + (Number(r.totalQtyKg) || 0),
      0
    );
    const pkTopStocks = packingStocks.slice(0, 6).map((s) => ({
      name: s.productName,
      stockKg: round2(s.totalBulkStockKg),
    }));

    // 3. MAIN FACTORY SECTION
    const facTotalGL = factoryLogs.reduce(
      (s, r) => s + (Number(r?.greenLeaf?.totalToday) || 0),
      0
    );
    const facEstateGL = factoryLogs.reduce(
      (s, r) => s + (Number(r?.greenLeaf?.estateLeaf?.today) || 0),
      0
    );
    const facBoughtGL = factoryLogs.reduce(
      (s, r) => s + (Number(r?.greenLeaf?.broughtLeaf?.today) || 0),
      0
    );
    const facMadeTea = factoryLogs.reduce((s, r) => s + (Number(r?.madeTea?.today) || 0), 0);
    const facDispatched = factoryLogs.reduce((s, r) => s + (Number(r.dispatch) || 0), 0);
    const facLocalSale = factoryLogs.reduce((s, r) => s + (Number(r.localSaleAndGratis) || 0), 0);
    const latestFactoryLog = factoryLogs.length > 0 ? factoryLogs[factoryLogs.length - 1] : null;
    const facLatestBalance = latestFactoryLog ? Number(latestFactoryLog.factoryBalance) || 0 : 0;

    const facDailyChart = factoryLogs.map((log) => ({
      date: log.date ? new Date(log.date).toISOString().slice(8, 10) : '',
      madeTea: round2(log?.madeTea?.today),
      dispatched: round2(log.dispatch),
      balance: round2(log.factoryBalance),
    }));

    // 4. LOCAL SALE SECTION (Net Sales = Daily OUT - Issues)
    const lsMap = {};
    let lsTotalOutKg = 0;
    let lsTotalIssuesKg = 0;

    localDailySummaries.forEach((doc) => {
      (doc.items || []).forEach((item) => {
        const qty = Number(item.out) || 0;
        lsTotalOutKg += qty;
        const label = `${item.categoryTitle || item.categoryId} (${item.size})`;
        if (!lsMap[label]) lsMap[label] = { name: label, out: 0, issues: 0 };
        lsMap[label].out += qty;
      });
    });

    localIssueSummaries.forEach((doc) => {
      (doc.items || []).forEach((item) => {
        const qty = Number(item.out) || 0;
        lsTotalIssuesKg += qty;
        const label = `${item.categoryTitle || item.categoryId} (${item.size})`;
        if (!lsMap[label]) lsMap[label] = { name: label, out: 0, issues: 0 };
        lsMap[label].issues += qty;
      });
    });

    const lsNetSalesKg = Math.max(0, lsTotalOutKg - lsTotalIssuesKg);
    const lsTopItems = Object.values(lsMap)
      .map((item) => ({
        name: item.name,
        netKg: round2(Math.max(0, item.out - item.issues)),
      }))
      .filter((i) => i.netKg > 0)
      .sort((a, b) => b.netKg - a.netKg)
      .slice(0, 5);

    // 5. MANUFACTURING SECTION (Loft Leaf Quality)
    const mfgTotalLeafKg = loftLeafRecords.reduce(
      (s, r) => s + (Number(r.totalLeafQtyKg) || 0),
      0
    );
    const mfgBestKg = loftLeafRecords.reduce(
      (s, r) => s + (Number(r?.calculatedKg?.bestKg) || 0),
      0
    );
    const mfgBelowKg = loftLeafRecords.reduce(
      (s, r) => s + (Number(r?.calculatedKg?.belowBestKg) || 0),
      0
    );
    const mfgPoorKg = loftLeafRecords.reduce(
      (s, r) => s + (Number(r?.calculatedKg?.poorKg) || 0),
      0
    );

    const mfgAvgBestPct = mfgTotalLeafKg > 0 ? (mfgBestKg / mfgTotalLeafKg) * 100 : 0;
    const mfgAvgBelowPct = mfgTotalLeafKg > 0 ? (mfgBelowKg / mfgTotalLeafKg) * 100 : 0;
    const mfgAvgPoorPct = mfgTotalLeafKg > 0 ? (mfgPoorKg / mfgTotalLeafKg) * 100 : 0;

    // Cross-section Alerts
    const alerts = [];
    if (pendingTransfers > 0) {
      alerts.push({
        level: 'warning',
        section: 'Packing Section',
        message: `${pendingTransfers} pending tea transfer(s) awaiting acceptance in Packing.`,
      });
    }
    if (pkLowTeaItems.length > 0 || pkLowRawMaterials.length > 0) {
      alerts.push({
        level: 'warning',
        section: 'Packing Inventory',
        message: `${pkLowTeaItems.length} low bulk tea grade(s) (<15 kg) and ${pkLowRawMaterials.length} low raw material(s).`,
      });
    }
    if (hmSelectedGL > 0 && hmOutTurnPct > 0 && hmOutTurnPct < 20) {
      alerts.push({
        level: 'warning',
        section: 'H/T Factory',
        message: `Monthly Out-Turn % is ${round2(hmOutTurnPct)}% (below 20% target).`,
      });
    }
    if (mfgTotalLeafKg > 0 && mfgAvgPoorPct > 15) {
      alerts.push({
        level: 'warning',
        section: 'Manufacturing',
        message: `Poor leaf share reached ${round2(mfgAvgPoorPct)}% of evaluated green leaf.`,
      });
    }

    res.status(200).json({
      month,
      generatedAt: new Date().toISOString(),
      meta: {
        totalUsers: totalUsersCount,
      },
      handmade: {
        receivedGLKg: round2(hmReceivedGL),
        selectedGLKg: round2(hmSelectedGL),
        returnedGLKg: round2(hmReturnedGL),
        madeTeaKg: round2(hmMadeTea),
        outTurnPct: round2(hmOutTurnPct),
        dryerUnits: round2(hmDryerUnits),
        selectionWorkerDays: hmSelectionWorkers,
        salesLkr: round2(hmSalesLkr),
        recordCount: prodRecords.length,
        dailyChart: hmDailyChart,
        topTeas: hmTopTeas,
      },
      packing: {
        totalBulkStockKg: round2(pkTotalBulkKg),
        pendingTransfers,
        localDispatchedKg: round2(pkLocalDispatchedKg),
        teaCenterDispatchedKg: round2(pkTeaCenterDispatchedKg),
        totalDispatchedKg: round2(pkLocalDispatchedKg + pkTeaCenterDispatchedKg),
        lowTeaCount: pkLowTeaItems.length,
        lowRawMaterialCount: pkLowRawMaterials.length,
        teaProductCount: packingStocks.length,
        topStocks: pkTopStocks,
      },
      factory: {
        totalGLKg: round2(facTotalGL),
        estateGLKg: round2(facEstateGL),
        boughtGLKg: round2(facBoughtGL),
        madeTeaKg: round2(facMadeTea),
        dispatchedKg: round2(facDispatched),
        localSaleKg: round2(facLocalSale),
        latestBalanceKg: round2(facLatestBalance),
        logDays: factoryLogs.length,
        dailyChart: facDailyChart,
      },
      localSale: {
        totalOutKg: round2(lsTotalOutKg),
        totalIssuesKg: round2(lsTotalIssuesKg),
        netSalesKg: round2(lsNetSalesKg),
        activeDays: localDailySummaries.length,
        topItems: lsTopItems,
      },
      manufacturer: {
        totalEvaluatedKg: round2(mfgTotalLeafKg),
        bestKg: round2(mfgBestKg),
        belowBestKg: round2(mfgBelowKg),
        poorKg: round2(mfgPoorKg),
        avgBestPct: round2(mfgAvgBestPct),
        avgBelowPct: round2(mfgAvgBelowPct),
        avgPoorPct: round2(mfgAvgPoorPct),
        evaluationsCount: loftLeafRecords.length,
      },
      alerts,
    });
  } catch (error) {
    console.error('Admin Executive Overview Error:', error);
    res.status(500).json({ message: 'Failed to load executive overview.' });
  }
};

export const getYearInReview = async (req, res) => {
  try {
    const rawYear = Number(req.query.year) || 2026;
    const year = Math.min(2100, Math.max(2000, rawYear));
    const startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    const yearRegex = new RegExp(`^${year}-`);
    const dateRange = { date: { $gte: startDate, $lte: endDate } };

    const [
      hmProdAgg,
      hmGlAgg,
      hmSalesAgg,
      factoryAgg,
      pkLocalAgg,
      pkCenterAgg,
      lsOutAgg,
      lsIssueAgg,
    ] = await Promise.all([
      Production.aggregate([
        { $match: dateRange },
        { $group: { _id: null, madeTeaKg: { $sum: '$madeTeaWeight' }, batches: { $sum: 1 } } },
      ]),
      GreenLeaf.aggregate([
        { $match: dateRange },
        { $group: { _id: null, greenLeafKg: { $sum: '$selectedWeight' } } },
      ]),
      SellingDetails.aggregate([
        { $match: dateRange },
        { $unwind: { path: '$records', preserveNullAndEmptyArrays: false } },
        { $group: { _id: null, salesLkr: { $sum: '$records.totalLkr' } } },
      ]),
      FactoryLog.aggregate([
        { $match: dateRange },
        {
          $group: {
            _id: null,
            madeTeaKg: { $sum: '$madeTea.today' },
            dispatchedKg: { $sum: '$dispatch' },
            localSaleKg: { $sum: '$localSaleAndGratis' },
            days: { $sum: 1 },
          },
        },
      ]),
      LocalSale.aggregate([
        { $match: dateRange },
        { $group: { _id: null, qtyKg: { $sum: '$totalQtyKg' } } },
      ]),
      TeaCenterIssue.aggregate([
        { $match: dateRange },
        { $group: { _id: null, qtyKg: { $sum: '$totalQtyKg' } } },
      ]),
      DailySummary.aggregate([
        { $match: { date: yearRegex } },
        { $unwind: { path: '$items', preserveNullAndEmptyArrays: false } },
        { $group: { _id: null, qtyKg: { $sum: '$items.out' } } },
      ]),
      IssueTypeSummary.aggregate([
        { $match: { date: yearRegex } },
        { $unwind: { path: '$items', preserveNullAndEmptyArrays: false } },
        { $group: { _id: null, qtyKg: { $sum: '$items.out' } } },
      ]),
    ]);

    const handmadeMadeTeaKg = round2(hmProdAgg[0]?.madeTeaKg);
    const handmadeBatches = Number(hmProdAgg[0]?.batches) || 0;
    const handmadeGreenLeafKg = round2(hmGlAgg[0]?.greenLeafKg);
    const handmadeSalesLkr = round2(hmSalesAgg[0]?.salesLkr);

    const factoryMadeTeaKg = round2(factoryAgg[0]?.madeTeaKg);
    const factoryDispatchedKg = round2(factoryAgg[0]?.dispatchedKg);
    const factoryLocalSaleKg = round2(factoryAgg[0]?.localSaleKg);
    const factoryActiveDays = Number(factoryAgg[0]?.days) || 0;

    const packingLocalSaleKg = round2(pkLocalAgg[0]?.qtyKg);
    const packingTeaCenterKg = round2(pkCenterAgg[0]?.qtyKg);
    const packingTotalDispatchedKg = round2(packingLocalSaleKg + packingTeaCenterKg);

    const localSaleNetKg = round2(
      Math.max(0, (Number(lsOutAgg[0]?.qtyKg) || 0) - (Number(lsIssueAgg[0]?.qtyKg) || 0))
    );

    res.status(200).json({
      year,
      handmadeMadeTeaKg,
      handmadeBatches,
      handmadeGreenLeafKg,
      handmadeSalesLkr,
      factoryMadeTeaKg,
      factoryDispatchedKg,
      factoryLocalSaleKg,
      factoryActiveDays,
      packingLocalSaleKg,
      packingTeaCenterKg,
      packingTotalDispatchedKg,
      localSaleNetKg,
      totalTeaProducedKg: round2(handmadeMadeTeaKg + factoryMadeTeaKg),
      totalDispatchedKg: round2(factoryDispatchedKg + packingTotalDispatchedKg),
    });
  } catch (error) {
    console.error('Year In Review Error:', error);
    res.status(500).json({ message: 'Failed to load year in review data.' });
  }
};
