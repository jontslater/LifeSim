export default function Narrative({ text }) {
  if (!text) return null;
  return (
    <section className="narrative" aria-live="polite">
      <p>{text}</p>
    </section>
  );
}
