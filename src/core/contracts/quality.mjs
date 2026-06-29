import {
  assertObject,
  nonNegativeNumber,
  positiveNumber,
  stringArray,
  unitNumber
} from "./validation.mjs";

export function createQualityReportContract(report, path = "qualityReport") {
  assertObject(report, path);

  return {
    ...report,
    averageSelectedQuality: unitNumber(report.averageSelectedQuality ?? 0, `${path}.averageSelectedQuality`),
    selectedClipCount: nonNegativeNumber(report.selectedClipCount ?? 0, `${path}.selectedClipCount`),
    timelineDurationSec: nonNegativeNumber(report.timelineDurationSec ?? 0, `${path}.timelineDurationSec`),
    targetDurationSec: positiveNumber(report.targetDurationSec, `${path}.targetDurationSec`),
    warnings: stringArray(report.warnings ?? [], `${path}.warnings`)
  };
}
