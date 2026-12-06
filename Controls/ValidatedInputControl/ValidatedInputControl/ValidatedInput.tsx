import * as React from "react";
import { Field, FluentProvider, Input, InputProps, makeStyles, Theme } from "@fluentui/react-components";
import { check, OnInvalid, Outcome, parsePattern, Preset, valueToSave } from "./validate";

export type Appearance = NonNullable<InputProps["appearance"]>;

export interface ValidatedInputProps {
    value: string | null;
    preset: Preset;
    pattern: ReturnType<typeof parsePattern>;
    onInvalid: OnInvalid;
    errorMessage: string;
    placeholder?: string;
    maxLength?: number;
    inputType: "text" | "email" | "tel" | "url";
    appearance: Appearance;
    disabled: boolean;
    masked: boolean;
    theme: Theme;
    getString: (key: string) => string;
    /** null clears the field. */
    onChange: (value: string | null) => void;
    onValidity: (valid: boolean) => void;
}

const useStyles = makeStyles({
    root: { width: "100%", backgroundColor: "transparent" },
    input: { width: "100%" },
});

export const ValidatedInput: React.FC<ValidatedInputProps> = (p) => {
    const styles = useStyles();
    const [text, setText] = React.useState(p.value ?? "");
    const [outcome, setOutcome] = React.useState<Outcome | undefined>();
    const focused = React.useRef(false);
    const lastSaved = React.useRef<string | null | undefined>(undefined);

    // Follow outside changes (scripts, refresh, another control on the same field) unless the user is typing.
    // Our own save coming back keeps the message (e.g. the warning in "save it anyway" mode).
    React.useEffect(() => {
        if (focused.current) return;
        const own = lastSaved.current !== undefined && (p.value ?? null) === lastSaved.current;
        lastSaved.current = undefined;
        if (own) return;
        setText(p.value ?? "");
        setOutcome(undefined);
    }, [p.value]);

    const report = (o: Outcome | undefined) => {
        setOutcome(o);
        p.onValidity(o?.state !== "invalid");
    };

    const commit = () => {
        const o = check(text, p.preset, p.pattern);
        report(o.state === "valid" || o.state === "empty" ? undefined : o);
        const v = valueToSave(o, p.onInvalid);
        if (o.state === "valid" && v !== text) setText(v ?? ""); // show the trimmed value
        if (v !== undefined && v !== (p.value ?? null)) {
            lastSaved.current = v;
            p.onChange(v);
        }
    };

    let validationState: "none" | "error" | "warning" = "none";
    let message: string | undefined;
    if (outcome?.state === "invalid") {
        validationState = p.onInvalid === "save" ? "warning" : "error";
        message = p.onInvalid === "keep" && focused.current === false ? p.getString("Error_NotSaved").replace("{0}", p.errorMessage) : p.errorMessage;
    } else if (outcome?.state === "badPattern") {
        validationState = "warning";
        message = p.getString("Error_BadPattern");
    }

    return (
        <FluentProvider theme={p.theme} className={styles.root}>
            <Field validationState={validationState} validationMessage={message}>
                <Input
                    className={styles.input}
                    appearance={p.appearance}
                    disabled={p.disabled || p.masked}
                    type={p.masked ? "text" : p.inputType}
                    value={p.masked ? "****" : text}
                    placeholder={p.masked ? undefined : p.placeholder}
                    maxLength={p.maxLength}
                    onFocus={() => (focused.current = true)}
                    onBlur={() => {
                        focused.current = false;
                        commit();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") commit();
                        if (e.key === "Escape") {
                            setText(p.value ?? "");
                            report(undefined);
                        }
                    }}
                    onChange={(_, d) => {
                        setText(d.value);
                        // Like the original: once an error shows, re-check on every key so it clears as soon as it's fixed.
                        if (outcome) {
                            const o = check(d.value, p.preset, p.pattern);
                            report(o.state === "valid" || o.state === "empty" ? undefined : o);
                        }
                    }}
                />
            </Field>
        </FluentProvider>
    );
};
