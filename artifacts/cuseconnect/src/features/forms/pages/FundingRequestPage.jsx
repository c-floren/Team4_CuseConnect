import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormLayout, { Field, FormFooter } from '../../../components/FormLayout.jsx';
import ClubSelect from '../components/ClubSelect.jsx';
import { submitFundingRequest } from '../data/submissions.js';
import styles from './FundingRequestPage.module.css';

const PURPOSES = ['Event', 'Travel / Conference', 'Equipment / Supplies', 'Marketing / Printing', 'Other'];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

let nextItemId = 1;
const newItem = () => ({ id: nextItemId++, description: '', amount: '' });

export default function FundingRequestPage() {
  const [items, setItems] = useState(() => [newItem()]);
  const [fileNames, setFileNames] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const total = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  function updateItem(id, field, value) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function handleFiles(event) {
    const files = Array.from(event.target.files ?? []);
    const tooBig = files.filter((file) => file.size > MAX_FILE_BYTES);
    setError(tooBig.length ? `${tooBig.map((f) => f.name).join(', ')} is over 2MB and wasn't added.` : '');
    setFileNames((current) => [
      ...current,
      ...files.filter((file) => file.size <= MAX_FILE_BYTES).map((file) => file.name),
    ]);
    event.target.value = '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess(false);

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const text = (key) => String(data[key] ?? '').trim();

    const required = ['clubId', 'requester', 'email', 'eventName', 'purpose', 'fundingSource', 'neededBy'];
    if (required.some((key) => !text(key))) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!text('email').toLowerCase().endsWith('@syr.edu')) {
      setError('Please use your SYR email address.');
      return;
    }
    const cleanItems = items.map((item) => ({
      description: item.description.trim(),
      amount: parseFloat(item.amount),
    }));
    if (cleanItems.some((item) => !item.description || Number.isNaN(item.amount))) {
      setError('Please give every item both a description and an amount.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFundingRequest({
        clubId: text('clubId'),
        requester: text('requester'),
        email: text('email'),
        eventName: text('eventName'),
        purpose: text('purpose'),
        fundingSource: text('fundingSource'),
        neededBy: text('neededBy'),
        items: cleanItems,
        total,
        links: text('links').split('\n').map((l) => l.trim()).filter(Boolean),
        // File names only: there's no file storage yet.
        fileNames,
      });
      form.reset();
      setItems([newItem()]);
      setFileNames([]);
      setSuccess(true);
    } catch (err) {
      console.error('Funding request failed:', err);
      setError("Couldn't submit your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormLayout
      title="Funding Request"
      subtitle="Request funding from Student Association for a club event, trip, or purchase."
      backTo="/forms"
      backLabel="All forms"
    >
      <p className={styles.notice}>
        Submit this form at least two weeks before the date the funds are needed.
      </p>

      <form onSubmit={handleSubmit}>
        <Field label="Club" htmlFor="fundingClub" required>
          <ClubSelect id="fundingClub" />
        </Field>

        <Field label="Your name" htmlFor="fundingRequester" required>
          <input id="fundingRequester" name="requester" placeholder="e.g. Jane Doe" required />
        </Field>

        <Field label="SYR email" htmlFor="fundingEmail" required>
          <input id="fundingEmail" name="email" type="email" placeholder="abc123@syr.edu" required />
        </Field>

        <Field label="What event is this funding for?" htmlFor="fundingEvent" required>
          <input id="fundingEvent" name="eventName" placeholder="e.g. Fall Banquet" required />
        </Field>

        <Field label="Purpose of request" htmlFor="fundingPurpose" required>
          <select id="fundingPurpose" name="purpose" defaultValue="" required>
            <option value="">Select a purpose</option>
            {PURPOSES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>
            Where should this funding come from?<span className={styles.required}> *</span>
          </legend>
          <label className={styles.radio}>
            <input type="radio" name="fundingSource" value="fundraising" required />
            Organization's fundraising account
          </label>
          <label className={styles.radio}>
            <input type="radio" name="fundingSource" value="student-engagement" />
            Requesting funds from Student Engagement
          </label>
        </fieldset>

        <Field label="Date funds are needed by" htmlFor="fundingDate" required>
          <input id="fundingDate" name="neededBy" type="date" required />
        </Field>

        <Field label="Itemized funding requests" required hint="(one row per item)">
          <ul className={styles.items}>
            {items.map((item, index) => (
              <li key={item.id} className={styles.itemRow}>
                <input
                  aria-label={`Item ${index + 1} description`}
                  placeholder="e.g. Catering for 50 guests"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                  required
                />
                <span className={styles.dollar} aria-hidden="true">
                  $
                </span>
                <input
                  aria-label={`Item ${index + 1} amount in dollars`}
                  className={styles.amount}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={item.amount}
                  onChange={(e) => updateItem(item.id, 'amount', e.target.value)}
                  required
                />
                {index > 0 && (
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Remove item ${index + 1}`}
                    onClick={() => setItems((current) => current.filter((i) => i.id !== item.id))}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.addButton}
            onClick={() => setItems((current) => [...current, newItem()])}
          >
            + Add another item
          </button>
          <p className={styles.total}>
            <span>Total requested</span>
            <strong>${total.toFixed(2)}</strong>
          </p>
        </Field>

        <Field label="Links" htmlFor="fundingLinks" hint="(quotes, invoices, event page — one per line)">
          <textarea id="fundingLinks" name="links" rows={2} placeholder="https://..." />
        </Field>

        <Field
          label="Supporting files"
          htmlFor="fundingFiles"
          hint="(receipts, quotes — PDF, Word, or image, 2MB each)"
        >
          <input
            id="fundingFiles"
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            multiple
            onChange={handleFiles}
          />
          {fileNames.length > 0 && (
            <ul className={styles.files}>
              {fileNames.map((name, i) => (
                <li key={`${name}-${i}`}>📎 {name}</li>
              ))}
            </ul>
          )}
        </Field>

        <FormFooter
          submitLabel="Submit Request"
          submitting={submitting}
          error={error}
          success={
            success && (
              <>
                Your funding request has been submitted for Finance Board review. Track it under{' '}
                <Link to="/forms">Your submissions</Link>.
              </>
            )
          }
        />
      </form>
    </FormLayout>
  );
}
