'use client';

import { useState } from 'react';
import { submitContact } from './submit';

export function ContactForm({ pinterest }: { pinterest: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState('sending');
    const r = await submitContact(
      {
        name: String(f.get('name') ?? ''),
        email: String(f.get('email') ?? ''),
        message: String(f.get('message') ?? ''),
        botcheck: String(f.get('botcheck') ?? ''),
      },
      process.env.NEXT_PUBLIC_WEB3FORMS_KEY,
    );
    if (r.ok) {
      setState('done');
      (e.target as HTMLFormElement).reset();
    } else {
      setError(r.error);
      setState('error');
    }
  }

  return (
    <section className="contact">
      <h1>Get in touch</h1>
      <p className="contact__lead">Tell me about your project, or just say hello.</p>
      <form onSubmit={onSubmit} noValidate>
        <label>
          Name
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Message
          <textarea name="message" rows={6} required />
        </label>
        <input
          name="botcheck"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hp"
        />
        <button className="btn btn--primary" disabled={state === 'sending'}>
          {state === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <p
          role="status"
          className={`form-msg ${state === 'done' ? 'ok' : state === 'error' ? 'err' : ''}`}
        >
          {state === 'done' && 'Thank you. Your message was sent.'}
          {state === 'error' && error}
        </p>
      </form>
      <p className="contact__social">
        Or see the work on{' '}
        <a href={pinterest} target="_blank" rel="noopener">
          Pinterest
        </a>
        .
      </p>
    </section>
  );
}
