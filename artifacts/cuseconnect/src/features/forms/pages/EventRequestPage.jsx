import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormLayout, { Field, FormFooter } from '../../../components/FormLayout.jsx';
import ClubSelect from '../components/ClubSelect.jsx';
import { postEvent } from '../data/submissions.js';
import styles from './EventRequestPage.module.css';

const EVENT_CATEGORIES = [
  'Academic',
  'Arts & Performance',
  'Cultural',
  'Religious / Spiritual',
  'Service',
  'Social / Special Interest',
  'Sports & Recreation',
  'Political / Activism',
  'Other',
];

export default function EventRequestPage() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess(false);

    const form = event.currentTarget;
    const values = Object.fromEntries(
      Array.from(new FormData(form)).map(([key, value]) => [key, String(value).trim()]),
    );

    if (!values.title || !values.clubId || !values.date || !values.time || !values.location) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      await postEvent(values);
      form.reset();
      setSuccess(true);
    } catch (err) {
      console.error('Posting event failed:', err);
      setError("Couldn't post your event. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormLayout
      title="Event Request"
      subtitle="Post an event for your org. It shows up on the Events page right away."
      backTo="/forms"
      backLabel="All forms"
    >
      <form onSubmit={handleSubmit} onChange={() => setSuccess(false)}>
        <Field label="Event name" htmlFor="eventTitle" required>
          <input id="eventTitle" name="title" placeholder="e.g. General Meeting" required />
        </Field>

        <Field label="Hosting club" htmlFor="eventClub" required>
          <ClubSelect id="eventClub" />
        </Field>

        <div className={styles.twoUp}>
          <Field label="Date" htmlFor="eventDate" required>
            <input id="eventDate" name="date" type="date" required />
          </Field>
          <Field label="Time" htmlFor="eventTime" required>
            <input id="eventTime" name="time" type="time" required />
          </Field>
        </div>

        <Field label="Location" htmlFor="eventLocation" required>
          <input id="eventLocation" name="location" placeholder="e.g. HBC Atrium" required />
        </Field>

        <Field label="Category" htmlFor="eventCategory">
          <select id="eventCategory" name="category" defaultValue="">
            <option value="">Select a category</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>

        <Field label="Description" htmlFor="eventDescription">
          <textarea
            id="eventDescription"
            name="description"
            rows={3}
            placeholder="What should people expect at this event?"
          />
        </Field>

        <FormFooter
          submitLabel="Post Event"
          submitting={submitting}
          error={error}
          success={
            success && (
              <>
                Your event has been posted. <Link to="/events">See it on the Events page</Link>.
              </>
            )
          }
        />
      </form>

      <p className={styles.note}>
        Need money for this event? Fill out a{' '}
        <Link to="/forms/funding-request">Funding Request</Link>.
      </p>
    </FormLayout>
  );
}
