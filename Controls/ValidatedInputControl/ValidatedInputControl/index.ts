import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { Appearance, ValidatedInput as ValidatedInputView } from "./ValidatedInput";
import { OnInvalid, parsePattern, PRESETS, readPreset } from "./validate";

const ERROR_KEYS: Record<string, string> = {
    email: "Error_Email",
    phone: "Error_Phone",
    url: "Error_Url",
    zip: "Error_Zip",
    ukpostcode: "Error_UkPostcode",
    iban: "Error_Iban",
    digits: "Error_Digits",
};

export class ValidatedInputControl implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private value: string | null = null;
    private valid = true;
    private patternKey = "";
    private pattern: ReturnType<typeof parsePattern>;

    public init(context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const p = context.parameters;
        const field = p.value;
        this.value = field.raw ?? null;
        const s = (key: string) => context.resources.getString(key);

        // Compile the regular expression only when it or the whole-value setting changes.
        const whole = p.wholeValue.raw !== "no";
        const key = `${whole}|${p.regEx.raw ?? ""}`;
        if (key !== this.patternKey) {
            this.patternKey = key;
            this.pattern = parsePattern(p.regEx.raw, whole);
        }

        const preset = readPreset(p.preset.raw);
        const placeholderKey = preset !== "custom" ? PRESETS[preset].placeholderKey : undefined;
        const meta = field.attributes as ComponentFramework.PropertyHelper.FieldPropertyMetadata.StringMetadata | undefined;
        const inputType = field.type === "SingleLine.Email" || preset === "email" ? "email"
            : field.type === "SingleLine.Phone" || preset === "phone" ? "tel"
            : field.type === "SingleLine.URL" || preset === "url" ? "url" : "text";

        return React.createElement(ValidatedInputView, {
            value: this.value,
            preset,
            pattern: this.pattern,
            onInvalid: (["keep", "clear", "save"].includes(p.onInvalid.raw ?? "") ? p.onInvalid.raw : "keep") as OnInvalid,
            errorMessage: p.errorMessage.raw?.trim() || s(ERROR_KEYS[preset] ?? "Error_Default"),
            placeholder: p.placeholder.raw?.trim() || (placeholderKey ? s(placeholderKey) : undefined),
            maxLength: meta?.MaxLength && meta.MaxLength > 0 ? meta.MaxLength : undefined,
            inputType,
            appearance: (p.appearance.raw as Appearance) || "filled-darker",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: s,
            onChange: (v: string | null) => {
                this.value = v;
                this.notifyOutputChanged();
            },
            onValidity: (valid: boolean) => {
                if (valid === this.valid) return;
                this.valid = valid;
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the field; the generated type only says string | undefined.
        return { value: this.value as string, isValid: this.valid };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}
