function choiceLabel(c) {
  if (typeof c === 'string') return c;
  if (c && typeof c === 'object' && (c.text ?? c.label ?? c.choice)) return c.text ?? c.label ?? c.choice;
  return 'Continue';
}

export default function Choices({ choices, onChoose, disabled }) {
  if (!choices?.length) return null;
  return (
    <section className="choices" aria-label="Choices">
      {choices.map((c, i) => (
        <button
          key={i}
          type="button"
          className="choice-btn"
          onClick={() => onChoose(i)}
          disabled={disabled}
        >
          {choiceLabel(c)}
        </button>
      ))}
    </section>
  );
}
