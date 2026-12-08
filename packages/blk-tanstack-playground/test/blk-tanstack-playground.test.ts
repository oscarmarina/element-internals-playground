import {suite, test, assert, vi} from 'vitest';
import {fixture, fixtureCleanup} from '@open-wc/testing-helpers';
import {html} from 'lit';
import type {BlkInput} from '@blockquote-playground/blk-input';
import type {BlkControl} from '@blockquote-playground/blk-control';
import type {BlkTanstackPlayground} from '../src/BlkTanstackPlayground.js';
import '../src/define/blk-tanstack-playground.js';

const typeInto = async (field: BlkInput, value: string) => {
  const input = field.nativeControl!;
  input.focus();
  input.value = value;
  input.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
  await field.updateComplete;
};

const blurTo = async (el: BlkTanstackPlayground, field: BlkInput) => {
  el.shadowRoot!.querySelector<HTMLButtonElement>('.btn-reset')!.focus();
  await el.updateComplete;
  await field.updateComplete;
};

const setup = async () => {
  const el = await fixture<BlkTanstackPlayground>(html`
    <blk-tanstack-playground></blk-tanstack-playground>
  `);
  await el.updateComplete;
  const inputs = Array.from(el.shadowRoot!.querySelectorAll<BlkInput>('blk-input'));
  const controls = Array.from(el.shadowRoot!.querySelectorAll<BlkControl>('blk-control'));
  return {
    el,
    username: inputs.find((i) => i.name === 'username')!,
    email: inputs.find((i) => i.name === 'email')!,
    seats: inputs.find((i) => i.name === 'seats')!,
    eventDate: inputs.find((i) => i.name === 'eventDate')!,
    radios: controls.filter((c) => c.name === 'passType'),
    needsInvoice: controls.find((c) => c.name === 'needsInvoice')!,
    terms: controls.find((c) => c.name === 'terms')!,
  };
};

suite('BlkTanstackPlayground', () => {
  test('renders blk-input and blk-control fields with labels and names', async () => {
    const {username, email, seats, eventDate, radios, terms} = await setup();
    assert.equal(username.label, 'Username');
    assert.equal(username.minLength, 3);
    assert.equal(email.type, 'email');
    assert.equal(seats.type, 'number');
    assert.equal(eventDate.type, 'date');
    assert.equal(radios.length, 3);
    assert.equal(terms.type, 'checkbox');
    fixtureCleanup();
  });

  test('passes TanStack errors to errorMessageText', async () => {
    const {el, email} = await setup();
    await typeInto(email, 'not-an-email');
    await blurTo(el, email);

    assert.equal(email.errorMessageText, 'Must be a valid email');
    assert.isTrue(email.invalid);
    fixtureCleanup();
  });

  test('keeps invalid when TanStack fails but the native input is valid', async () => {
    const {el, username} = await setup();
    await typeInto(username, 'a');
    await typeInto(username, '');
    await blurTo(el, username);
    await el.updateComplete;

    assert.isTrue(username.validity.valid);
    assert.equal(username.errorMessageText, 'Username is required');
    assert.isTrue(username.invalid);
    fixtureCleanup();
  });

  test('cross-field validation requires 2+ seats when Team pass is selected', async () => {
    const {el, seats, radios} = await setup();
    const teamRadio = radios.find((r) => r.value === 'team')!;

    await typeInto(seats, '1');
    await blurTo(el, seats);
    teamRadio.nativeControl!.click();
    await el.updateComplete;
    await seats.updateComplete;

    assert.equal(seats.errorMessageText, 'Team pass requires at least 2 seats');
    assert.isTrue(seats.invalid);
    fixtureCleanup();
  });

  test('reveals conditional company field when invoice checkbox is checked', async () => {
    const {el, needsInvoice} = await setup();
    assert.isNull(el.shadowRoot!.querySelector('blk-input[name="company"]'));

    needsInvoice.nativeControl!.click();
    await el.updateComplete;

    const company = el.shadowRoot!.querySelector<BlkInput>('blk-input[name="company"]');
    assert.isNotNull(company);
    fixtureCleanup();
  });

  test('reset clears values, errors, and submission banner', async () => {
    const {el, email, terms} = await setup();
    await typeInto(email, 'x');
    await blurTo(el, email);
    assert.isTrue(email.invalid);

    terms.nativeControl!.click();
    await el.updateComplete;
    assert.isTrue(terms.checked);

    el.shadowRoot!.querySelector<HTMLButtonElement>('.btn-reset')!.click();
    await el.updateComplete;
    await email.updateComplete;

    assert.equal(email.value, '');
    assert.isFalse(email.invalid);
    assert.isFalse(terms.checked);
    fixtureCleanup();
  });

  test('submits valid values through TanStack and shows confirmation banner', async () => {
    const {el, username, email, terms} = await setup();
    await typeInto(username, 'oscar');
    await typeInto(email, 'a@b.c');
    await blurTo(el, email);
    terms.nativeControl!.click();
    await el.updateComplete;

    const submitButton = el.shadowRoot!.querySelector<HTMLButtonElement>('.btn-submit')!;
    await vi.waitFor(() => assert.isFalse(submitButton.disabled), {timeout: 3000});
    el.shadowRoot!.querySelector('form')!.requestSubmit();

    await vi.waitFor(() => assert.isNotNull(el.shadowRoot!.querySelector('.submit-banner')), {
      timeout: 3000,
    });
    const bannerText = el.shadowRoot!.querySelector('.submit-banner')!.textContent;
    assert.include(bannerText, 'oscar');
    assert.include(bannerText, 'individual');
    fixtureCleanup();
  });
});
