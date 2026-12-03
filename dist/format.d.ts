/**
 * Display helpers. Values from the API stay as they are; these only format them for people.
 */
declare const PREFIX: {
    readonly salesorder: "SO";
    readonly estimate: "EST";
    readonly invoice: "INV";
};
/**
 * A document number for display: `formatTranid('salesorder', '1640257')` → "SO1640257".
 * A value that already has letters (its own prefix) is returned unchanged, and "—" when none
 * has been issued yet (null).
 */
export declare function formatTranid(type: keyof typeof PREFIX, tranid: string | null | undefined): string;
/** `2026-11-30` or `2026-11-30T14:05:00` → "Nov 30, 2026" (no time-zone shift: the API sends account time). */
export declare function formatDate(value: string | null | undefined): string;
/** 1234.5 → "$1,234.50" */
export declare function formatMoney(value: number | null | undefined): string;
export {};
