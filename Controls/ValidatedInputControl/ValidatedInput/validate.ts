/** Pure validation helpers, unit tested in tests/validate.test.ts. */

export type Preset = "custom" | "email" | "phone" | "url" | "zip" | "ukpostcode" | "iban" | "digits";

export interface Rule {
    test: (value: string) => boolean;
    /** Resource key of the placeholder shown for this preset, if any. */
    placeholderKey?: string;
}

/**
 * Reads the Regular expression property. Plain text is the pattern itself (as in the original);
 * /pattern/flags is also accepted, for example /^[a-z]+$/i for case-insensitive.
 * Returns undefined for an empty property and { error } for a pattern that isn't valid.
 */
export function parsePattern(raw: string | null | undefined, wholeValue: boolean): { regex: RegExp } | { error: string } | undefined {
    const s = (raw ?? "").trim();
    if (!s) return undefined;
    let source = s;
    let flags = "";
    const literal = /^\/([\s\S]+)\/([a-z]*)$/.exec(s);
    if (literal) {
        source = literal[1];
        flags = literal[2].replace(/[gy]/g, ""); // g and y make test() stateful
    }
    if (wholeValue) source = `^(?:${source})$`;
    try {
        return { regex: new RegExp(source, flags) };
    } catch (e) {
        return { error: (e as Error).message };
    }
}

/** IBAN: country code, check digits, then the mod-97 checksum (ISO 13616). */
export function isValidIban(value: string): boolean {
    const s = value.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    const rearranged = s.slice(4) + s.slice(0, 4);
    let rem = 0;
    for (const ch of rearranged) {
        const n = ch >= "A" ? String(ch.charCodeAt(0) - 55) : ch;
        for (const d of n) rem = (rem * 10 + Number(d)) % 97;
    }
    return rem === 1;
}

export const PRESETS: Record<Exclude<Preset, "custom">, Rule> = {
    // Pragmatic e-mail check: something@something.tld, no spaces.
    email: { test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), placeholderKey: "Placeholder_Email" },
    // International or local numbers: digits with optional +, spaces, dots, dashes and brackets; 7 to 15 digits.
    phone: {
        test: (v) => /^\+?[\d\s().-]+$/.test(v) && (v.match(/\d/g)?.length ?? 0) >= 7 && (v.match(/\d/g)?.length ?? 0) <= 15,
        placeholderKey: "Placeholder_Phone",
    },
    url: {
        test: (v) => {
            try {
                const u = new URL(v);
                return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
            } catch {
                return false;
            }
        },
        placeholderKey: "Placeholder_Url",
    },
    zip: { test: (v) => /^\d{5}(-\d{4})?$/.test(v), placeholderKey: "Placeholder_Zip" },
    ukpostcode: { test: (v) => /^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i.test(v), placeholderKey: "Placeholder_UkPostcode" },
    iban: { test: isValidIban, placeholderKey: "Placeholder_Iban" },
    digits: { test: (v) => /^\d+$/.test(v) },
};

export function readPreset(raw: string | null | undefined): Preset {
    return raw && Object.prototype.hasOwnProperty.call(PRESETS, raw) ? (raw as Preset) : "custom";
}

export type Outcome =
    | { state: "empty" }
    | { state: "valid"; value: string }
    | { state: "invalid"; value: string }
    /** The pattern itself is broken: the maker should fix it, users aren't blocked. */
    | { state: "badPattern"; value: string; error: string };

/**
 * Checks what the user typed. The value is trimmed first, so stray spaces don't make an entry invalid.
 * A preset is checked first; a regular expression, if also set, must match as well.
 */
export function check(input: string, preset: Preset, pattern: ReturnType<typeof parsePattern>): Outcome {
    const value = input.trim();
    if (!value) return { state: "empty" };
    if (pattern && "error" in pattern) return { state: "badPattern", value, error: pattern.error };
    if (preset !== "custom" && !PRESETS[preset].test(value)) return { state: "invalid", value };
    if (pattern && !pattern.regex.test(value)) return { state: "invalid", value };
    return { state: "valid", value };
}

export type OnInvalid = "keep" | "clear" | "save";

/**
 * What to save for an outcome:
 *   keep   don't change the field (the original's behaviour)
 *   clear  empty the field, so a required field stops the record being saved
 *   save   save it anyway and show the message as a warning
 * Returns undefined for "don't change the field".
 */
export function valueToSave(outcome: Outcome, onInvalid: OnInvalid): string | null | undefined {
    switch (outcome.state) {
        case "empty":
            return null;
        case "valid":
        case "badPattern":
            return outcome.value;
        case "invalid":
            return onInvalid === "save" ? outcome.value : onInvalid === "clear" ? null : undefined;
    }
}
