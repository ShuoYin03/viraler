export class ContractValidationError extends Error {
  constructor(path, message) {
    super(`${path} ${message}`);
    this.name = "ContractValidationError";
    this.path = path;
  }
}

export function assertObject(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail(path, "must be an object");
  }
}

export function arrayOrEmpty(value, path) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail(path, "must be an array");
  return value;
}

export function stringArray(value, path) {
  if (!Array.isArray(value)) fail(path, "must be an array");
  return value.map((item, index) => nonEmptyString(item, `${path}[${index}]`));
}

export function uniqueStringArray(value, path) {
  return Array.from(new Set(stringArray(value, path)));
}

export function numberArray(value, path) {
  if (!Array.isArray(value)) fail(path, "must be an array");
  return value.map((item, index) => finiteNumber(item, `${path}[${index}]`));
}

export function requiredString(value, path) {
  if (value === undefined || value === null || String(value).trim() === "") {
    fail(path, "is required");
  }
  return String(value);
}

export function nonEmptyString(value, path) {
  if (typeof value !== "string" || value.trim() === "") {
    fail(path, "must be a non-empty string");
  }
  return value;
}

export function stringOrDefault(value, defaultValue, path) {
  if (value === undefined || value === null) return defaultValue;
  if (typeof value !== "string") fail(path, "must be a string");
  return value;
}

export function booleanOrDefault(value, defaultValue, path) {
  if (value === undefined || value === null) return defaultValue;
  if (typeof value !== "boolean") fail(path, "must be a boolean");
  return value;
}

export function positiveNumber(value, path) {
  const number = finiteNumber(value, path);
  if (number <= 0) fail(path, "must be greater than 0");
  return number;
}

export function nonNegativeNumber(value, path) {
  const number = finiteNumber(value, path);
  if (number < 0) fail(path, "must be greater than or equal to 0");
  return number;
}

export function unitNumber(value, path) {
  const number = finiteNumber(value, path);
  if (number < 0 || number > 1) fail(path, "must be between 0 and 1");
  return number;
}

export function finiteNumber(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(path, "must be a finite number");
  }
  return value;
}

export function fail(path, message) {
  throw new ContractValidationError(path, message);
}
