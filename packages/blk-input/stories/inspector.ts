import {
  html,
  render,
  type ReactiveController,
  type ReactiveControllerHost,
  type TemplateResult,
} from 'lit';
import {ref} from 'lit/directives/ref.js';

export const inspectorStyles = html`
  <style>
    .inspector-story {
      display: grid;
      gap: 1rem;
      max-inline-size: 52rem;
      font:
        1rem/1.4 system-ui,
        sans-serif;
    }
    .inspector-story .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1rem;
      align-items: center;
    }
    .inspector-story table {
      border-collapse: collapse;
      inline-size: 100%;
      margin-block: 0.75rem;
    }
    .inspector-story caption {
      text-align: start;
      font-weight: 600;
    }
    .inspector-story th,
    .inspector-story td {
      border: 1px solid #aaa;
      padding: 0.25rem 0.5rem;
      text-align: start;
      overflow-wrap: anywhere;
    }
    .inspector-story tr.mismatch {
      background: #fde7e4;
      color: #8a1c10;
    }
  </style>
`;

interface Row {
  label: string;
  left: unknown;
  right: unknown;
  mismatch?: boolean;
}

export const table = (caption: string, left: string, right: string, rows: Row[]) => html`
  <table>
    <caption>
      ${caption}
    </caption>
    <thead>
      <tr>
        <th scope="col">Property</th>
        <th scope="col">${left}</th>
        <th scope="col">${right}</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map(
        (r) => html`
          <tr class=${r.mismatch ? 'mismatch' : ''}>
            <th scope="row">${r.label}${r.mismatch ? ' (mismatch)' : ''}</th>
            <td>${String(r.left)}</td>
            <td>${String(r.right)}</td>
          </tr>
        `
      )}
    </tbody>
  </table>
`;

export const formRow = (form: HTMLFormElement, name: string, expected: string[]): Row => {
  const actual = new FormData(form).getAll(name);
  return {
    label: `${form.id ? '#' + form.id + ' / ' : ''}${name}`,
    left: JSON.stringify(expected),
    right: JSON.stringify(actual),
    mismatch: actual.length !== expected.length || actual.some((value, i) => value !== expected[i]),
  };
};

// Follow edits, native form actions and Lit updates. Read once after the event's default
// action and pending microtasks, including edits to a date segment that emit no input.
export function live<C extends Element & ReactiveControllerHost>(
  selector: string,
  snapshot: (root: HTMLElement, field: C) => TemplateResult
) {
  let cleanup: (() => void) | undefined;
  return ref((root) => {
    cleanup?.();
    if (!(root instanceof HTMLElement)) return;
    const field = root.querySelector<C>(selector)!;
    const output = root.querySelector<HTMLElement>('[data-out]')!;
    const events = new AbortController();
    let frame = 0;
    const refresh = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (root.isConnected) render(snapshot(root, field), output);
      });
    };
    const controller: ReactiveController = {hostUpdated: refresh, hostConnected: refresh};
    field.addController(controller);
    for (const type of [
      'input',
      'change',
      'blur',
      'keyup',
      'click',
      'invalid',
      'submit',
      'reset',
    ]) {
      root.addEventListener(type, refresh, {capture: true, signal: events.signal});
    }
    refresh();
    cleanup = () => {
      events.abort();
      cancelAnimationFrame(frame);
      field.removeController(controller);
    };
  });
}
