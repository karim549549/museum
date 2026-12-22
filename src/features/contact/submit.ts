export interface ContactInput {
  name: string;
  email: string;
  message: string;
  botcheck?: string;
}

export type ContactResult = { ok: true } | { ok: false; error: string };

export function validateContact(input: ContactInput): string | null {
  if (!input.name.trim()) return 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Please enter a valid email.';
  if (input.message.trim().length < 5) return 'Please write a short message.';
  return null;
}

export async function submitContact(
  input: ContactInput,
  key: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<ContactResult> {
  const problem = validateContact(input);
  if (problem) return { ok: false, error: problem };
  if (input.botcheck) return { ok: true }; // honeypot filled: pretend success
  if (!key) return { ok: false, error: 'The form is not connected yet. Please try again later.' };
  try {
    const res = await fetchImpl('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: key,
        name: input.name,
        email: input.email,
        message: input.message,
        subject: 'New message from the museum portfolio',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success !== false) return { ok: true };
    return { ok: false, error: data.message || 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, error: 'Network error. Please check your connection and try again.' };
  }
}
