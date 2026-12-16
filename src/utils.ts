/**
 * 解析布尔值，支持 boolean、"true" 和 "1"。
 * @param value - 待解析的原始值，可以是任意类型
 * @param defaultValue - 当 `value` 为 `undefined` 时返回的默认值，默认为 `false`
 * @returns 解析后的布尔值；当 value 为 `true`、`"true"` 或 `"1"` 时返回 `true`，当 value 为 `undefined` 时返回 `defaultValue`，否则返回 `false`
 */
export function parseBool(value: unknown, defaultValue = false): boolean {
    if (typeof value === "undefined") return defaultValue;
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        return value.toLowerCase() === "true" || value === "1";
    }
    return false;
}

/**
 * 将任意值解析为整数。
 * @description 若值为 `null` 或 `undefined` 则直接返回默认值；若解析结果为 `NaN` 也返回默认值。
 * @param value - 待解析的原始值
 * @param defaultValue - 解析失败时的回退值，默认为 `0`
 * @returns 解析成功时返回对应整数，否则返回 `defaultValue`
 */
export function parseNumber(value: unknown, defaultValue = 0): number {
    if (value === null || typeof value === "undefined") {
        return defaultValue;
    }

    const num = parseInt(String(value), 10);
    return Number.isNaN(num) ? defaultValue : num;
}
