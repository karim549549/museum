export function Footer({ pinterest }: { pinterest: string }) {
  return (
    <footer className="footer">
      <a href={pinterest} target="_blank" rel="noopener">
        Pinterest
      </a>
      <span>Preview version, placeholder covers.</span>
    </footer>
  );
}
