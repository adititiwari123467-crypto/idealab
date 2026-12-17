import { College } from '../models/College.js';
import { CutoffRecord } from '../models/CutoffRecord.js';

/**
 * Evaluates verified cutoff records against a student's exam profile.
 * Never fabricates cutoffs or guarantees admission.
 */
export async function evaluateAdmissionMatches(profileInput) {
  const {
    examName,
    rank,
    percentile,
    score,
    category = 'OPEN',
    domicileState,
    preferredBranches = [],
    maxAnnualBudgetInr,
    preferredLocations = []
  } = profileInput;

  const colleges = await College.find({ acceptedExams: examName }).lean();
  const collegeIds = colleges.map((c) => c._id);

  const cutoffQuery = {
    collegeId: { $in: collegeIds },
    examName,
    category
  };
  const cutoffs = await CutoffRecord.find(cutoffQuery).sort({ year: -1 }).lean();

  const collegeById = new Map(colleges.map((c) => [c._id.toString(), c]));
  const matches = [];

  for (const cutoff of cutoffs) {
    const college = collegeById.get(cutoff.collegeId.toString());
    if (!college) continue;

    // Filter by budget if specified
    if (maxAnnualBudgetInr && college.annualFeeInr > maxAnnualBudgetInr) {
      continue;
    }

    // Filter by preferred location if specified
    if (preferredLocations.length > 0) {
      const locMatch = preferredLocations.some(
        (loc) =>
          college.state.toLowerCase().includes(loc.toLowerCase()) ||
          college.city.toLowerCase().includes(loc.toLowerCase())
      );
      if (!locMatch) continue;
    }

    // Filter by preferred branch if specified
    if (preferredBranches.length > 0) {
      const branchMatch = preferredBranches.some((b) =>
        cutoff.branch.toLowerCase().includes(b.toLowerCase())
      );
      if (!branchMatch) continue;
    }

    // Respect Home State (HS) vs Other State (OS) quota rules
    const isHomeState =
      domicileState && college.state.toLowerCase() === domicileState.trim().toLowerCase();
    if (cutoff.quota === 'HS' && !isHomeState) continue;
    if (cutoff.quota === 'OS' && isHomeState) continue;

    let confidenceLevel = 'Insufficient Data';
    let comparisonMetric = '';
    let eligibilityStatus = 'Check Required';

    if ((examName === 'JEE Main' || examName === 'JEE Advanced') && rank && cutoff.closingRank) {
      const ratio = rank / cutoff.closingRank;
      if (ratio <= 0.85) {
        confidenceLevel = 'High';
        eligibilityStatus = 'Within Historical Cutoff';
      } else if (ratio <= 1.05) {
        confidenceLevel = 'Moderate';
        eligibilityStatus = 'Borderline / Round-Dependent';
      } else if (ratio <= 1.28) {
        confidenceLevel = 'Reach';
        eligibilityStatus = 'Above Closing Rank (Reach)';
      } else {
        continue; // Too far outside cutoff to be realistic
      }
      comparisonMetric = `Your Rank ${rank} vs ${cutoff.year} Closing Rank ${cutoff.closingRank} (${cutoff.quota})`;
    } else if (examName === 'JEE Main' && percentile && cutoff.closingPercentile) {
      const diff = percentile - cutoff.closingPercentile;
      if (diff >= 1.2) {
        confidenceLevel = 'High';
        eligibilityStatus = 'Above Historical Percentile';
      } else if (diff >= -0.8) {
        confidenceLevel = 'Moderate';
        eligibilityStatus = 'Borderline Percentile';
      } else if (diff >= -3.0) {
        confidenceLevel = 'Reach';
        eligibilityStatus = 'Below Historical Percentile (Reach)';
      } else {
        continue;
      }
      comparisonMetric = `Your ${percentile}%ile vs ${cutoff.year} Closing ${cutoff.closingPercentile}%ile`;
    } else if (examName === 'CUET' && score && cutoff.closingCuetScore) {
      const diff = score - cutoff.closingCuetScore;
      if (diff >= 15) {
        confidenceLevel = 'High';
        eligibilityStatus = 'Above Historical CUET Score';
      } else if (diff >= -10) {
        confidenceLevel = 'Moderate';
        eligibilityStatus = 'Borderline CUET Score';
      } else if (diff >= -35) {
        confidenceLevel = 'Reach';
        eligibilityStatus = 'Below Historical Score (Reach)';
      } else {
        continue;
      }
      comparisonMetric = `Your CUET Score ${score} vs ${cutoff.year} Cutoff ${cutoff.closingCuetScore}`;
    } else {
      comparisonMetric = `Verified ${cutoff.year} cutoff recorded (${
        cutoff.closingRank ? `Closing Rank ${cutoff.closingRank}` : `Cutoff ${cutoff.closingCuetScore || cutoff.closingPercentile}`
      }) — enter corresponding rank/score for direct comparison.`;
    }

    matches.push({
      collegeId: college._id,
      collegeName: college.name,
      shortName: college.shortName,
      institutionType: college.institutionType,
      city: college.city,
      state: college.state,
      branch: cutoff.branch,
      category: cutoff.category,
      quota: cutoff.quota,
      cutoffYear: cutoff.year,
      openingRank: cutoff.openingRank || null,
      closingRank: cutoff.closingRank || null,
      closingPercentile: cutoff.closingPercentile || null,
      closingCuetScore: cutoff.closingCuetScore || null,
      annualFeeInr: college.annualFeeInr,
      medianPackageLpa: college.medianPackageLpa,
      highestPackageLpa: college.highestPackageLpa,
      placementRatePercent: college.placementRatePercent,
      nirfRank: college.nirfRank,
      eligibilitySummary: college.eligibilitySummary,
      confidenceLevel,
      eligibilityStatus,
      comparisonMetric,
      sourceReference: cutoff.sourceReference,
      dataSourceLabel: college.dataSourceLabel
    });
  }

  const priorityOrder = { High: 0, Moderate: 1, Reach: 2, 'Insufficient Data': 3 };
  matches.sort((a, b) => {
    const pDiff = priorityOrder[a.confidenceLevel] - priorityOrder[b.confidenceLevel];
    if (pDiff !== 0) return pDiff;
    return (a.nirfRank || 999) - (b.nirfRank || 999);
  });

  return {
    matches: matches.slice(0, 25),
    totalVerifiedCollegesChecked: colleges.length,
    disclaimer:
      'Admission possibilities are statistical estimates derived from historical verified cutoff references (JoSAA/CSAB/University Counselling). Official round-wise cutoffs vary annually based on seat matrix, category, and applicant pool; admission is never guaranteed.'
  };
}
