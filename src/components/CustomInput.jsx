export default function CustomInput({ value, onChange, onSubmit, disabled }) {
  return (
    <section className="custom-section" aria-label="Custom action (Pro)">
      <label htmlFor="custom-input" style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
        Custom action (type anything)
      </label>
      <input
        id="custom-input"
        type="text"
        placeholder="e.g. Try to become a vampire"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
      />
      <button
        type="button"
        className="choice-btn"
        onClick={onSubmit}
        disabled={disabled || !value.trim()}
      >
        Do it
      </button>
    </section>
  );
}
