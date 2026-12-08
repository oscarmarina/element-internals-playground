import {html, LitElement, nothing, type PropertyValues} from 'lit';
import {redispatchEvent, randomID} from '@blockquote/frontend-utilities';
import {property, state} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';
import {ref} from 'lit/directives/ref.js';
import {
  BlkMixinFormAssociated,
  BlkFormValidationEvent,
} from '@blockquote-playground/blk-mixin-element-internals';
import {styles} from './styles/blk-input-styles.css.js';

const stringOrBoolean = {
  fromAttribute: (value: string) => {
    if (value === 'true' || value === '') {
      return true;
    }
    return false;
  },
};

const htmlAttributeStringConverter = {
  fromAttribute: (value: string) => {
    if (value === 'true' || value === '' || value === 'on') {
      return 'on';
    }
    if (value === 'false' || value === 'off') {
      return 'off';
    }
    return value;
  },
};

/**
 * Input types that "block implicit submission": with more than one such field and no
 * submit button, Enter does not submit the form.
 * https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission
 */
const blocksImplicitSubmission = new Set([
  'text',
  'search',
  'tel',
  'url',
  'email',
  'password',
  'date',
  'month',
  'week',
  'time',
  'datetime-local',
  'number',
]);

/** Properties that change the outcome of constraint validation without touching the value. */
const constraintProps = [
  'pattern',
  'type',
  'required',
  'min',
  'max',
  'minLength',
  'maxLength',
  'multiple',
  'step',
  // readonly / disabled bar the control from constraint validation.
  'readOnly',
  'disabled',
] as const;

const supportsAriaLabelledByElements =
  typeof Element !== 'undefined' && 'ariaLabelledByElements' in Element.prototype;

// https://github.com/ionic-team/ionic-framework/blob/main/core/src/components/input/input.tsx#L373
// https://github.com/Esri/calcite-design-system/blob/dev/packages/calcite-components/src/components/input/input.tsx
// https://github.com/material-components/material-web/blob/main/textfield/internal/text-field.ts
// https://github.com/patternfly/patternfly-elements/blob/main/elements/pf-text-input/pf-text-input.ts#L232
// https://dev.to/stuffbreaker/custom-forms-with-web-components-and-elementinternals-4jaj
// https://medium.com/stackanatomy/form-validation-using-javascripts-constraint-validation-api-fd4b70720288
// https://mui.com/joy-ui/react-input/
// https://github.com/MicrosoftEdge/MSEdgeExplainers/blob/main/ElementInternalsType/explainer.md
// https://github.com/w3c/webcomponents-cg/issues/104#issuecomment-2518809518

/**
 * ![Lit](https://img.shields.io/badge/lit-3.0.0-blue.svg)
 *
 * ## `<blk-input>`
 * A form-associated custom element that renders a native `<input>` or `<textarea>`
 * (via `type="textarea"`), delegating constraint validation, form participation,
 * and reset/state-restore to the browser through `ElementInternals`. It mirrors
 * native input semantics (label association, validity, disabled/readonly state)
 * while adding a configurable info/error message area driven by `errorMessageText`
 * and `infoMessageText`.
 *
 * Where supported, the internal control references its associated labels directly, so
 * translating the text of a label updates the accessible name without a render. The
 * references are set when the internal control is created; label-set changes are not
 * observed.
 *
 * ### When errors are shown
 *
 * The component follows the policy many form libraries use: validate on blur,
 * re-validate on edit.
 *
 * > A field that has already shown its error re-validates on every change that can
 * > affect it, until it is reset.
 *
 * - **Before the first error** nothing is shown while typing: the field waits for a blur
 *   after an edit, or for an `invalid` event. That is usually a submission attempt, but
 *   `checkValidity()` and `reportValidity()` fire it too and count the same. The user
 *   gets the chance to finish before being told the value is wrong.
 * - **After it**, the error appears and disappears as the user types. They already know
 *   the rule of the field, so immediate feedback helps them fix it instead of getting
 *   in the way.
 * - **A field that never failed keeps waiting**: a blur with a valid value does not start
 *   the live validation.
 * - **A value set by script follows the same rule**: it never raises the first error, but
 *   once the field has shown one, it re-validates like typing does.
 * - **So does a changed constraint** (`required`, `pattern`, `min`, `max`, `type`,
 *   `disabled`, `readonly`…): lifting it clears the error at once; making the value fail
 *   shows the error only if the field has already shown one.
 * - **A form reset starts over.**
 *
 * This is the component's own policy. It is modelled on the native `:user-invalid`, but
 * it does not read it or try to replicate it: the inner control is not form-associated,
 * so a form submission never marks it. Two private flags are enough: `__hasUserEdited`
 * (set on `input`/`change`) gates the validation on blur, and `__hasReportedError` (set
 * when a blur or an `invalid` event shows the error) is read on every value or constraint
 * change. Both are cleared on reset.
 *
 * @fires change - The native `change` of the inner control, re-dispatched from the host.
 * @fires input - The native `input` of the inner control (composed, so it reaches the host).
 * @fires select - The native `select` of the inner control, re-dispatched from the host.
 * @fires compositionstart - The native `compositionstart`, re-dispatched from the host.
 * @fires compositionend - The native `compositionend`, re-dispatched from the host.
 * @fires validation - {@link BlkFormValidationEvent}, carrying the current `ValidityState`.
 *   Fires when a validity-affecting property changes, not on form reset.
 *
 * @cssprop [--input-element-filled-color=#f9f9f9] - Background of the field.
 * @cssprop [--input-element-content-color=#1d1b20] - Text color of the value.
 * @cssprop [--input-element-outline-color=#79747e] - Border color of the field.
 * @cssprop [--input-element-hover-outline-color=fieldtext] - Border color on hover.
 * @cssprop [--input-element-focus-outline-color=#007ac2] - Border color while focused.
 * @cssprop [--input-element-label-text-color=#49454f] - Label color.
 * @cssprop [--input-element-focus--label-text-color=#007ac2] - Label color while focused.
 * @cssprop [--input-element-info-message-text-color=#1d1b20] - Info message color.
 * @cssprop [--input-element-error-content-color=#d83020] - Text color when invalid.
 * @cssprop [--input-element-error-outline-color=#d83020] - Border color when invalid.
 * @cssprop [--input-element-error-label-text-color=#d83020] - Label color when invalid.
 * @cssprop [--input-element-error-message-text-color=#d83020] - Error message color.
 * @cssprop [--input-element-disabled-content-opacity=0.38] - Opacity when disabled.
 * @cssprop [--input-element-top-space=1.375em] - Space above the value (room for the label).
 * @cssprop [--input-element-around-space=0.375em] - Space around the value.
 * @cssprop [--input-element-content-animation=125ms cubic-bezier(0.45, 0.05, 0.55, 0.95)] - Transition of the label and border.
 */
export class BlkInput extends BlkMixinFormAssociated(LitElement) {
  private __defaultInput?: HTMLInputElement | HTMLTextAreaElement;
  private __defaultValue = '';
  private __defaultValueCaptured = false;
  private __fromReset = false;
  private __internalIdref = '';
  private __hasInteracted = false;
  /**
   * The user has edited the value (`input`/`change`); cleared on reset. Gates the
   * validation on blur. Unlike `touched`, key presses that don't edit the value
   * (arrows, Escape…) don't set it.
   */
  private __hasUserEdited = false;
  /**
   * The component has already shown this field's error (an invalid blur after an edit,
   * or an `invalid` event); cleared on reset. From then on every value change (typed or
   * set by script, see `update()`) and every constraint change (see `updated()`)
   * re-validates, so the error follows the validity instead of waiting for the next blur.
   */
  private __hasReportedError = false;
  private __firstUpdateComplete = false;

  @state()
  private __fieldsetDisabled = false;

  static override styles = [styles];

  static override readonly shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Controls automatic capitalization of user input. Set to `"off"` or `"none"` to disable,
   * `"on"` or `"sentences"` to capitalize sentences, `"words"` to capitalize each word,
   * or `"characters"` to capitalize all characters.
   */
  @property({
    type: String,
  })
  override autocapitalize = 'off';

  /**
   * Indicates whether the browser should provide autocomplete suggestions for this input.
   * Use `"on"` to enable, `"off"` to disable, or specific autocomplete tokens like `"email"`, `"username"`, etc.
   */
  @property({
    type: String,
    converter: htmlAttributeStringConverter,
  })
  autocomplete?: string = 'off';

  /**
   * Controls whether the browser should automatically correct spelling and grammar mistakes as the user types.
   * Set to `"on"` (or `true`) to enable corrections, or `"off"` (or `false`) to disable.
   */
  @property({
    type: String,
    converter: htmlAttributeStringConverter,
  })
  // @ts-expect-error -- DOM lib types `autocorrect` as boolean, but the attribute is a string.
  autocorrect?: string = 'off';

  /**
   * When set to `true`, the input will automatically receive focus when the page loads.
   * Note: Only one element on a page should have autofocus enabled.
   */
  @property({
    type: Boolean,
  })
  override autofocus = false;

  /**
   * When set to `true`, the input is disabled and cannot be interacted with by the user.
   * The input will not receive focus and its value will not be submitted with the form.
   */
  @property({
    type: Boolean,
    reflect: true,
    useDefault: true,
  })
  disabled = false;

  /**
   * Specifies which action button to show on virtual keyboards.
   * Options: `"enter"`, `"done"`, `"go"`, `"next"`, `"previous"`, `"search"`, `"send"`.
   */
  @property({type: String, attribute: 'enterkeyhint'})
  override enterKeyHint: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send' | '' =
    '';

  /**
   * Hints at the type of virtual keyboard to display on mobile devices.
   * Options: `"none"`, `"text"`, `"tel"`, `"url"`, `"email"`, `"numeric"`, `"decimal"`, `"search"`.
   * Unset by default, so the keyboard follows `type` (an explicit `inputmode` overrides it:
   * `"text"` would give `type="email"` or `type="tel"` a plain text keyboard).
   */
  @property({type: String, attribute: 'inputmode'})
  override inputMode:
    'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search' | '' = '';

  /**
   * The maximum allowed value for number, range, date, and time inputs.
   * For number inputs, this should be a numeric value. For date/time inputs, use appropriate date formats.
   */
  @property({type: String})
  max?: string | number;

  /**
   * The maximum number of characters allowed in text-based inputs.
   * Applies to input types: `text`, `email`, `search`, `password`, `tel`, `url`.
   */
  @property({type: Number, attribute: 'maxlength'})
  maxLength?: number;

  /**
   * The minimum allowed value for number, range, date, and time inputs.
   * For number inputs, this should be a numeric value. For date/time inputs, use appropriate date formats.
   */
  @property({type: String})
  min?: string | number;

  /**
   * The minimum number of characters required in text-based inputs.
   * Applies to input types: `text`, `email`, `search`, `password`, `tel`, `url`.
   */
  @property({type: Number, attribute: 'minlength'})
  minLength?: number;

  /**
   * Allows multiple values to be entered. Currently only supported for email input type,
   * where users can enter multiple email addresses separated by commas.
   */
  @property({
    type: Boolean,
  })
  multiple?: boolean;

  /**
   * The name of the input control. This value is submitted with the form data and
   * should be unique within the form to identify this specific input.
   */
  @property({type: String, reflect: true})
  name?: string;

  /**
   * The text label displayed above or beside the input field.
   * Used for accessibility and to provide context about what the user should enter.
   */
  @property({type: String, reflect: true})
  label?: string;

  /**
   * The `id` of a `<datalist>` element that provides predefined suggestions for the input.
   * Only applies to `input` types that support it (text, email, search, url, tel, number, etc.).
   * Does not apply to `type="textarea"` or `type="password"`.
   */
  @property({type: String})
  list?: string;

  /**
   * A regular expression pattern that the input value must match for validation.
   * Use standard regex syntax, e.g., `"[0-9]{3}-[0-9]{2}-[0-9]{4}"` for SSN format.
   */
  @property()
  pattern?: string;

  /**
   * Placeholder text that appears in the input when it's empty.
   * Provides a hint to the user about what type of information is expected.
   */
  @property({type: String})
  placeholder? = '';

  /**
   * When set to `true`, the input is read-only and cannot be modified by the user.
   * The input can still receive focus and its value will be submitted with the form.
   */
  @property({
    type: Boolean,
    reflect: true,
    useDefault: true,
    attribute: 'readonly',
  })
  readOnly = false;

  /**
   * When set to `true`, the user must provide a value before the form can be submitted.
   * The input will show validation errors if left empty during form submission.
   */
  @property({
    type: Boolean,
    reflect: true,
    useDefault: true,
  })
  required = false;

  /**
   * The number of rows to display for a `type="textarea"` text field.
   * Defaults to 3.
   */
  @property({type: Number}) rows = 3;

  /**
   * The number of cols to display for a `type="textarea"` text field.
   * Defaults to 20.
   */
  @property({type: Number}) cols = 20;

  /**
   * Controls whether the browser should check spelling and grammar in the input.
   * Set to `true` to enable spell checking, or `false` to disable it.
   */
  @property({
    type: Boolean,
    converter: stringOrBoolean,
  })
  override spellcheck = false;

  /**
   * Defines the increment/decrement step for numeric inputs when using arrow buttons or arrow keys.
   * Set to `"any"` to allow decimal values, or specify a positive number for the step size.
   */
  @property({type: String})
  step?: string;

  /**
   * The type of input control to render. Determines the input behavior, validation, and appearance.
   * Common types: `"text"`, `"email"`, `"password"`, `"number"`, `"tel"`, `"url"`, `"search"`.
   */
  @property({type: String, reflect: true})
  type?: 'email' | 'number' | 'password' | 'search' | 'tel' | 'text' | 'url' | 'textarea' = 'text';

  /**
   * The current value of the input. This is the text that the user has entered
   * or that has been programmatically set. Changes to this property will update the input display.
   */
  @property({type: String})
  value = '';

  /**
   * Message to show below the field
   */
  @property({attribute: 'info-message-text'})
  infoMessageText?: string;

  /**
   * Message to show below the field when it's invalid
   */
  @property({attribute: 'error-message-text'})
  errorMessageText?: string;

  /**
   * Whether the component is showing its invalid state (error styles, error message,
   * `aria-invalid="true"`). It is not the native constraint validation result — read
   * `validity` for that: a field can fail validation while `invalid` is still `false`,
   * until the policy in "When errors are shown" lets the error through. It can also be
   * set from outside to show an error decided elsewhere (e.g. by a server).
   */
  @property({
    type: Boolean,
    reflect: true,
    useDefault: true,
  })
  invalid = false;

  /**
   * When true, `errorMessageText` is used for the internal validity check, but the visual error message is handled by the browser's native validation UI.
   */
  @property({
    type: Boolean,
    attribute: 'native-validation-message',
  })
  nativeValidationMessage = false;

  /**
   * The current character count of the input value.
   * The minlength and maxlength constraints are only checked on user-provided input. They are not checked if a value is set programmatically, even when explicitly calling checkValidity() or reportValidity()
   */
  get count() {
    return this.value.length;
  }

  /**
   * The native input/textarea control element.
   */
  get nativeControl() {
    return this.__defaultInput;
  }

  /**
   * Id rendered on the inner control. Known before render, so subclasses can point
   * references at it (e.g. `referenceTarget`) without waiting for the DOM.
   */
  get _controlId(): string | undefined {
    return this.label ? this.__internalIdref : undefined;
  }

  /**
   * Returns true if the user has interacted.
   * Interaction is detected through typing, key presses, or a committed change.
   */
  get touched(): boolean {
    return this.__hasInteracted;
  }

  /**
   * Never empty: Safari needs at least a space for the label animation, which relies on
   * `:placeholder-shown` (Chrome and Firefox work without it). Do not "clean it up".
   */
  get _controlPlaceholder() {
    return this.placeholder === '' ? ' ' : this.placeholder;
  }

  /**
   * Always explicit, never omitted. Without it browsers derive the state from the native
   * validity and expose the control as invalid before any interaction (a pre-filled value
   * that fails `type`, `pattern`, `min`/`max`…), which breaks the user-validity rule.
   * Honoured by Chromium and Safari; seen ignored by Firefox on a required radio.
   */
  get _controlAriaInvalid() {
    return this.invalid ? 'true' : 'false';
  }

  get _messageTextEmpty() {
    return !this.infoMessageText && (this.nativeValidationMessage || !this.errorMessageText);
  }

  get _hasVisibleErrorMessage() {
    return Boolean(this.invalid && this.errorMessageText?.trim() && !this.nativeValidationMessage);
  }

  get _describedBy() {
    return this.infoMessageText ? 'info-message-text' : nothing;
  }

  constructor() {
    super();
    this.__internalIdref = `${'uuid-'}${randomID()}`;
    this.addEventListener('invalid', this._onInvalid);
  }

  override connectedCallback() {
    super.connectedCallback?.();
    this.internals.role = 'none';
    // Capture the reset value once: re-capturing on every connect would turn user input
    // into the default whenever the element is moved in the DOM.
    if (!this.__defaultValueCaptured) {
      this.__defaultValue = this.value;
      this.__defaultValueCaptured = true;
    }
  }

  /**
   * `aria-label` is not a reactive property (it is the host's native ARIA reflection),
   * but `labelText` forwards it to the inner control, so observe it to re-render.
   */
  static override get observedAttributes() {
    return [...super.observedAttributes, 'aria-label'];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value);
    // Like a native <input>, the `value` content attribute is the default (reset) value.
    if (name === 'value') {
      this.__defaultValue = value ?? '';
    }
    if (name === 'aria-label') {
      this._syncLabelReferences();
      this.requestUpdate();
    }
  }

  override willUpdate(props: PropertyValues<this>) {
    super.willUpdate(props);
    // formDisabledCallback() does not fire when the host's own `disabled` toggles while an
    // ancestor fieldset keeps the combined state unchanged — recompute the fieldset part.
    if (props.has('disabled')) {
      this.__fieldsetDisabled = this.isFieldsetDisabled;
    }
  }

  override update(props: PropertyValues<this>) {
    if (this.__firstUpdateComplete && props.has('value') && !this.__fromReset) {
      const input = this.__defaultInput;
      if (input) {
        if (input.value !== this.value) {
          input.value = this.value;
        }
        this._followValidity(input);
      }
    }
    super.update(props);
  }

  override firstUpdated(_props: PropertyValues<this>) {
    super.firstUpdated(_props);
    const input = this.__defaultInput;
    if (input) {
      this._syncFormState(input);
    }
  }

  override updated(props: PropertyValues<this>) {
    super.updated(props);

    if (!this.__firstUpdateComplete) {
      this.__firstUpdateComplete = true;
      return;
    }

    const input = this.__defaultInput;
    if (!input) {
      return;
    }

    if (this._shouldSyncFormState(props)) {
      const isReset = this.__fromReset;
      this.__fromReset = false;
      this._syncFormState(input);
      // A changed constraint follows the same rule as a changed value (see update()).
      // Lifted, or the control is now barred from validation: no stale error is left
      // behind. Now failing: the error comes back only if this field has already shown
      // it. Other property changes leave `invalid` alone, so an external validator
      // keeps its verdict.
      if (this._constraintChanged(props)) {
        if (input.validity.valid || !this.willValidate) {
          this.invalid = false;
        } else if (this.__hasReportedError) {
          this.invalid = true;
        }
      }
      if (!isReset) {
        this.dispatchEvent(new BlkFormValidationEvent(this.validity));
      }
    }
  }

  override render() {
    return html`<div class="field-block">${this._fieldTpl} ${this._messageTextTpl}</div>`;
  }

  get _messageTextTpl() {
    return html`
      ${
        this._messageTextEmpty
          ? nothing
          : html`<div class="message-text">
              ${this._infoMessageTextTpl} ${this._errorMessageTextTpl}
            </div>`
      }
    `;
  }

  get _infoMessageTextTpl() {
    return html`${
      this.infoMessageText
        ? html`<div class="info-message-text" id="info-message-text">${this.infoMessageText}</div>`
        : nothing
    }`;
  }

  get _errorMessageTextTpl() {
    return html`
      ${
        !this.nativeValidationMessage
          ? html`<div
              class="error-message-text"
              role="alert"
              id="error-message-text"
              ?empty="${!this._hasVisibleErrorMessage}">
              ${this._hasVisibleErrorMessage ? this.errorMessageText : nothing}
            </div>`
          : nothing
      }
    `;
  }

  get _fieldTpl() {
    return html`
      <div class="field-flex">
        <div class="field">${this._labelTpl}${this._inputOrTextareaTpl}</div>
      </div>
    `;
  }

  get _labelTpl() {
    return html`
      ${
        this.label
          ? html`<span class="mask"></span>
              <label for="${this.__internalIdref}">${this.label}</label>`
          : nothing
      }
    `;
  }

  get _inputOrTextareaTpl() {
    return this.type === 'textarea' ? this._textareaTpl : this._inputTpl;
  }

  get _textareaTpl() {
    return html`
      <textarea
        class="input-textarea textarea"
        aria-label="${this._controlAriaLabel}"
        id="${this._controlId ?? nothing}"
        aria-invalid="${this._controlAriaInvalid}"
        aria-describedby="${this._describedBy}"
        aria-errormessage="${this._hasVisibleErrorMessage ? 'error-message-text' : nothing}"
        aria-required="${this.required ? 'true' : nothing}"
        autocapitalize="${this.autocapitalize || nothing}"
        autocomplete="${this.autocomplete ?? nothing}"
        autocorrect="${this.autocorrect ?? nothing}"
        ?autofocus="${this.autofocus}"
        enterkeyhint="${this.enterKeyHint || nothing}"
        inputmode="${this.inputMode || nothing}"
        name="${this.name || nothing}"
        ?disabled="${this.disabled || this.__fieldsetDisabled}"
        maxlength="${this.maxLength ?? nothing}"
        minlength="${this.minLength ?? nothing}"
        .placeholder="${this._controlPlaceholder}"
        ?readonly="${this.readOnly}"
        ?required="${this.required}"
        rows="${this.rows || nothing}"
        cols="${this.cols || nothing}"
        spellcheck="${this.spellcheck}"
        .value="${live(this.value)}"
        @change="${this._onChange}"
        @compositionstart="${this._redispatchEvent}"
        @compositionend="${this._redispatchEvent}"
        @input="${this._onInput}"
        @blur="${this._onBlur}"
        @keydown="${this._onKeydown}"
        @select="${this._redispatchEvent}"
        ${ref(this._controlRef)}></textarea>
    `;
  }

  get _inputTpl() {
    return html`
      <input
        class="input-textarea input"
        aria-label="${this._controlAriaLabel}"
        id="${this._controlId ?? nothing}"
        aria-invalid="${this._controlAriaInvalid}"
        aria-describedby="${this._describedBy}"
        aria-errormessage="${this._hasVisibleErrorMessage ? 'error-message-text' : nothing}"
        aria-required="${this.required ? 'true' : nothing}"
        .defaultValue="${this.__defaultValue}"
        ?disabled="${this.disabled || this.__fieldsetDisabled}"
        autocapitalize="${this.autocapitalize || nothing}"
        autocomplete="${this.autocomplete ?? nothing}"
        autocorrect="${this.autocorrect ?? nothing}"
        ?autofocus="${this.autofocus}"
        enterkeyhint="${this.enterKeyHint || nothing}"
        inputmode="${this.inputMode || nothing}"
        max="${this.max ?? nothing}"
        min="${this.min ?? nothing}"
        maxlength="${this.maxLength ?? nothing}"
        minlength="${this.minLength ?? nothing}"
        ?multiple="${this.multiple}"
        name="${this.name ?? nothing}"
        list="${this.list || nothing}"
        pattern="${this.pattern || nothing}"
        .placeholder="${this._controlPlaceholder}"
        ?readonly="${this.readOnly}"
        ?required="${this.required}"
        spellcheck="${this.spellcheck}"
        step="${this.step || nothing}"
        type="${this.type ?? nothing}"
        .value="${live(this.value)}"
        @change="${this._onChange}"
        @compositionstart="${this._redispatchEvent}"
        @compositionend="${this._redispatchEvent}"
        @input="${this._onInput}"
        @blur="${this._onBlur}"
        @keydown="${this._onKeydown}"
        @select="${this._redispatchEvent}"
        ${ref(this._controlRef)} />
    `;
  }

  /**
   * Stable callback shared by the input and textarea templates. A new arrow per render
   * makes Lit call the old one with `undefined` after the new one ran, which left
   * `__defaultInput` empty when `type` switched between input and textarea.
   */
  private _controlRef = (control?: Element) => {
    this.__defaultInput = control as HTMLInputElement | HTMLTextAreaElement | undefined;
    this._syncLabelReferences();
  };

  /**
   * Where supported, points the inner control at its associated `<label>` elements, so
   * translating a label's text updates the accessible name without a render. Set when
   * the control is created; changes to *which* labels are associated are not observed.
   */
  private _syncLabelReferences() {
    const control = this.__defaultInput;
    if (!control || !supportsAriaLabelledByElements) {
      return;
    }
    control.ariaLabelledByElements = this._canReferenceLabels
      ? Array.from(this.labels as NodeListOf<HTMLElement>)
      : null;
  }

  private get _canReferenceLabels(): boolean {
    return Boolean(
      supportsAriaLabelledByElements &&
      !this.hasReferenceTarget &&
      !this.ariaLabel &&
      !this.internals.ariaLabel &&
      this.labels.length
    );
  }

  /**
   * No `aria-label` while the control references its labels. Before the control exists
   * (first render) it will reference them if it can; afterwards, only if it actually does,
   * so a label associated later still falls back to the copied text.
   */
  private get _controlAriaLabel() {
    const control = this.__defaultInput;
    const referencing = control
      ? Boolean(control.ariaLabelledByElements?.length)
      : this._canReferenceLabels;
    return referencing ? nothing : this.labelText || nothing;
  }

  formDisabledCallback() {
    // The argument is the *combined* state (own attribute OR fieldset), so derive only the
    // fieldset part from the DOM. See also willUpdate().
    this.__fieldsetDisabled = this.isFieldsetDisabled;
  }

  formResetCallback() {
    const input = this.__defaultInput;
    const resetRequiresValueUpdate = this.value !== this.__defaultValue;

    this.value = this.__defaultValue;
    this.invalid = false;
    this.__fromReset = resetRequiresValueUpdate;
    this.__hasInteracted = false;
    this.__hasUserEdited = false;
    this.__hasReportedError = false;

    // Even when `this.value === this.__defaultValue` (e.g. `badInput` like "-" on
    // type="number" or partial date), the inner control and ElementInternals may still
    // hold a `badInput` state that must be cleared and re-synced.
    if (!resetRequiresValueUpdate && input) {
      input.value = this.__defaultValue;
      this._syncFormState(input);
    }
  }

  formStateRestoreCallback(state: File | string | FormData | null) {
    if (typeof state === 'string') {
      this.value = state;
    }
  }

  /**
   * Submits what the control holds, the same value its validity is computed from: the
   * browser sanitizes it per type (`value="abc"` on a number is `""`), so `this.value`
   * may differ.
   */
  private _syncFormState(input: HTMLInputElement | HTMLTextAreaElement) {
    this.setFormValue(input.value);

    if (input.validity.valid) {
      this.setValidity(input.validity);
      return;
    }

    this.setValidity(input.validity, this.errorMessageText || input.validationMessage, input);
  }

  private _shouldSyncFormState(props: PropertyValues<this>) {
    const keys = [
      'value',
      'name',
      'errorMessageText',
    ] as const satisfies readonly (keyof BlkInput)[];

    return keys.some((prop) => props.has(prop)) || this._constraintChanged(props);
  }

  private _constraintChanged(props: PropertyValues<this>) {
    const keys = constraintProps satisfies readonly (keyof BlkInput)[];

    return (
      keys.some((prop) => props.has(prop)) ||
      (props as Map<PropertyKey, unknown>).has('__fieldsetDisabled')
    );
  }

  /**
   * Marks the input as having been interacted with by the user.
   * This is used internally to determine when to show validation messages.
   */
  private _markAsInteracted() {
    if (!this.__hasInteracted) {
      this.__hasInteracted = true;
    }
  }

  private _redispatchEvent(ev: Event | string) {
    redispatchEvent(this, ev);
  }

  private _onKeydown(ev: KeyboardEvent) {
    const {key, target} = ev;
    if (
      ev.isComposing ||
      // Safari confirms an IME composition with a keydown that is no longer `isComposing`;
      // the deprecated `keyCode` (229) is the only thing that still identifies it.
      ev.keyCode === 229 ||
      ['Tab', 'Shift', 'Meta', 'Alt', 'Control'].includes(key) ||
      (target as HTMLElement).tagName === 'TEXTAREA'
    ) {
      return;
    }

    this._markAsInteracted();

    switch (key) {
      case 'Enter':
        // Only capture-phase listeners can have cancelled it by now (this handler sits
        // on the control itself); a `preventDefault()` further up runs too late.
        if (!ev.defaultPrevented) {
          this._implicitSubmit();
        }
    }
  }

  /**
   * The inner control lives in the shadow tree, so the browser's implicit submission
   * never reaches the owner form. Emulate it per spec: activate the form's default
   * button (keeping it as the `submitter`, with its `formaction`/`name`/`value`) and do
   * nothing if that button is disabled. Without a submit button, submit only when this
   * is the form's single field that blocks implicit submission.
   * https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission
   */
  private _implicitSubmit() {
    const form = this.form;
    if (!form) {
      return;
    }
    if (this.__defaultInput) {
      this._catchUpValidity(this.__defaultInput);
    }
    const elements = Array.from(form.elements);
    const submitButtons = [
      ...elements.filter(
        (el): el is HTMLButtonElement | HTMLInputElement =>
          (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) &&
          el.type === 'submit'
      ),
      // `form.elements` leaves image buttons out, for historical reasons.
      ...Array.from(
        (form.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type="image"]')
      ).filter((el) => el.form === form),
    ];
    if (submitButtons.length) {
      // The default button is the first one in tree order.
      const defaultButton = submitButtons.reduce((first, el) =>
        first.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING ? el : first
      );
      if (!defaultButton.matches(':disabled')) {
        defaultButton.click();
      }
      return;
    }
    // No submit button: Enter submits only if this is the form's single text field.
    const hasOtherTextFields = elements.some(
      (el) =>
        el !== this &&
        (el instanceof BlkInput
          ? el.type !== 'textarea'
          : el instanceof HTMLInputElement && blocksImplicitSubmission.has(el.type))
    );
    if (hasOtherTextFields) {
      return;
    }
    this.requestSubmit(null);
  }

  /**
   * After a value change, typed or set by script: a valid value clears the error, and an
   * invalid one brings it back only if this field has already shown it.
   */
  private _followValidity(input: HTMLInputElement | HTMLTextAreaElement) {
    if (input.validity.valid) {
      this.invalid = false;
    } else if (this.__hasReportedError) {
      this.invalid = true;
    }
  }

  /**
   * An edit can change validity without changing the value, so no update syncs it: "-" in
   * a number field is `badInput` with value "" (an `input` event, same value), and a
   * partly typed date is `badInput` with no `input` event at all. Called on `input`, on
   * blur and before an implicit submission, so the form never submits a stale verdict.
   */
  private _catchUpValidity(input: HTMLInputElement | HTMLTextAreaElement) {
    if (
      input.value !== this.value ||
      (input.validity.valid === this.validity.valid &&
        input.validity.badInput === this.validity.badInput)
    ) {
      return;
    }
    this._syncFormState(input);
    this._followValidity(input);
    this.dispatchEvent(new BlkFormValidationEvent(this.validity));
  }

  private _onInput({target}: Event) {
    const input = target as HTMLInputElement | HTMLTextAreaElement;
    if (input.value !== this.value) {
      this.value = input.value;
    } else {
      this._catchUpValidity(input);
    }
    this._markAsInteracted();
    this.__hasUserEdited = true;
  }

  // `focus`/`blur` are composed, so the native events already reach the host
  // (retargeted) — re-dispatching them would fire each one twice.
  private _onBlur() {
    const input = this.__defaultInput;
    if (input) {
      this._catchUpValidity(input);
    }
    if (input && this.__hasUserEdited) {
      this.invalid = !input.validity.valid;
      this.__hasReportedError ||= this.invalid;
    }
  }

  private _onChange(ev: Event | string) {
    this._markAsInteracted();
    this.__hasUserEdited = true;
    redispatchEvent(this, ev);
  }

  private _onInvalid() {
    this.__hasInteracted = true;
    this.__hasReportedError = true;
    this.invalid = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'blk-input': BlkInput;
  }
}
