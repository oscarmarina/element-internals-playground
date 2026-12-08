import {html} from 'lit';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import type {BlkInput} from '@blockquote-playground/blk-input';
import '@blockquote-playground/blk-input/blk-input.js';
import {formRow, inspectorStyles, live, table} from './inspector.js';

const meta: Meta = {
  title: 'blk-input/Inspector',
  component: 'blk-input',
  tags: ['!autodocs'],
  parameters: {layout: 'padded'},
};

export default meta;
type Story = StoryObj;

const flags = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
  'customError',
] as const;
const failing = (v: ValidityState) => flags.filter((k) => v[k]).join(', ') || '—';
const story = (ev: Event) =>
  (ev.currentTarget as Element).closest<HTMLElement>('.inspector-story')!;
const field = (ev: Event) => story(ev).querySelector<BlkInput>('blk-input')!;

// The browser sends invalid during both submission and checkValidity(). The Check button
// writes its own result after checkValidity() returns, so its status identifies the action.
function status(ev: Event, message: string) {
  story(ev).querySelector<HTMLElement>('[role="status"]')!.textContent = message;
}
const onInvalid = {
  capture: true,
  handleEvent(ev: Event) {
    status(ev, 'Submission blocked by validation.');
  },
};
function onSubmit(ev: Event) {
  ev.preventDefault();
  status(ev, 'Submitted.');
}
function check(ev: Event) {
  const valid = story(ev).querySelector('form')!.checkValidity();
  status(ev, `checkValidity() returned ${valid}.`);
}
const formActions = html` <div class="controls">
  <button type="submit">Submit</button>
  <button type="button" @click=${check}>checkValidity()</button>
  <button type="reset">Reset</button>
</div>`;
const onReset = (ev: Event) => status(ev, 'Form reset.');

export const HostVsNative: Story = {
  render: () =>
    html` ${inspectorStyles}
      <div
        class="inspector-story"
        ${live<BlkInput>('blk-input', (root, el) => {
          const n = el.nativeControl;
          if (!n) return html``;
          const expected = el.matches(':disabled') ? [] : [n.value];
          return html`
            ${table('Live state', 'Host', 'Native input', [
              {label: 'value', left: JSON.stringify(el.value), right: JSON.stringify(n.value)},
              {
                label: 'validity.valid',
                left: el.validity.valid,
                right: n.validity.valid,
                mismatch: el.validity.valid !== n.validity.valid,
              },
              {
                label: 'Failing constraints',
                left: failing(el.validity),
                right: failing(n.validity),
                mismatch: failing(el.validity) !== failing(n.validity),
              },
              {
                label: 'validationMessage',
                left: el.validationMessage || '—',
                right: n.validationMessage || '—',
              },
              {label: 'Error shown (invalid)', left: el.invalid, right: '—'},
            ])}
            ${table('Form entries', 'Expected from the native value', 'FormData', [formRow(root.querySelector('form')!, 'field', expected)])}
          `;
        })}>
        <form @submit=${onSubmit} @invalid=${onInvalid} @reset=${onReset}>
          <blk-input name="field" label="Field" type="number"></blk-input>
          ${formActions}
        </form>
        <div class="controls">
          <label
            >Type
            <select
              @change=${(ev: Event) => {
                field(ev).type = (ev.target as HTMLSelectElement).value as BlkInput['type'];
              }}>
              <option>number</option>
              <option>date</option>
              <option>email</option>
              <option>text</option>
            </select>
          </label>
          <label
            ><input
              type="checkbox"
              @change=${(ev: Event) => {
                field(ev).required = (ev.target as HTMLInputElement).checked;
              }} />
            required</label
          >
          <button
            type="button"
            @click=${(ev: Event) => {
              field(ev).value = 'abc';
            }}>
            Set value='abc' by script
          </button>
        </div>
        <p>A red row is a bug: the host and the native input disagree. Things worth trying:</p>
        <ul>
          <li>
            Type a minus sign in the number field: the native input is <code>badInput</code> with an
            empty value, and Submit is blocked.
          </li>
          <li>
            Choose <code>date</code>, enter only part of a date and press Tab:
            <code>badInput</code> again, this time with no <code>input</code> event at all.
          </li>
          <li>
            With <code>number</code>, press "Set value='abc' by script": the native input sanitizes
            it to an empty value, and the form sends that, not <code>abc</code>.
          </li>
          <li>
            Make the field invalid, then Reset: the value and the validity come back together.
          </li>
        </ul>
        <p role="status">No submit attempt yet.</p>
        <div data-out></div>
      </div>`,
};

export const ErrorPolicyVsNative: Story = {
  render: () =>
    html` ${inspectorStyles}
      <style>
        .policy-fields {
          display: flex;
          flex-wrap: wrap;
          align-items: start;
          gap: 1rem;
        }
        .policy-fields label {
          display: grid;
        }
        .policy-fields input:user-invalid {
          outline: 2px solid #d83020;
          outline-offset: 1px;
        }
      </style>
      <div
        class="inspector-story"
        ${live<BlkInput>('blk-input', (root, el) => {
          const native = root.querySelector<HTMLInputElement>('input.native')!;
          return table('Error policy after each interaction', 'blk-input', 'Native input', [
            {label: 'Value', left: JSON.stringify(el.value), right: JSON.stringify(native.value)},
            {
              label: 'Failing constraints',
              left: failing(el.validity),
              right: failing(native.validity),
            },
            {
              label: 'Error shown (host invalid / native :user-invalid)',
              left: el.invalid,
              right: native.matches(':user-invalid'),
            },
          ]);
        })}>
        <p>
          Reset the form. Type <code>x</code> in the component and press Tab. Type <code>x</code> in
          the native field and press Tab again. Compare the two columns after both edits. Then enter
          a valid email in each field to see when its error clears.
        </p>
        <form @submit=${onSubmit} @invalid=${onInvalid} @reset=${onReset}>
          <div class="policy-fields">
            <blk-input
              name="component"
              label="Email (blk-input)"
              type="email"
              required
              error-message-text="Enter a matching email"></blk-input>
            <label
              >Email (native input)<input class="native" name="native" type="email" required
            /></label>
          </div>
          ${formActions}
        </form>
        <div class="controls">
          <label
            ><input
              type="checkbox"
              checked
              @change=${(ev: Event) => {
                const required = (ev.target as HTMLInputElement).checked;
                field(ev).required = required;
                story(ev).querySelector<HTMLInputElement>('input.native')!.required = required;
              }} />
            required</label
          >
          <label
            >Pattern for both fields
            <select
              @change=${(ev: Event) => {
                const pattern = (ev.target as HTMLSelectElement).value;
                field(ev).pattern = pattern || undefined;
                const native = story(ev).querySelector<HTMLInputElement>('input.native')!;
                if (pattern) native.pattern = pattern;
                else native.removeAttribute('pattern');
              }}>
              <option value="">Any email domain</option>
              <option value="[a-zA-Z0-9._]+@example[.]org">
                Letters, digits, dots or underscores at example.org
              </option>
            </select>
          </label>
          <button
            type="button"
            @click=${(ev: Event) => {
              field(ev).value = 'not-an-email';
              story(ev).querySelector<HTMLInputElement>('input.native')!.value = 'not-an-email';
            }}>
            Set an invalid value by script
          </button>
        </div>
        <p role="status">No submit attempt yet.</p>
        <div data-out></div>
        <p>
          blk-input first shows its error after an invalid edit and blur, or an
          <code>invalid</code> event. After that, editing the value or changing a constraint updates
          the error until reset.
        </p>
      </div>`,
};
