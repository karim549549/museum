import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="page page--contact">
      <section className="contact">
        <h1>Page not found</h1>
        <p className="contact__lead">
          <Link href="/">Back to the museum</Link>
        </p>
      </section>
    </div>
  );
}
