import {suite, assert, expect, vi, test, chai} from 'vitest';
import {userEvent} from 'vitest/browser';
import {fixture} from '@open-wc/testing-helpers';
import {chaiA11yAxe} from 'chai-a11y-axe';
import {getDiffableHTML} from '@open-wc/semantic-dom-diff/get-diffable-html.js';
import {html} from 'lit';
import {BlkInput} from '../src/BlkInput.js';
import '../src/define/blk-input.js';

chai.use(chaiA11yAxe);

const supportsAriaLabelledByElements = 'ariaLabelledByElements' in Element.prototype;

const getElementState = (element: HTMLElement, matchesStr: string) => {
  return element?.matches(matchesStr) ?? false;
};

suite('BlkInput', () => {
  let el: BlkInput;
  let elShadowRoot: string;

  suite('Label Handling', () => {
    test('should render the label when set via attribute', async () => {
      el = await fixture(html`<blk-input required label="Test Label">light-dom</blk-input>`);
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });

    test('should render the label when set via external <label> with "for" attribute', async () => {
      const root = await fixture(
        html`<div><label for="l1">Name</label> <blk-input id="l1">light-dom</blk-input></div>`
      );
      el = root.querySelector('blk-input')!;
      elShadowRoot = el.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });

    test('should forward a host aria-label onto the inner control (native parity: aria-label overrides the visible label)', async () => {
      el = await fixture(
        html`<blk-input label="Email" aria-label="Correo electrónico"></blk-input>`
      );
      const input = el.nativeControl as HTMLInputElement;
      assert.equal(el.labelText, 'Correo electrónico');
      assert.equal(input.getAttribute('aria-label'), 'Correo electrónico');
    });

    test('should forward a host aria-label when there is no visible label', async () => {
      el = await fixture(html`<blk-input aria-label="Correo electrónico"></blk-input>`);
      const input = el.nativeControl as HTMLInputElement;
      assert.equal(input.getAttribute('aria-label'), 'Correo electrónico');
    });

    test('should prefer the host aria-label over an external <label for>', async () => {
      const root = await fixture(
        html`<div>
          <label for="pri1">Name</label>
          <blk-input id="pri1" aria-label="Correo electrónico">light-dom</blk-input>
        </div>`
      );
      el = root.querySelector('blk-input')!;
      assert.equal(el.labelText, 'Correo electrónico');
    });

    test('should not emit aria-label on the inner control when only a visible label is set', async () => {
      el = await fixture(html`<blk-input label="Email"></blk-input>`);
      const input = el.nativeControl as HTMLInputElement;
      assert.isFalse(input.hasAttribute('aria-label'));
    });

    suite.skipIf(!supportsAriaLabelledByElements)('label references', () => {
      test('should reference the associated label instead of copying its text', async () => {
        const root = await fixture(
          html`<div>
            <label for="translated">Name</label>
            <blk-input id="translated"></blk-input>
          </div>`
        );
        el = root.querySelector('blk-input')!;
        const input = el.nativeControl as HTMLInputElement;
        const label = root.querySelector('label')!;
        assert.deepEqual(input.ariaLabelledByElements, [label]);
        assert.isFalse(input.hasAttribute('aria-label'));
      });

      test('should let a host aria-label take precedence when it is set and removed', async () => {
        const root = await fixture(
          html`<div>
            <label for="precedence">Name</label>
            <blk-input id="precedence"></blk-input>
          </div>`
        );
        el = root.querySelector('blk-input')!;
        const input = el.nativeControl as HTMLInputElement;
        const label = root.querySelector('label')!;

        el.setAttribute('aria-label', 'Explicit');
        await el.updateComplete;
        assert.isNull(input.ariaLabelledByElements);
        assert.equal(input.getAttribute('aria-label'), 'Explicit');

        el.removeAttribute('aria-label');
        await el.updateComplete;
        assert.deepEqual(input.ariaLabelledByElements, [label]);
        assert.isFalse(input.hasAttribute('aria-label'));
      });

      test('should fall back to copying a label associated after the control was created', async () => {
        const root = await fixture(html`<div><blk-input id="late"></blk-input></div>`);
        el = root.querySelector('blk-input')!;
        const label = Object.assign(document.createElement('label'), {
          htmlFor: 'late',
          textContent: 'Name',
        });
        root.prepend(label);
        el.requestUpdate();
        await el.updateComplete;

        assert.equal(el.nativeControl!.getAttribute('aria-label'), 'Name');
      });
    });
  });

  suite('Label Handling - Textarea', () => {
    test('should render the label when set via attribute', async () => {
      el = await fixture(html`<blk-input label="Test Label" type="textarea">light-dom</blk-input>`);
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });

    test('should render the label when set via external <label> with "for" attribute', async () => {
      const root = await fixture(
        html`<div>
          <label for="lt1">Name</label> <blk-input id="lt1" type="textarea">light-dom</blk-input>
        </div>`
      );
      el = root.querySelector('blk-input')!;
      elShadowRoot = el.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });
  });

  suite('Accessibility', () => {
    test('should be accessible with native validation message', async () => {
      el = await fixture(
        html`<blk-input
          label="Name"
          type="text"
          name="x1-sec1"
          id="x1-sec1"
          required
          placeholder="Enter your name"
          native-validation-message></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      await assert.isAccessible(el);
    });

    test('should be accessible with info and error messages', async () => {
      el = await fixture(
        html`<blk-input
          label="Email"
          type="email"
          name="x2-sec1"
          id="x2-sec1"
          placeholder="Enter your email"
          required
          pattern="(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).*"
          info-message-text="Uppercase - Number - Special character"
          error-message-text="Please enter a valid email address"></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      await assert.isAccessible(el);
    });

    test('should be accessible when disabled', async () => {
      el = await fixture(html`<blk-input disabled label="Test disabled"></blk-input>`);
      await assert.isAccessible(el);
    });

    test('should be accessible when invalid', async () => {
      el = await fixture(html`<blk-input required invalid label="Test invalid"></blk-input>`);
      await assert.isAccessible(el);
    });

    test('should be accessible with spellcheck and autocomplete', async () => {
      el = await fixture(
        html`<blk-input
          spellcheck="true"
          autocomplete="on"
          autocorrect="on"
          autocapitalize="sentences"
          label="Test Converters"></blk-input>`
      );
      await assert.isAccessible(el);
    });

    test('should be accessible when read-only', async () => {
      el = await fixture(html`<blk-input readonly value="122" label="Test read-only"></blk-input>`);
      await assert.isAccessible(el);
    });

    test('should be accessible inside a disabled fieldset', async () => {
      const root = await fixture(
        html`<fieldset disabled><blk-input label="Test Label"></blk-input></fieldset>`
      );
      el = root.querySelector('blk-input')!;
      await assert.isAccessible(el);
    });

    test('should have proper ARIA attributes for invalid field', async () => {
      el = await fixture(
        html`<blk-input
          invalid
          label="Invalid Field"
          error-message-text="Error occurred"></blk-input>`
      );
      await assert.isAccessible(el);
    });

    test('should have proper ARIA attributes for field with info message', async () => {
      el = await fixture(
        html`<blk-input label="Info Field" info-message-text="Helpful information"></blk-input>`
      );
      await assert.isAccessible(el);
    });

    test('should not show invalid state visually while typing to empty a field, but should show on blur', async () => {
      el = await fixture(html`<blk-input required value="valid-initial"></blk-input>`);
      assert.isFalse(el.invalid);

      // User types backspace, clearing the input
      const input = el.nativeControl as HTMLInputElement;
      input.value = '';
      input.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
      await el.updateComplete;

      // Error should NOT be visible yet
      assert.isFalse(el.invalid);

      // User blurs the field
      input.dispatchEvent(new Event('blur', {bubbles: true}));
      await el.updateComplete;

      // Error should be visible now!
      assert.isTrue(el.invalid);
    });

    // Validate on blur, re-validate on edit: once a field has shown its error, the error
    // follows the typing. Own policy, not a copy of `:user-invalid`.
    const typeInto = async (target: BlkInput, value: string) => {
      const input = target.nativeControl as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
      await target.updateComplete;
    };
    const blur = async (target: BlkInput) => {
      target.nativeControl!.dispatchEvent(new Event('blur', {bubbles: true}));
      await target.updateComplete;
    };

    test('a field that has shown its error re-validates on every edit', async () => {
      el = await fixture(
        html`<blk-input type="email" required label="Email" error-message-text="Bad"></blk-input>`
      );
      const input = el.nativeControl as HTMLInputElement;

      await typeInto(el, 'bad');
      assert.isFalse(el.invalid, 'not before the first blur');
      await blur(el);
      assert.isTrue(el.invalid);

      await typeInto(el, 'bad@example.com');
      assert.isFalse(el.invalid, 'cleared while typing');

      await typeInto(el, 'bad');
      assert.isTrue(el.invalid, 'back without a blur');
      assert.equal(input.getAttribute('aria-invalid'), 'true');
      assert.equal(input.getAttribute('aria-errormessage'), 'error-message-text');
    });

    test('a field that never showed an error still waits for the blur', async () => {
      el = await fixture(
        html`<blk-input type="email" required label="Email" error-message-text="Bad"></blk-input>`
      );
      await typeInto(el, 'ok@example.com');
      await blur(el);
      assert.isFalse(el.invalid);

      await typeInto(el, 'bad');
      assert.isFalse(el.invalid, 'a valid blur does not start live validation');
      await blur(el);
      assert.isTrue(el.invalid);
    });

    test('re-validates on every edit after a submission attempt, and waits again after reset', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form>
          <blk-input name="a" required label="Name" error-message-text="Required"></blk-input>
        </form>`
      );
      el = form.querySelector<BlkInput>('blk-input')!;
      await el.updateComplete;
      form.addEventListener('submit', (ev) => ev.preventDefault());
      el.addEventListener('invalid', (ev) => ev.preventDefault());

      form.requestSubmit();
      await el.updateComplete;
      assert.isTrue(el.invalid);

      await typeInto(el, 'x');
      assert.isFalse(el.invalid);
      await typeInto(el, '');
      assert.isTrue(el.invalid, 'live after the submission attempt');

      form.reset();
      await el.updateComplete;
      await typeInto(el, 'x');
      await typeInto(el, '');
      assert.isFalse(el.invalid, 'reset restores the wait for the first blur');
    });

    test('a value set by script re-validates once the field has shown its error', async () => {
      el = await fixture(
        html`<blk-input type="email" required label="Email" error-message-text="Bad"></blk-input>`
      );
      await typeInto(el, 'bad');
      await blur(el);
      assert.isTrue(el.invalid);

      el.value = 'ok@example.com';
      await el.updateComplete;
      assert.isFalse(el.invalid);

      el.value = 'worse';
      await el.updateComplete;
      assert.isTrue(el.invalid);
      assert.equal(el.nativeControl!.getAttribute('aria-invalid'), 'true');

      // e.g. a "clear" button on a required field
      el.value = 'ok@example.com';
      await el.updateComplete;
      el.value = '';
      await el.updateComplete;
      assert.isTrue(el.invalid);
    });

    test('a value set by script never raises the first error', async () => {
      el = await fixture(
        html`<blk-input type="email" required label="Email" error-message-text="Bad"></blk-input>`
      );
      el.value = 'worse';
      await el.updateComplete;
      assert.isFalse(el.invalid, 'untouched field');

      await typeInto(el, 'ok@example.com');
      await blur(el);
      el.value = 'worse';
      await el.updateComplete;
      assert.isFalse(el.invalid, 'edited, but never failed');
    });

    test('should not show invalid state when the user only tabs through an empty required field', async () => {
      el = await fixture(
        html`<blk-input required label="Name" error-message-text="Required"></blk-input>`
      );
      const input = el.nativeControl as HTMLInputElement;

      // Focus in and out without typing: like native :user-invalid, this is not an interaction
      input.dispatchEvent(new Event('focus'));
      input.dispatchEvent(new Event('blur', {bubbles: true}));
      await el.updateComplete;

      assert.isFalse(el.invalid);
      assert.isFalse(el.touched);
      assert.equal(input.getAttribute('aria-invalid'), 'false');
      assert.isNull(input.getAttribute('aria-errormessage'));
      assert.equal(
        el.shadowRoot!.querySelector('.error-message-text')?.textContent?.trim() ?? '',
        ''
      );
    });

    test('should not show invalid state when non-editing keys are pressed before blur', async () => {
      el = await fixture(
        html`<blk-input required label="Name" error-message-text="Required"></blk-input>`
      );
      const input = el.nativeControl as HTMLInputElement;

      // Navigation keys don't change the value: like native :user-invalid, no committed change
      for (const key of ['ArrowLeft', 'Escape', 'Home']) {
        input.dispatchEvent(
          new KeyboardEvent('keydown', {key, bubbles: true, composed: true, cancelable: true})
        );
      }
      input.dispatchEvent(new Event('blur', {bubbles: true}));
      await el.updateComplete;

      assert.isFalse(el.invalid);
      assert.equal(input.getAttribute('aria-invalid'), 'false');
    });
  });

  suite('Validation and Messages', () => {
    test('should display the native validation message', async () => {
      el = await fixture(
        html`<blk-input
          label="Name"
          type="text"
          name="x1-sec1"
          id="x1-sec1"
          required
          placeholder="Enter your name"
          native-validation-message></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
    });

    test('should display info and error messages', async () => {
      el = await fixture(
        html`<blk-input
          label="Email"
          type="email"
          name="x2-sec21"
          id="x2-sec21"
          placeholder="Enter your email"
          required
          pattern="(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).*"
          info-message-text="Uppercase - Number - Special character"
          error-message-text="Please enter a valid email address"></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
    });

    test('should update the error message text dynamically', async () => {
      el = await fixture(
        html`<blk-input
          label="Email"
          type="email"
          name="x2-sec31"
          id="x2-sec31"
          placeholder="Enter your email"
          required
          pattern="(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).*"
          info-message-text="Uppercase - Number - Special character"
          error-message-text="Please enter a valid email address"></blk-input>`
      );
      assert.equal(el.errorMessageText, 'Please enter a valid email address');
      el.errorMessageText = 'New error message';
      await el.updateComplete;
      assert.equal(el.errorMessageText, 'New error message');
    });

    test('should have valueMissing but not show invalid state before user interaction', async () => {
      el = await fixture(html`<blk-input required></blk-input>`);
      assert.isFalse(el.invalid);
      assert.isFalse(el.touched);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.valueMissing);
    });

    test('should be valid if min is met', async () => {
      el = await fixture(html`<blk-input type="number"></blk-input>`);
      el.min = 6;
      el.value = '8';
      await el.updateComplete;
      assert.isTrue(el.validity.valid);
    });

    test('should be invalid if min is not met', async () => {
      el = await fixture(html`<blk-input type="number" min="8" value="6"></blk-input>`);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.rangeUnderflow);
    });

    test('should be invalid if max is exceeded', async () => {
      el = await fixture(html`<blk-input type="number" max="10" value="15"></blk-input>`);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.rangeOverflow);
    });

    test('should validate pattern constraint', async () => {
      el = await fixture(html`<blk-input pattern="[0-9]+" value="abc123"></blk-input>`);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.patternMismatch);
    });

    test('should validate email type', async () => {
      el = await fixture(html`<blk-input type="email" value="invalid-email"></blk-input>`);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.typeMismatch);
    });
  });

  suite('Validation and Messages - Textarea', () => {
    test('should display the native validation message', async () => {
      el = await fixture(
        html`<blk-input
          label="Name"
          type="textarea"
          name="xt1-sec1"
          id="xt1-sec1"
          required
          rows=""
          cols=""
          placeholder="Enter your name"
          native-validation-message></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
    });

    test('should display info and error messages', async () => {
      el = await fixture(
        html`<blk-input
          label="Textarea"
          type="textarea"
          name="xt2-sec21"
          id="xt2-sec21"
          placeholder="Enter..."
          required
          invalid
          pattern="(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).*"
          info-message-text="Info message"
          error-message-text="Error message"></blk-input>`
      );
      elShadowRoot = el?.shadowRoot!.innerHTML;
      expect(getDiffableHTML(elShadowRoot, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot(
        'SHADOW DOM'
      );
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
    });
  });

  suite('State', () => {
    test('should be disabled when the disabled attribute is set', async () => {
      el = await fixture(html`<blk-input disabled label="Test disabled"></blk-input>`);
      assert.isTrue(getElementState(el as unknown as HTMLElement, ':disabled'));
    });
    test('should be invalid when the invalid attribute is set', async () => {
      el = await fixture(html`<blk-input required invalid label="Test invalid"></blk-input>`);
      assert.isTrue(getElementState(el as unknown as HTMLElement, ':invalid'));
    });
    test('should be readonly when the readonly attribute is set', async () => {
      el = await fixture(html`<blk-input readonly value="122" label="Test read-only"></blk-input>`);
      assert.isTrue(getElementState(el as unknown as HTMLElement, ':read-only'));
    });
  });

  suite('User Interaction (Touched)', () => {
    test('should not be touched initially', async () => {
      el = await fixture(html`<blk-input label="Test Label" value="Initial value"></blk-input>`);
      assert.isFalse(el.touched);
    });

    test('should not be touched when special keys are pressed without focus', async () => {
      el = await fixture(html`<blk-input label="Test Label" value="Initial value"></blk-input>`);

      const specialKeys = ['Tab', 'Shift', 'Meta', 'Alt', 'Control'];
      for (const key of specialKeys) {
        el.nativeControl?.dispatchEvent(
          new KeyboardEvent('keydown', {key, bubbles: true, composed: true, cancelable: true})
        );
        await el.updateComplete;
      }

      assert.isFalse(el.touched);
    });

    test('should be touched when user presses meaningful keys after focus', async () => {
      el = await fixture(html`<blk-input label="Test Label" value=""></blk-input>`);

      el.nativeControl?.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'a', bubbles: true, composed: true, cancelable: true})
      );
      await el.updateComplete;

      assert.isTrue(el.touched);
    });

    test('should be touched when field loses focus after being changed', async () => {
      el = await fixture(html`<blk-input label="Test Label" value=""></blk-input>`);

      el.nativeControl?.dispatchEvent(new Event('focus', {bubbles: true}));
      await el.updateComplete;
      assert.isFalse(el.touched);

      el.nativeControl?.dispatchEvent(new Event('change', {bubbles: true}));
      await el.updateComplete;

      assert.isTrue(el.touched);
    });

    test('should reset touched state on form reset', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input label="Test Label" value="Initial value"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;

      el.nativeControl?.dispatchEvent(new Event('change', {bubbles: true}));
      await el.updateComplete;
      assert.isTrue(el.touched);

      form.reset();
      await el.updateComplete;

      assert.isFalse(el.touched);
    });

    test('should not be touched when value is set programmatically', async () => {
      el = await fixture(html`<blk-input label="Test Label" value=""></blk-input>`);

      el.value = 'programmatic value';
      await el.updateComplete;

      assert.isFalse(el.touched);
    });
  });

  suite('Form Integration', () => {
    test('should reset the value to the initial value on form reset', async () => {
      const form = (await fixture(
        html`<form><blk-input label="Test Label" value="Initial value"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      assert.equal(el.value, 'Initial value');
      el.value = 'New value';
      await el.updateComplete;
      assert.equal(el.value, 'New value');
      form.reset();
      await el.updateComplete;
      assert.equal(el.value, 'Initial value');
    });

    test('an edit that changes validity but not value (badInput) blocks submission', async () => {
      const form = (await fixture(
        html`<form><blk-input type="number" name="n" label="Number"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const onSubmit = vi.fn((ev: Event) => ev.preventDefault());
      form.addEventListener('submit', onSubmit);
      const onValidation = vi.fn();
      el.addEventListener('validation', onValidation);

      el.nativeControl!.focus();
      await userEvent.keyboard('-');
      await el.updateComplete;

      assert.isTrue(el.nativeControl!.validity.badInput);
      assert.equal(el.value, '');
      assert.isFalse(el.checkValidity(), 'the host follows the control validity');
      expect(onValidation).toHaveBeenCalledTimes(1);
      el.addEventListener('invalid', (ev) => ev.preventDefault());
      form.requestSubmit();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('a partly typed date (badInput, no input event) blocks submission', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input type="date" name="d" label="Date"></blk-input>
          <button>Send</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const onSubmit = vi.fn((ev: Event) => ev.preventDefault());
      form.addEventListener('submit', onSubmit);
      el.addEventListener('invalid', (ev) => ev.preventDefault());

      el.nativeControl!.focus();
      await userEvent.keyboard('12');
      assert.isTrue(el.nativeControl!.validity.badInput);

      // Clicking the button blurs the field first.
      await userEvent.click(form.querySelector('button')!);
      expect(onSubmit).not.toHaveBeenCalled();
      assert.isFalse(el.checkValidity());

      // Enter in the field (implicit submission) is blocked too.
      el.nativeControl!.focus();
      await userEvent.keyboard('{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('submits the sanitized value its validity is computed from', async () => {
      const form = (await fixture(
        html`<form><blk-input type="number" name="n" label="Number" value="abc"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      await el.updateComplete;

      assert.equal(el.nativeControl!.value, '');
      assert.isTrue(el.checkValidity());
      assert.equal(new FormData(form).get('n'), '');
    });

    test('form.reset() clears badInput even when value stayed equal to the default', async () => {
      const form = (await fixture(
        html`<form><blk-input type="number" name="n" label="Number"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      await el.updateComplete;

      el.nativeControl!.focus();
      await userEvent.keyboard('-');
      await el.updateComplete;
      assert.isFalse(el.validity.valid);

      form.reset();
      await el.updateComplete;

      assert.isFalse(el.nativeControl!.validity.badInput);
      assert.isTrue(el.validity.valid);
      assert.isTrue(form.checkValidity());
    });

    test('a partly typed date (badInput, no input event) updates validity from valueMissing on blur', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input type="date" name="d" label="Date" required></blk-input>
          <button type="button">Other</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      await el.updateComplete;
      assert.isTrue(el.validity.valueMissing);

      el.nativeControl!.focus();
      await userEvent.keyboard('12');
      await userEvent.click(form.querySelector('button')!);
      await el.updateComplete;

      assert.isTrue(el.validity.badInput);
      assert.isFalse(el.checkValidity());
    });

    test('programmatic changes still emit validation after a no-op form reset', async () => {
      const form = (await fixture(
        html`<form><blk-input name="n" label="Name" required></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      await el.updateComplete;
      form.checkValidity();
      await el.updateComplete;
      assert.isTrue(el.invalid);

      form.reset();
      await el.updateComplete;
      assert.isFalse(el.invalid);

      const spy = vi.fn();
      el.addEventListener('validation', spy);
      el.value = 'Ada';
      await el.updateComplete;
      expect(spy).toHaveBeenCalledOnce();
    });

    test('should preserve the current value when name changes', async () => {
      const form = (await fixture(
        html`<form><blk-input name="firstName" value="BarFoo"></blk-input></form>`
      )) as HTMLFormElement;

      el = form.querySelector('blk-input')!;
      el.name = 'customerName';
      await el.updateComplete;

      const formData = new FormData(form);

      assert.equal(formData.get('customerName'), 'BarFoo');
      assert.isFalse(formData.has('firstName'));
    });

    test('should validate the first input after reset is pressed before interaction', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input pattern="[0-9]+" error-message-text="Only numbers are allowed"></blk-input>
        </form>`
      )) as HTMLFormElement;

      el = form.querySelector('blk-input')!;

      form.reset();
      await el.updateComplete;

      const input = el.nativeControl as HTMLInputElement;
      input.value = 'abc';
      input.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
      input.dispatchEvent(new Event('blur', {bubbles: true}));
      await el.updateComplete;

      assert.isTrue(el.invalid);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.patternMismatch);
    });

    test('should mark invalid on form submit and clear on reset', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input required label="Required Field"></blk-input>
          <button type="submit">Submit</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;

      assert.isFalse(el.invalid);

      form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
      el.dispatchEvent(new Event('invalid', {bubbles: false, cancelable: true}));
      await el.updateComplete;

      assert.isTrue(el.invalid);

      form.reset();
      await el.updateComplete;

      assert.isFalse(el.invalid);
      assert.isFalse(el.touched);
    });

    test('should not submit the form when special keys are pressed', async () => {
      const form = (await fixture(
        html`<form id="form" novalidate>
          <blk-input label="Test Label" value="Initial value"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit');
      const specialKeys = ['Tab', 'Shift', 'Meta', 'Alt', 'Control'];
      for (const key of specialKeys) {
        el.nativeControl?.dispatchEvent(
          new KeyboardEvent('keydown', {key, bubbles: true, composed: true, cancelable: true})
        );
        await el.updateComplete;
      }
      expect(submitSpy).toHaveBeenCalledTimes(0);
    });
    test('should submit the form when Enter key is pressed', async () => {
      const form = (await fixture(
        html`<form id="form1" novalidate>
          <blk-input label="Test Label" value="Initial value"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());
      el.nativeControl?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );
      expect(submitSpy).toHaveBeenCalledTimes(1);
      expect(submitSpy).toHaveBeenCalledWith(null);
    });
  });

  suite('Implicit submission', () => {
    const pressEnter = (target: Element | undefined, init: KeyboardEventInit = {}) =>
      target?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          composed: true,
          cancelable: true,
          ...init,
        })
      );

    test('should not submit while an IME composition is in progress', async () => {
      const form = (await fixture(
        html`<form novalidate><blk-input label="IME"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());

      pressEnter(el.nativeControl, {isComposing: true});

      expect(submitSpy).not.toHaveBeenCalled();
    });

    test('should submit through the default button so it becomes the submitter', async () => {
      const form = (await fixture(
        html`<form novalidate>
          <blk-input label="Default button" name="q" value="x"></blk-input>
          <button type="submit" name="action" value="save">Save</button>
          <button type="submit" name="action" value="delete">Delete</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      let submitter: HTMLElement | null = null;
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        submitter = ev.submitter;
      });

      pressEnter(el.nativeControl);

      assert.strictEqual(submitter, form.querySelector('button[value="save"]'));
    });

    test('should not submit when the default button is disabled', async () => {
      const form = (await fixture(
        html`<form novalidate>
          <blk-input label="Disabled default"></blk-input>
          <button type="submit" disabled>Save</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.fn((ev: Event) => ev.preventDefault());
      form.addEventListener('submit', submitSpy);
      const requestSpy = vi.spyOn(form, 'requestSubmit');

      pressEnter(el.nativeControl);

      expect(submitSpy).not.toHaveBeenCalled();
      expect(requestSpy).not.toHaveBeenCalled();
    });
    test('should not submit on the keydown that confirms an IME composition (Safari)', async () => {
      const form = (await fixture(
        html`<form novalidate><blk-input label="IME"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());

      pressEnter(el.nativeControl, {keyCode: 229} as KeyboardEventInit);

      expect(submitSpy).not.toHaveBeenCalled();
    });

    test('should not submit when the keydown was already cancelled', async () => {
      const form = (await fixture(
        html`<form novalidate><blk-input label="Cancelled"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());
      form.addEventListener('keydown', (ev) => ev.preventDefault(), {capture: true});

      pressEnter(el.nativeControl);

      expect(submitSpy).not.toHaveBeenCalled();
    });

    test('should use an image button as the default button', async () => {
      const form = (await fixture(
        html`<form novalidate>
          <blk-input label="Image button"></blk-input>
          <input type="image" alt="Go" src="data:," />
          <button type="submit">Save</button>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      let submitter: HTMLElement | null = null;
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        submitter = ev.submitter;
      });

      pressEnter(el.nativeControl);

      assert.strictEqual(submitter, form.querySelector('input[type="image"]'));
    });

    test('should not submit a form with several text fields and no submit button', async () => {
      const form = (await fixture(
        html`<form novalidate>
          <blk-input label="First"></blk-input>
          <blk-input label="Second"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());

      pressEnter(el.nativeControl);

      expect(submitSpy).not.toHaveBeenCalled();
    });

    test('should still submit when the other fields do not block implicit submission', async () => {
      const form = (await fixture(
        html`<form novalidate>
          <blk-input label="Only text field"></blk-input>
          <blk-input label="Notes" type="textarea"></blk-input>
          <input type="checkbox" aria-label="Agree" />
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      const submitSpy = vi.spyOn(form, 'requestSubmit').mockImplementation(vi.fn());

      pressEnter(el.nativeControl);

      expect(submitSpy).toHaveBeenCalledTimes(1);
    });
  });

  suite('Stale errors', () => {
    const submitInvalid = async () => {
      const form = (await fixture(
        html`<form>
          <blk-input label="Stale" required error-message-text="Required"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;
      el.addEventListener('invalid', (ev) => ev.preventDefault());
      form.addEventListener('submit', (ev) => ev.preventDefault());
      form.requestSubmit();
      await el.updateComplete;
      assert.isTrue(el.invalid);
    };

    test('should drop the error when the failing constraint is lifted', async () => {
      await submitInvalid();
      el.required = false;
      await el.updateComplete;
      await el.updateComplete;
      assert.isFalse(el.invalid);
      assert.isFalse(el.hasAttribute('invalid'));
    });

    test('should drop the error when the control is barred from validation', async () => {
      await submitInvalid();
      el.disabled = true;
      await el.updateComplete;
      await el.updateComplete;
      assert.isFalse(el.invalid);
    });

    test('should bring the error back when the constraint returns, once it has been shown', async () => {
      await submitInvalid();
      el.required = false;
      await el.updateComplete;
      await el.updateComplete;
      assert.isFalse(el.invalid);

      el.required = true;
      await el.updateComplete;
      await el.updateComplete;
      assert.isTrue(el.invalid);
      assert.equal(el.nativeControl!.getAttribute('aria-invalid'), 'true');
    });

    test('should bring the error back when the control validates again', async () => {
      await submitInvalid();
      el.disabled = true;
      await el.updateComplete;
      await el.updateComplete;
      assert.isFalse(el.invalid);

      el.disabled = false;
      await el.updateComplete;
      await el.updateComplete;
      assert.isTrue(el.invalid);
    });

    test('a new constraint never raises the first error', async () => {
      el = await fixture(html`<blk-input label="Fresh" error-message-text="Required"></blk-input>`);
      el.required = true;
      await el.updateComplete;
      await el.updateComplete;
      assert.isFalse(el.validity.valid);
      assert.isFalse(el.invalid);
    });

    test('should keep an externally set invalid when only the message changes', async () => {
      el = await fixture(html`<blk-input label="External"></blk-input>`);
      el.invalid = true;
      el.errorMessageText = 'Taken';
      await el.updateComplete;
      await el.updateComplete;
      assert.isTrue(el.invalid);
    });
  });

  suite('Keyboard hints', () => {
    test('should not force an inputmode, so the keyboard follows the type', async () => {
      el = await fixture(html`<blk-input type="email" label="Email"></blk-input>`);
      assert.isFalse(el.nativeControl!.hasAttribute('inputmode'));
    });

    test('should forward the editing hints to the textarea too', async () => {
      el = await fixture(
        html`<blk-input
          type="textarea"
          label="Notes"
          spellcheck="true"
          inputmode="numeric"
          enterkeyhint="done"
          autocapitalize="words"></blk-input>`
      );
      const control = el.nativeControl!;
      assert.equal(control.getAttribute('spellcheck'), 'true');
      assert.equal(control.getAttribute('inputmode'), 'numeric');
      assert.equal(control.getAttribute('enterkeyhint'), 'done');
      assert.equal(control.getAttribute('autocapitalize'), 'words');
    });
  });

  suite('Attribute Converters and Accessibility', () => {
    test('should handle spellcheck, autocomplete, autocorrect, and autocapitalize attributes (set 1)', async () => {
      el = await fixture(
        html`<blk-input
          spellcheck="true"
          autocomplete="on"
          autocorrect="on"
          autocapitalize="sentences"
          label="Test Converters"></blk-input>`
      );
      expect(
        getDiffableHTML(el.shadowRoot!.innerHTML, {ignoreAttributes: ['id', 'for']})
      ).toMatchSnapshot('SHADOW DOM');
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });
    test('should handle spellcheck, autocomplete, and autocorrect attributes (set 2)', async () => {
      el = await fixture(
        html`<blk-input
          spellcheck=""
          autocomplete="true"
          autocorrect="true"
          label="Test Converters 2"></blk-input>`
      );
      expect(
        getDiffableHTML(el.shadowRoot!.innerHTML, {ignoreAttributes: ['id', 'for']})
      ).toMatchSnapshot('SHADOW DOM');
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });
    test('should handle spellcheck, autocomplete, and autocorrect attributes (set 3)', async () => {
      el = await fixture(
        html`<blk-input
          spellcheck="false"
          autocomplete="off"
          autocorrect="none"
          label="Test Converters 3"></blk-input>`
      );
      expect(
        getDiffableHTML(el.shadowRoot!.innerHTML, {ignoreAttributes: ['id', 'for']})
      ).toMatchSnapshot('SHADOW DOM');
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });
    test('should handle spellcheck and autocapitalize attributes (set 4)', async () => {
      el = await fixture(
        html`<blk-input
          spellcheck="false"
          autocapitalize="words"
          label="Test Converters 4"></blk-input>`
      );
      expect(
        getDiffableHTML(el.shadowRoot!.innerHTML, {ignoreAttributes: ['id', 'for']})
      ).toMatchSnapshot('SHADOW DOM');
      expect(getDiffableHTML(el, {ignoreAttributes: ['id', 'for']})).toMatchSnapshot('LIGHT DOM');
      await assert.isAccessible(el);
    });

    test('should return the correct character count', async () => {
      el = await fixture(html`<blk-input inputmode="" label="Test" value="four"></blk-input>`);
      assert.equal(el.count, 4);
    });
    test('should expose the correct control element', async () => {
      el = await fixture(html`<blk-input inputmode="" label="Test" value="four"></blk-input>`);
      assert.equal(el.nativeControl?.localName, 'input');
    });
  });

  suite('Events', () => {
    test('should dispatch a validation event', async () => {
      el = await fixture(html`<blk-input label="Test Label" value="initial"></blk-input>`);
      const spyEvent = vi.spyOn(el, 'dispatchEvent');
      el.dispatchEvent(new Event('validation'));
      const calledWithValidation = spyEvent.mock.lastCall?.[0].type === 'validation';
      assert.isTrue(calledWithValidation);
    });

    test('should dispatch an input event from the control element', async () => {
      el = await fixture(html`<blk-input label="Test Label"></blk-input>`);
      const inputSpy = el.nativeControl as HTMLInputElement;
      const spyEvent = vi.spyOn(inputSpy, 'dispatchEvent');
      inputSpy.dispatchEvent(new Event('input'));
      const calledWithValidation = spyEvent.mock.lastCall?.[0].type === 'input';
      assert.isTrue(calledWithValidation);
    });

    test('should redispatch compositionstart from the host', async () => {
      el = await fixture(html`<blk-input label="Test Label"></blk-input>`);
      const hostSpy = vi.fn();
      el.addEventListener('compositionstart', hostSpy);
      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionstart', {bubbles: true, composed: true})
      );
      expect(hostSpy).toHaveBeenCalledTimes(1);
    });

    test('should redispatch compositionend from the host', async () => {
      el = await fixture(html`<blk-input label="Test Label"></blk-input>`);
      const hostSpy = vi.fn();
      el.addEventListener('compositionend', hostSpy);
      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionend', {bubbles: true, composed: true, data: '日本語'})
      );
      expect(hostSpy).toHaveBeenCalledTimes(1);
      expect((hostSpy.mock.lastCall?.[0] as CompositionEvent).data).toBe('日本語');
    });

    test('should mark as touched after compositionend followed by input', async () => {
      el = await fixture(html`<blk-input label="Test Label"></blk-input>`);
      assert.isFalse(el.touched);

      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionstart', {bubbles: true, composed: true})
      );
      await el.updateComplete;
      assert.isFalse(el.touched);

      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionend', {bubbles: true, composed: true, data: '字'})
      );
      el.nativeControl?.dispatchEvent(
        new InputEvent('input', {bubbles: true, composed: true, data: '字'})
      );
      await el.updateComplete;
      assert.isTrue(el.touched);
    });

    test('should redispatch compositionstart and compositionend from textarea', async () => {
      el = await fixture(html`<blk-input type="textarea" label="Test Label"></blk-input>`);
      const startSpy = vi.fn();
      const endSpy = vi.fn();
      el.addEventListener('compositionstart', startSpy);
      el.addEventListener('compositionend', endSpy);

      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionstart', {bubbles: true, composed: true})
      );
      el.nativeControl?.dispatchEvent(
        new CompositionEvent('compositionend', {bubbles: true, composed: true, data: '漢字'})
      );

      expect(startSpy).toHaveBeenCalledTimes(1);
      expect(endSpy).toHaveBeenCalledTimes(1);
    });
  });

  suite('Focus', () => {
    test('should focus the control element when read-only and focus is called', async () => {
      el = await fixture(html`<blk-input readonly value="122" label="Test read-only"></blk-input>`);
      el.focus();
      assert.isTrue(getElementState(el as unknown as HTMLElement, ':focus'));
      assert.isTrue(getElementState(el as unknown as HTMLElement, ':focus-within'));
    });
  });

  suite('Constraint attribute resets', () => {
    test('should keep maxlength="0" (falsy but valid) on the native input', async () => {
      el = await fixture(html`<blk-input></blk-input>`);
      el.maxLength = 0;
      await el.updateComplete;
      assert.equal(el.nativeControl?.getAttribute('maxlength'), '0');
    });
  });

  suite('Dynamic constraint resync', () => {
    test('should resync validity when required is toggled dynamically', async () => {
      el = await fixture(html`<blk-input value=""></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.required = true;
      await el.updateComplete;

      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.valueMissing);
    });

    test('should resync validity when pattern changes dynamically', async () => {
      el = await fixture(html`<blk-input value="abc123"></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.pattern = '[0-9]+';
      await el.updateComplete;

      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.patternMismatch);
    });

    test('should resync validity when min changes dynamically', async () => {
      el = await fixture(html`<blk-input type="number" value="3"></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.min = 5;
      await el.updateComplete;

      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.rangeUnderflow);
    });

    test('should resync validity when max changes dynamically', async () => {
      el = await fixture(html`<blk-input type="number" value="20"></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.max = 10;
      await el.updateComplete;

      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.rangeOverflow);
    });

    test('should resync validity when type changes dynamically', async () => {
      el = await fixture(html`<blk-input type="text" value="not-an-email"></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.type = 'email';
      await el.updateComplete;

      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.typeMismatch);
    });

    test('should resync validity when step changes dynamically', async () => {
      // min is the step base (otherwise the value attribute would be).
      el = await fixture(html`<blk-input type="number" min="0" value="3"></blk-input>`);
      assert.isTrue(el.validity.valid);

      el.step = '2';
      await el.updateComplete;

      assert.isTrue(el.validity.stepMismatch);
    });

    test('should resync validity when readonly/disabled bar the control from validation', async () => {
      el = await fixture(html`<blk-input required value=""></blk-input>`);
      assert.isTrue(el.validity.valueMissing);

      el.readOnly = true;
      await el.updateComplete;
      assert.isTrue(el.validity.valid);

      el.readOnly = false;
      await el.updateComplete;
      assert.isTrue(el.validity.valueMissing);

      el.disabled = true;
      await el.updateComplete;
      assert.isTrue(el.validity.valid);

      el.disabled = false;
      await el.updateComplete;
      assert.isTrue(el.validity.valueMissing);
    });

    test('should clear validity when required is toggled off after being invalid', async () => {
      el = await fixture(html`<blk-input required value=""></blk-input>`);
      assert.isFalse(el.validity.valid);
      assert.isTrue(el.validity.valueMissing);

      el.required = false;
      await el.updateComplete;

      assert.isTrue(el.validity.valid);
    });
  });

  suite('Focus events', () => {
    test('should fire focus and blur exactly once on the host', async () => {
      const root = await fixture(
        html`<div><blk-input label="Once"></blk-input><button>next</button></div>`
      );
      el = root.querySelector('blk-input')!;
      const focusSpy = vi.fn();
      const blurSpy = vi.fn();
      el.addEventListener('focus', focusSpy);
      el.addEventListener('blur', blurSpy);

      el.nativeControl!.focus();
      root.querySelector('button')!.focus();

      expect(focusSpy).toHaveBeenCalledTimes(1);
      expect(blurSpy).toHaveBeenCalledTimes(1);
    });

    test('should let focusin/focusout bubble to ancestors for delegation', async () => {
      const root = await fixture(
        html`<div><blk-input label="Delegation"></blk-input><button>next</button></div>`
      );
      el = root.querySelector('blk-input')!;
      const focusinTargets: EventTarget[] = [];
      const focusoutTargets: EventTarget[] = [];
      root.addEventListener('focusin', (ev) => focusinTargets.push(ev.target!));
      root.addEventListener('focusout', (ev) => focusoutTargets.push(ev.target!));

      el.nativeControl!.focus();
      root.querySelector('button')!.focus();

      // Native, composed + bubbling: they leave the shadow tree retargeted to the host.
      assert.deepEqual(focusinTargets, [el, root.querySelector('button')!]);
      assert.deepEqual(focusoutTargets, [el]);
    });
  });

  suite('Native control reference', () => {
    test('should track the textarea after switching type, and keep validating it', async () => {
      el = await fixture(html`<blk-input required></blk-input>`);
      el.type = 'textarea';
      await el.updateComplete;

      const textarea = el.shadowRoot!.querySelector('textarea');
      assert.ok(textarea);
      assert.strictEqual(el.nativeControl, textarea);

      el.value = 'filled';
      await el.updateComplete;
      assert.isTrue(el.validity.valid);
    });
  });

  suite('Reactive accessible name', () => {
    test('should forward aria-label changes on the host to the native control', async () => {
      el = await fixture(html`<blk-input aria-label="First"></blk-input>`);
      assert.equal(el.nativeControl!.getAttribute('aria-label'), 'First');

      el.setAttribute('aria-label', 'Second');
      await el.updateComplete;
      assert.equal(el.nativeControl!.getAttribute('aria-label'), 'Second');

      el.removeAttribute('aria-label');
      await el.updateComplete;
      assert.isFalse(el.nativeControl!.hasAttribute('aria-label'));
    });
  });

  suite('Empty error-message-text', () => {
    test('should fall back to the native message when error-message-text is empty', async () => {
      el = await fixture(
        html`<blk-input type="email" error-message-text="" value="not-an-email"></blk-input>`
      );
      assert.isTrue(el.validity.typeMismatch);
      assert.isNotEmpty(el.validationMessage);
      assert.equal(el.validationMessage, el.nativeControl!.validationMessage);
    });
  });

  suite('Disabled via fieldset', () => {
    test('should stay disabled by the fieldset after the host disabled attribute is removed', async () => {
      const fieldset = (await fixture(
        html`<fieldset><blk-input disabled label="Fieldset"></blk-input></fieldset>`
      )) as HTMLFieldSetElement;
      el = fieldset.querySelector('blk-input')!;

      fieldset.disabled = true;
      await el.updateComplete;
      el.disabled = false;
      await el.updateComplete;

      assert.isTrue(el.matches(':disabled'));
      assert.isTrue(el.nativeControl!.disabled);

      fieldset.disabled = false;
      await el.updateComplete;

      assert.isFalse(el.matches(':disabled'));
      assert.isFalse(el.nativeControl!.disabled);
    });
  });

  suite('Default value', () => {
    test('should keep the reset value when the element is moved after user input', async () => {
      const form = (await fixture(
        html`<form>
          <div id="a"><blk-input value="initial"></blk-input></div>
          <div id="b"></div>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;

      el.value = 'typed';
      await el.updateComplete;
      form.querySelector('#b')!.append(el);
      await el.updateComplete;
      form.reset();
      await el.updateComplete;

      assert.equal(el.value, 'initial');
    });

    test('should use the new value attribute as the reset value', async () => {
      const form = (await fixture(
        html`<form><blk-input value="initial"></blk-input></form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;

      el.setAttribute('value', 'updated-default');
      el.value = 'typed';
      await el.updateComplete;
      form.reset();
      await el.updateComplete;

      assert.equal(el.value, 'updated-default');
    });
  });

  suite('Form State Restore', () => {
    test('should restore value when formStateRestoreCallback is invoked with a string', async () => {
      el = await fixture(html`<blk-input label="Restore" name="restore"></blk-input>`);
      assert.equal(el.value, '');

      el.formStateRestoreCallback('restored value');
      await el.updateComplete;

      assert.equal(el.value, 'restored value');
      assert.equal(el.nativeControl?.value, 'restored value');
    });

    test('should restore value on autocomplete mode', async () => {
      el = await fixture(html`<blk-input label="AC" name="ac"></blk-input>`);
      el.formStateRestoreCallback('autofilled');
      await el.updateComplete;
      assert.equal(el.value, 'autofilled');
    });

    test('should ignore non-string state payloads (File / FormData / null)', async () => {
      el = await fixture(html`<blk-input value="initial"></blk-input>`);

      el.formStateRestoreCallback(null);
      await el.updateComplete;
      assert.equal(el.value, 'initial');

      el.formStateRestoreCallback(new FormData());
      await el.updateComplete;
      assert.equal(el.value, 'initial');
    });
  });

  suite('Datalist', () => {
    test('should forward list attribute to the native input', async () => {
      const root = await fixture(html`
        <div>
          <blk-input label="Browser" list="browsers"></blk-input>
          <datalist id="browsers">
            <option value="Firefox"></option>
            <option value="Chrome"></option>
            <option value="Safari"></option>
          </datalist>
        </div>
      `);
      el = root.querySelector('blk-input')!;
      assert.equal(el.nativeControl?.getAttribute('list'), 'browsers');
    });

    test('should not set list attribute on textarea', async () => {
      el = await fixture(
        html`<blk-input type="textarea" label="Textarea" list="suggestions"></blk-input>`
      );
      assert.isNull(el.nativeControl?.getAttribute('list'));
    });
  });

  suite('Keyboard Interaction', () => {
    test('should not submit form on navigation keys', async () => {
      const form = (await fixture(
        html`<form>
          <blk-input label="Test Input"></blk-input>
        </form>`
      )) as HTMLFormElement;
      el = form.querySelector('blk-input')!;

      const submitSpy = vi.spyOn(form, 'requestSubmit');
      const navigationKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];

      for (const key of navigationKeys) {
        el.nativeControl?.dispatchEvent(
          new KeyboardEvent('keydown', {key, bubbles: true, composed: true})
        );
      }

      expect(submitSpy).not.toHaveBeenCalled();
    });
  });
});
