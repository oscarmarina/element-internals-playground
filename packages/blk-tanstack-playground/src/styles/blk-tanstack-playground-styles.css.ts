import {css} from 'lit';

export const styles = css`
  :host {
    --_canvas: #f4f6f9;
    --_surface: #fff;
    --_surface-subtle: #f8fafc;
    --_surface-code: #0f172a;
    --_ink-primary: #0f172a;
    --_ink-secondary: #475569;
    --_ink-tertiary: #334155;
    --_ink-code: #e2e8f0;
    --_primary: #0b57d0;
    --_primary-hover: #0842a0;
    --_border: #dbe2ea;
    --_error: #b3261e;
    --_success: #146c2e;
    /* Theme custom elements consistently with DESIGN.md tokens */
    --control-element-color: var(--_primary);
    --control-element-error-color: var(--_error);
    --control-element-focus-outline-color: var(--_primary);
    display: block;
    font-family: sans-serif;
    color: var(--_ink-primary);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  .studio-shell {
    max-width: 1120px;
    margin: 0 auto;
  }

  .studio-header {
    margin-bottom: 1.75rem;
  }

  .eyebrow {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--_primary);
    margin-bottom: 0.375rem;
  }

  h1 {
    margin: 0 0 0.5rem;
    font-size: 1.625rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--_ink-primary);
  }

  .subtitle {
    margin: 0;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: var(--_ink-secondary);
  }

  .subtitle code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.85em;
    padding: 0.1em 0.35em;
    border-radius: 4px;
    background: #e9eef6;
    color: var(--_ink-primary);
  }

  .studio-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
  }

  @media (width <= 900px) {
    .studio-grid {
      grid-template-columns: 1fr;
    }
  }

  .card {
    background: var(--_surface);
    border: 1px solid var(--_border);
    border-radius: 12px;
    padding: 1.75rem;
    box-shadow: 0 1px 3px rgb(15, 23, 42, 0.06);
  }

  .section-label {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--_ink-secondary);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 1.125rem;
  }

  .field-row.two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }

  @media (width <= 600px) {
    .field-row.two-col {
      grid-template-columns: 1fr;
    }
  }

  .radio-fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }

  .radio-fieldset legend {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--_ink-primary);
    margin-bottom: 0.625rem;
    padding: 0;
  }

  .radio-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  @media (width <= 600px) {
    .radio-grid {
      grid-template-columns: 1fr;
    }
  }

  .radio-card {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.75rem 0.875rem;
    border: 1px solid var(--_border);
    border-radius: 8px;
    background: var(--_surface-subtle);
    transition:
      border-color 0.15s ease,
      background-color 0.15s ease;
  }

  .radio-card.is-selected {
    border-color: var(--_primary);
    background: #edf3fc;
  }

  .radio-badge {
    padding-inline-start: calc(1rem + 4px);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--_ink-secondary);
  }

  .conditional-panel {
    padding: 1rem;
    border-radius: 8px;
    border: 1px dashed var(--_border);
    background: var(--_surface-subtle);
  }

  .control-field {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .field-error {
    font-size: 0.8125rem;
    color: var(--_error);
    padding-inline-start: calc(1rem + 4px);
  }

  .form-actions {
    display: flex;
    gap: 0.75rem;
    margin-top: 0.5rem;
  }

  button {
    height: 44px;
    padding: 0 1.25rem;
    border-radius: 8px;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;
  }

  .btn-submit {
    border: 0;
    background: var(--_primary);
    color: #fff;
  }

  .btn-submit:hover:not(:disabled) {
    background: var(--_primary-hover);
  }

  .btn-submit:disabled {
    background: #cbd5e1;
    color: #475569;
    cursor: not-allowed;
  }

  .btn-reset {
    border: 1px solid var(--_border);
    background: transparent;
    color: var(--_ink-primary);
  }

  .btn-reset:hover {
    background: var(--_surface-subtle);
  }

  .submit-banner {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.875rem 1rem;
    border-radius: 8px;
    border: 1px solid #b7dfc0;
    background: #eef8f0;
    color: var(--_success);
    font-size: 0.875rem;
  }

  .inspector-card {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .inspector-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .pill-group {
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
  }

  .pill {
    padding: 0.2rem 0.625rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 600;
    background: #eef2f6;
    color: var(--_ink-secondary);
  }

  .pill.is-ok {
    background: #e6f4ea;
    color: var(--_success);
  }

  .pill.is-err {
    background: #fce8e6;
    color: var(--_error);
  }

  .pill.is-accent {
    background: #e2e8f0;
    color: var(--_ink-tertiary);
  }

  .code-block {
    border-radius: 8px;
    background: var(--_surface-code);
    color: var(--_ink-code);
    padding: 0.875rem 1rem;
    overflow: hidden;
  }

  .code-title {
    font-size: 0.75rem;
    font-weight: 600;
    color: #94a3b8;
    margin-bottom: 0.5rem;
  }

  .code-title code {
    color: #e2e8f0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  pre {
    margin: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.8125rem;
    line-height: 1.5;
    overflow-x: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .radio-card,
    button {
      transition: none;
    }
  }
`;
