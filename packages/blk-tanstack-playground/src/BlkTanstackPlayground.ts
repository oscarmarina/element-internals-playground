import {LitElement, html, nothing} from 'lit';
import {state, query} from 'lit/decorators.js';
import {TanStackFormController} from '@tanstack/lit-form';
import {BlkFormField, BlkCheckboxField, BlkRadioGroupField} from './components/BlkFormField.js';
import {styles} from './styles/blk-tanstack-playground-styles.css.js';

interface BookingValues {
  username: string;
  email: string;
  passType: 'individual' | 'team' | 'vip';
  seats: string;
  eventDate: string;
  needsInvoice: boolean;
  company: string;
  terms: boolean;
}

const PASS_OPTIONS = [
  {value: 'individual', label: 'Individual', badge: '€190'},
  {value: 'team', label: 'Team (2+)', badge: '€150 / seat'},
  {value: 'vip', label: 'VIP Backstage', badge: '€340'},
] as const;

/*
 * ![Lit](https://img.shields.io/badge/lit-3.0.0-blue.svg)
 *
 * ## `<blk-tanstack-playground>`
 * Precision Form Studio demonstrating `@tanstack/lit-form` with `blk-input` and `blk-control`.
 *
 * - **TanStack Form**: Canonical state, async debounced validation, cross-field rules.
 * - **blk-input / blk-control**: Accessible UI, `ElementInternals` & light-DOM native `FormData`.
 */
export class BlkTanstackPlayground extends LitElement {
  static override styles = [styles];

  @query('form') private __formEl?: HTMLFormElement;
  @state() private __submittedValue?: BookingValues;

  readonly #form = new TanStackFormController(this, {
    defaultValues: {
      username: '',
      email: '',
      passType: 'individual',
      seats: '1',
      eventDate: '2026-12-20',
      needsInvoice: false,
      company: '',
      terms: false,
    } as BookingValues,
    onSubmit: async ({value}) => {
      this.__submittedValue = {...value};
    },
  });

  private get _nativeFormData(): Record<string, FormDataEntryValue> {
    if (!this.__formEl) {
      return {};
    }
    return Object.fromEntries(new FormData(this.__formEl).entries());
  }

  private _handleReset = () => {
    this.__submittedValue = undefined;
    this.#form.api.reset();
    this.__formEl?.reset();
  };

  override render() {
    const form = this.#form.api;
    const {values, canSubmit, isSubmitting, isDirty, isValid} = form.state;

    return html`
      <div class="studio-shell">
        <header class="studio-header">
          <div class="eyebrow">TanStack Lit Form · ElementInternals</div>
          <h1>Event Pass &amp; Team Booking</h1>
          <p class="subtitle">
            Canonical state &amp; cross-field rules in
            <code>@tanstack/lit-form</code>
            , native form participation via
            <code>blk-input</code>
            and
            <code>blk-control</code>
            .
          </p>
        </header>

        <div class="studio-grid">
          <section class="card form-card" aria-label="Booking form">
            <form
              novalidate
              @submit=${(e: Event) => {
                e.preventDefault();
                e.stopPropagation();
                form.handleSubmit();
              }}>
              <div class="section-label">Attendee</div>
              <div class="field-row two-col">
                ${this.#form.field(
                  {
                    name: 'username',
                    validators: {
                      onChangeAsyncDebounceMs: 500,
                      onChangeAsync: async ({value}) => {
                        await new Promise((resolve) => setTimeout(resolve, 500));
                        return value.includes('admin')
                          ? 'Username cannot contain admin'
                          : undefined;
                      },
                      onChange: ({value}) => {
                        if (!value) return 'Username is required';
                        if (value.length < 3) return 'Username must be at least 3 characters';
                        return undefined;
                      },
                    },
                  },
                  (field) =>
                    BlkFormField(field, 'Username', {
                      type: 'text',
                      minLength: 3,
                      infoMessageText: 'Checked asynchronously (try "admin")',
                    })
                )}
                ${this.#form.field(
                  {
                    name: 'email',
                    validators: {
                      onChange: ({value}) => {
                        if (!value) return 'Email is required';
                        if (!value.includes('@')) return 'Must be a valid email';
                        return undefined;
                      },
                    },
                  },
                  (field) => BlkFormField(field, 'Email Address', 'email')
                )}
              </div>

              <div class="section-label">Pass &amp; Schedule</div>
              ${this.#form.field({name: 'passType'}, (field) =>
                BlkRadioGroupField(field, 'Select pass tier', PASS_OPTIONS)
              )}

              <div class="field-row two-col">
                ${this.#form.field(
                  {
                    name: 'seats',
                    validators: {
                      onChangeListenTo: ['passType'],
                      onChange: ({value, fieldApi}) => {
                        const count = Number(value);
                        if (!value || Number.isNaN(count) || count < 1) {
                          return 'Enter at least 1 seat';
                        }
                        if (fieldApi.form.getFieldValue('passType') === 'team' && count < 2) {
                          return 'Team pass requires at least 2 seats';
                        }
                        return undefined;
                      },
                    },
                  },
                  (field) =>
                    BlkFormField(field, 'Seats', {
                      type: 'number',
                      min: '1',
                    })
                )}
                ${this.#form.field(
                  {
                    name: 'eventDate',
                    validators: {
                      onChange: ({value}) => (!value ? 'Select a valid event date' : undefined),
                    },
                  },
                  (field) =>
                    BlkFormField(field, 'Event Date', {
                      type: 'date',
                      required: true,
                    })
                )}
              </div>

              <div class="section-label">Billing &amp; Consent</div>
              ${this.#form.field({name: 'needsInvoice'}, (field) =>
                BlkCheckboxField(field, 'I need a company VAT invoice')
              )}
              ${
                values.needsInvoice
                  ? html`
                      <div class="conditional-panel">
                        ${this.#form.field(
                          {
                            name: 'company',
                            validators: {
                              onChange: ({value}) =>
                                !value?.trim() ? 'Company name is required for invoice' : undefined,
                            },
                          },
                          (field) => BlkFormField(field, 'Company / Legal Entity', 'text')
                        )}
                      </div>
                    `
                  : nothing
              }
              ${this.#form.field(
                {
                  name: 'terms',
                  validators: {
                    onChange: ({value}) => (!value ? 'You must accept the terms' : undefined),
                  },
                },
                (field) =>
                  BlkCheckboxField(field, 'I accept the booking terms and privacy policy', {
                    required: true,
                  })
              )}

              <div class="form-actions">
                <button class="btn-submit" type="submit" ?disabled=${!canSubmit || isSubmitting}>
                  ${isSubmitting ? 'Submitting…' : 'Confirm Booking'}
                </button>
                <button class="btn-reset" type="button" @click=${this._handleReset}>Reset</button>
              </div>

              ${
                this.__submittedValue
                  ? html`
                      <div class="submit-banner" role="status">
                        <strong>Booking confirmed</strong>
                        <span>
                          ${this.__submittedValue.username} · ${this.__submittedValue.passType}
                          (${this.__submittedValue.seats} seat(s)) on
                          ${this.__submittedValue.eventDate}
                        </span>
                      </div>
                    `
                  : nothing
              }
            </form>
          </section>

          <aside class="card inspector-card" aria-label="Live state inspector">
            <div class="inspector-header">
              <span class="section-label">Live Observability</span>
              <div class="pill-group">
                <span class="pill ${isValid ? 'is-ok' : 'is-err'}">
                  ${isValid ? 'valid' : 'invalid'}
                </span>
                <span class="pill ${isDirty ? 'is-accent' : ''}">
                  ${isDirty ? 'dirty' : 'pristine'}
                </span>
                <span class="pill ${canSubmit ? 'is-ok' : ''}">
                  ${canSubmit ? 'canSubmit' : 'locked'}
                </span>
              </div>
            </div>

            <div class="code-block">
              <div class="code-title">
                TanStack
                <code>form.state.values</code>
              </div>
              <pre>${JSON.stringify(values, null, 2)}</pre>
            </div>

            <div class="code-block">
              <div class="code-title">
                Native
                <code>new FormData(form)</code>
              </div>
              <pre>${JSON.stringify(this._nativeFormData, null, 2)}</pre>
            </div>
          </aside>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'blk-tanstack-playground': BlkTanstackPlayground;
  }
}
