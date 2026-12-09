import { test } from "node:test";
import assert from "node:assert/strict";
import { check, isValidIban, parsePattern, PRESETS, readPreset, valueToSave } from "../ValidatedInputControl/validate.ts";

test("parsePattern: plain text, literal with flags, whole value, errors", () => {
    assert.equal(parsePattern("", true), undefined);
    const plain = parsePattern("\\d{3}", false);
    assert.ok(plain && "regex" in plain && plain.regex.test("ab123cd")); // the original matched anywhere
    const whole = parsePattern("\\d{3}", true);
    assert.ok(whole && "regex" in whole && !whole.regex.test("ab123cd") && whole.regex.test("123"));
    const ci = parsePattern("/^[a-z]+$/gi", false);
    assert.ok(ci && "regex" in ci && ci.regex.test("ABC") && ci.regex.test("ABC")); // no g: test() stays stateless
    assert.ok(ci && "regex" in ci && ci.regex.flags === "i");
    const alt = parsePattern("cat|dog", true);
    assert.ok(alt && "regex" in alt && alt.regex.test("dog") && !alt.regex.test("dogs"));
    const bad = parsePattern("([a-z", true);
    assert.ok(bad && "error" in bad);
});

test("IBAN checksum", () => {
    assert.ok(isValidIban("GB82 WEST 1234 5698 7654 32"));
    assert.ok(isValidIban("de89370400440532013000"));
    assert.ok(!isValidIban("GB82 WEST 1234 5698 7654 33"));
    assert.ok(!isValidIban("GB82"));
});

test("presets", () => {
    assert.ok(PRESETS.email.test("someone@contoso.com"));
    assert.ok(!PRESETS.email.test("someone@contoso"));
    assert.ok(!PRESETS.email.test("some one@contoso.com"));
    assert.ok(PRESETS.phone.test("+44 (0)20 7946 0958"));
    assert.ok(PRESETS.phone.test("555-0100 12"));
    assert.ok(!PRESETS.phone.test("12345"));
    assert.ok(!PRESETS.phone.test("call me"));
    assert.ok(PRESETS.url.test("https://contoso.com/path?q=1"));
    assert.ok(!PRESETS.url.test("javascript:alert(1)"));
    assert.ok(!PRESETS.url.test("contoso.com"));
    assert.ok(PRESETS.zip.test("98052") && PRESETS.zip.test("98052-6399") && !PRESETS.zip.test("9805"));
    assert.ok(PRESETS.ukpostcode.test("SW1A 1AA") && PRESETS.ukpostcode.test("m11ae") && !PRESETS.ukpostcode.test("12345"));
    assert.ok(PRESETS.digits.test("0042") && !PRESETS.digits.test("4.2"));
    assert.equal(readPreset("email"), "email");
    assert.equal(readPreset("toString"), "custom");
    assert.equal(readPreset(null), "custom");
});

test("check combines preset and pattern and trims", () => {
    const p = parsePattern("@contoso\\.com$", false);
    assert.deepEqual(check("  a@contoso.com ", "email", p), { state: "valid", value: "a@contoso.com" });
    assert.equal(check("a@fabrikam.com", "email", p).state, "invalid");
    assert.equal(check("   ", "email", p).state, "empty");
    assert.equal(check("anything", "custom", undefined).state, "valid");
    assert.equal(check("x", "custom", parsePattern("(", true)).state, "badPattern");
});

test("valueToSave follows the On invalid setting", () => {
    const bad = { state: "invalid", value: "x" } as const;
    assert.equal(valueToSave(bad, "keep"), undefined);
    assert.equal(valueToSave(bad, "clear"), null);
    assert.equal(valueToSave(bad, "save"), "x");
    assert.equal(valueToSave({ state: "empty" }, "keep"), null);
    assert.equal(valueToSave({ state: "valid", value: "ok" }, "keep"), "ok");
});
