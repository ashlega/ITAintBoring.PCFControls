# Validated Input

> **Credits:** This control is a revamp of the [Validated Input Control](https://github.com/ashlega/ITAintBoring.PCFControls/tree/master/Controls/ValidatedInputControl) by **[Alex Shlega](https://github.com/ashlega)** ([It Ain't Boring](https://www.itaintboring.com)). The idea of checking a text field against a regular expression right on the form, and re-checking as you type once an error shows, is Alex's. This version rebuilds it on Fluent UI v9 and adds the features below. See [ORIGIN.md](ORIGIN.md).

A text box that checks the format of what people type: e-mail address, phone number, web address, US ZIP code, UK postcode, IBAN (with the checksum), digits only, or your own regular expression. A clear message says what's wrong, and disappears as soon as it's fixed.

![Preview](docs/preview.png)

## Works with
- [x] Model-driven apps
- [ ] Canvas apps (should work, with an extra *Is valid* output; not tested yet)
- [ ] Power Pages (not tested)

## What's new compared with the original

| | Original (v0.0.336) | Revamp (v2.0.0) |
|---|---|---|
| Look | Plain HTML input and red bold label | Fluent UI v9 field, the same as modern Power Apps |
| Theme | Fixed | Follows the app's modern theme; appearance can be set |
| Formats | Your own regular expression | Ready-made formats (e-mail, phone, URL, ZIP, UK postcode, IBAN with checksum, digits) plus your own expression, alone or together |
| Error message | Always "Incorrect format!" | A message that suits the format, or your own |
| Matching | Any part of the value | The whole value by default (switchable); `/pattern/i` for case-insensitive |
| Invalid values | Not saved, silently | Your choice: not saved (and the message says so), clear the field, or save with a warning |
| Spaces | Counted | Leading and trailing spaces are trimmed |
| Field types | Single line of text | Text, e-mail, phone, URL and ticker columns; the right keyboard on phones |
| Broken expression | Control fails | Warning for the maker; users can still type |
| Field security | Not handled | Masked (****) or read-only when the user lacks access |
| Empty field | Showed "0" when the field was empty | Shows the placeholder |

## Install
1. Download `ValidatedInput_managed.zip` from the latest release.
2. In [make.powerapps.com](https://make.powerapps.com): **Solutions → Import solution**, then pick the zip.

To build it yourself, see [Build](#build).

## Set up

### Model-driven app
1. Open the form in the form designer and select a **single line of text** field (text, e-mail, phone, URL or ticker).
2. **Components → + Component → Validated Input**.
3. Pick a **Format**, or leave it on *Custom* and fill in **Regular expression**.
4. Save and publish.

### Canvas app
1. **Insert → Get more components → Code → Validated Input** (code components must be allowed in the environment).
2. Set **Text field** and the other properties in the right-hand pane.
3. Read the value with `ValidatedInput1.value`, and check `ValidatedInput1.isValid` before you submit, for example `DisplayMode: If(ValidatedInput1.isValid, DisplayMode.Edit, DisplayMode.Disabled)` on the Save button.

## Properties

| Property | Type | Default | Description |
|---|---|---|---|
| Text field | Text, E-mail, Phone, URL, Ticker | | The field to edit (required) |
| Format | Custom / E-mail / Phone / Web address / US ZIP / UK postcode / IBAN / Digits only | Custom | A ready-made check. *Custom* uses only the regular expression |
| Regular expression (`regEx`) | Text | | A JavaScript regular expression, e.g. `^[A-Z]{3}-\d{4}$`. `/pattern/i` ignores case. With a format, it's an extra check |
| Whole value must match | Yes / No | Yes | *No* behaves like the original: matching any part is enough |
| Error message | Text | Suits the format | Shown under the box when the value doesn't match |
| When the value doesn't match | Don't save it / Clear the field / Save it and show a warning | Don't save it | What happens when someone leaves the box with a value that doesn't match |
| Placeholder | Text | An example for the format | Hint in the empty box |
| Appearance | Filled darker / Outline / Underline / Filled lighter | Filled darker | *Filled darker* matches modern model-driven forms |
| Is valid | Output (Yes/No) | | False while the box holds a value that doesn't match |

### What the formats accept
| Format | Accepts | Example |
|---|---|---|
| E-mail address | `something@something.tld`, no spaces | `name@example.com` |
| Phone number | 7 to 15 digits, with optional `+`, spaces, dots, dashes and brackets | `+44 (0)20 7946 0958` |
| Web address | `http://` or `https://` with a domain | `https://contoso.com/page` |
| US ZIP code | 5 digits or ZIP+4 | `98052`, `98052-6399` |
| UK postcode | Standard UK postcodes, with or without the space, any case | `SW1A 1AA` |
| IBAN | Country code, check digits and the ISO 13616 mod-97 checksum, spaces allowed | `GB82 WEST 1234 5698 7654 32` |
| Digits only | `0-9` | `0042` |

These checks catch typing mistakes; they don't prove an address or account exists.

### How it behaves
- The value is checked when you leave the box or press **Enter**. Once a message shows, it's re-checked on every key, so it clears the moment the value is right.
- **Esc** undoes your typing.
- Clearing the box clears the field.

## Upgrading from the original
This is a **separate control** (namespace `PcfRevamp`), so it can be installed next to the original. **Regular expression** keeps its name, so you can copy it across. If your expression has no `^` and `$` and relied on matching part of the value, set **Whole value must match** to *No*.
1. Import this solution.
2. On each form, open the field's **Components**, add **Validated Input** and copy the regular expression.
3. Remove the old control from the field, save and publish.
4. When no form uses the old control, you can remove it from your solution.

## Build

Needs Node.js 18 or later. To package a solution you also need the [Power Platform CLI](https://learn.microsoft.com/power-platform/developer/cli/introduction).

```bash
npm install
npm run build      # build the control
npm start          # open the test harness at http://localhost:8181
npm test           # unit tests for the formats, patterns and save rules
```

Package a solution:
```bash
pac solution init --publisher-name PcfRevamp --publisher-prefix pcfr --outputDirectory solution
cd solution
pac solution add-reference --path ..
dotnet build -c Release   # bin/Release/solution.zip (managed: set SolutionPackageType to Managed in the .cdsproj)
```

## Changelog
- **2.0.0**: Fluent UI v9 revamp: format presets, IBAN checksum, custom messages, whole-value matching, choice of what to do with invalid values, Is valid output, field security.
- 0.0.336 and earlier: original control by Alex Shlega.

## License
MIT. Original © 2020 ItAintBoring PCF Components Contributors. Revamp © 2026 PCF Revamp contributors. See [LICENSE](LICENSE).
