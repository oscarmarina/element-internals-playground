import {html, type ReactiveController} from 'lit';
import {ref} from 'lit/directives/ref.js';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import type {BlkControl} from '@blockquote-playground/blk-control';
import '@blockquote-playground/blk-control/blk-control.js';
import {formRow, inspectorStyles, live, table} from '../../blk-input/stories/inspector.js';

/**
 * Host vs native input, live, and the order of the events of one click. The native
 * `<input>` lives in the light DOM and submits itself; the host mirrors its state. A red
 * row means the host and what the form gets disagree.
 */
const meta: Meta = {
  title: 'blk-control/Inspector',
  component: 'blk-control',
  // A demo, not API docs: keep it out of the component's Docs page.
  tags: ['!autodocs'],
  parameters: {layout: 'padded'},
};

export default meta;
type Story = StoryObj;

const story = (ev: Event) => (ev.target as Element).closest<HTMLElement>('.inspector-story')!;
const control = (root: Element) => root.querySelector<BlkControl>('blk-control')!;

const snapshot = (root: HTMLElement, el: BlkControl) => {
  const n = el.nativeControl;
  if (!n) return html``;
  const drawn = el.matches(':state(checked)');
  const id = (form: HTMLFormElement | null) => (form ? `#${form.id}` : 'none');
  return html`
    ${table('Live state', 'Host', 'Native input', [
      {label: 'checked', left: el.checked, right: n.checked, mismatch: el.checked !== n.checked},
      {label: ':state(checked)', left: drawn, right: n.checked, mismatch: drawn !== n.checked},
      {label: 'value', left: el.value, right: n.value},
      {label: 'validity.valid', left: el.validity.valid, right: n.validity.valid},
      {label: 'Error reported (invalid)', left: el.invalid, right: n.getAttribute('aria-invalid')},
      {label: 'Form owner', left: id(el.form), right: id(n.form), mismatch: el.form !== n.form},
    ])}
    ${table(
      'Form entries',
      'Expected from the host',
      'FormData',
      Array.from(root.querySelectorAll('form'), (form) =>
        formRow(
          form,
          'opt',
          el.form === form && el.checked && !el.matches(':disabled') ? [el.value] : []
        )
      )
    )}
  `;
};

export const HostVsNative: Story = {
  render: () => {
    return html`
      ${inspectorStyles}
      <div
        class="inspector-story"
        ${live('blk-control', snapshot)}
        @change=${(ev: Event) => {
          const root = story(ev);
          // The documented way to lift an external error: clear it in your change listener.
          if (ev.target !== control(root).nativeControl) return;
          control(root).nativeControl?.setCustomValidity('');
          if (root.dataset['stop'] === 'on') {
            ev.stopPropagation();
          }
        }}
      >
        <fieldset>
          <legend>Two forms</legend>
          <form id="insp-a" @submit=${(ev: Event) => ev.preventDefault()}>
            <blk-control name="opt" value="yes" label="Subscribe (inside #insp-a)"></blk-control>
          </form>
          <form id="insp-b" @submit=${(ev: Event) => ev.preventDefault()}>
            <em>#insp-b</em>
          </form>
        </fieldset>
        <div class="controls">
          <label>
            Host form attribute
            <select
              @change=${(ev: Event) => {
                const value = (ev.target as HTMLSelectElement).value;
                const el = control(story(ev));
                if (value) {
                  el.setAttribute('form', value);
                } else {
                  el.removeAttribute('form');
                }
              }}
            >
              <option value="" selected>none (ancestor #insp-a)</option>
              <option value="insp-b">insp-b</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              @change=${(ev: Event) => {
                ev.stopPropagation();
                control(story(ev)).required = (ev.target as HTMLInputElement).checked;
              }}
            />
            required
          </label>
          <label>
            <input
              type="checkbox"
              @change=${(ev: Event) => {
                ev.stopPropagation();
                story(ev).dataset['stop'] = (ev.target as HTMLInputElement).checked ? 'on' : '';
              }}
            />
            An ancestor stops <code>change</code>
          </label>
          <button
            type="button"
            @click=${(ev: Event) => {
              const el = control(story(ev));
              el.nativeControl?.setCustomValidity('Already subscribed');
              el.invalid = true;
            }}
          >
            External error (cleared on the next change)
          </button>
          <button
            type="button"
            @click=${(ev: Event) => {
              const el = control(story(ev));
              el.checked = !el.checked;
            }}
          >
            el.checked = !el.checked
          </button>
          <button
            type="button"
            @click=${(ev: Event) => {
              const el = control(story(ev));
              el.label = el.label?.endsWith(' ·') ? el.label.slice(0, -2) : `${el.label} ·`;
            }}
          >
            Re-render (change the label)
          </button>
          <button
            type="button"
            @click=${(ev: Event) => {
              for (const form of story(ev).querySelectorAll('form')) {
                form.reset();
              }
            }}
          >
            Reset both forms
          </button>
        </div>
        <p>A red row is a bug: the host and the native input disagree. Things worth trying:</p>
        <ul>
          <li>
            Set "Host form attribute" to <code>insp-b</code>: the native input must move to that
            form too (see the form owner and FormData rows).
          </li>
          <li>
            Turn on "An ancestor stops <code>change</code>", click the checkbox, then "Re-render":
            the click survives.
          </li>
          <li>
            Press "External error", then click the checkbox: the page's <code>change</code> listener
            clears it, as documented.
          </li>
        </ul>
        <div data-out></div>
      </div>
    `;
  },
};

/** Observe Lit updates without replacing the component's lifecycle methods. */
export const EventTimeline: Story = {
  render: () => {
    let dispose: (() => void) | undefined;
    const wire = ref((node) => {
      dispose?.();
      if (!(node instanceof HTMLElement)) return;
      const root = node;
      const el = control(root);
      const form = root.querySelector('form')!;
      const list = root.querySelector('ol')!;
      const log = (label: string) => {
        const item = document.createElement('li');
        item.textContent = `${label} · host.checked=${el.checked}`;
        list.append(item);
        list.scrollTop = list.scrollHeight;
      };
      let events: AbortController;
      let initial = !el.hasUpdated;
      const controller: ReactiveController = {
        hostConnected() {
          events = new AbortController();
          const listen = (target: EventTarget, type: string, label: string, capture = false) => {
            target.addEventListener(
              type,
              (ev) => {
                if (ev.target !== el.nativeControl) return;
                log(`${type} · ${label}`);
              },
              {capture, signal: events.signal}
            );
          };
          el.addEventListener(
            'click',
            (ev) => {
              if (ev.target === el.nativeControl) log(ev.isTrusted ? 'User click' : 'Script click');
            },
            {capture: true, signal: events.signal}
          );
          listen(window, 'change', 'window capture', true);
          listen(el, 'change', 'host bubble');
          listen(form, 'change', 'form bubble');
          listen(document, 'change', 'document bubble');
          for (const type of ['input', 'blur', 'invalid']) listen(form, type, 'form capture', true);
          el.addEventListener(
            'validation',
            (ev) => {
              log(`validation · valid=${(ev as Event & {valid: boolean}).valid}`);
            },
            {signal: events.signal}
          );
        },
        hostUpdated() {
          if (!initial) log('Lit update (hostUpdated)');
          initial = false;
        },
        hostDisconnected() {
          events?.abort();
        },
      };
      el.addController(controller);
      dispose = () => {
        events?.abort();
        el.removeController(controller);
      };
    });
    return html` ${inspectorStyles}
      <div class="inspector-story" ${wire}>
        <p>
          Click the checkbox yourself, then activate the script button. Compare where Lit updates
          relative to the capture and bubble listeners. Submit with the box unchecked to record an
          invalid event.
        </p>
        <form @submit=${(ev: Event) => ev.preventDefault()}>
          <blk-control name="opt" label="Subscribe" required></blk-control>
          <button type="submit">Submit</button>
        </form>
        <div class="controls">
          <button type="button" @click=${(ev: Event) => control(story(ev)).nativeControl?.click()}>
            nativeControl.click() (script)
          </button>
          <button
            type="button"
            @click=${(ev: Event) => story(ev).querySelector('ol')!.replaceChildren()}
          >
            Clear
          </button>
        </div>
        <ol style="max-block-size: 22rem; overflow: auto;" aria-label="Event timeline"></ol>
      </div>`;
  },
};
