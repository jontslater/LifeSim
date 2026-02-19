export default function CharacterCreation({ game, onSubmit, loading, error }) {
  const parents = game?.parents || {};
  const lastName = parents.lastName || 'Smith';

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = e.target;
    const character = {
      firstName: form.firstName?.value?.trim(),
      race: form.race?.value,
      hairColor: form.hairColor?.value,
      eyeColor: form.eyeColor?.value,
      gender: form.gender?.value,
    };
    if (character.firstName && character.race && character.hairColor && character.eyeColor && character.gender) {
      onSubmit(character);
    }
  };

  return (
    <section className="character-creation">
      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Your parents</h2>
      <div className="parents-info">
        <p><strong>{parents.motherName} {lastName}</strong> – {parents.motherJob}</p>
        <p><strong>{parents.fatherName} {lastName}</strong> – {parents.fatherJob}</p>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Location: {parents.location}</p>
        <p style={{ marginTop: '0.5rem' }}>Your last name: <strong>{lastName}</strong></p>
      </div>

      <h2 style={{ fontSize: '1.1rem', marginTop: '1rem', marginBottom: '0.5rem' }}>Create your character</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit} className="character-form">
        <label>
          First name
          <input name="firstName" type="text" required placeholder="e.g. Alex" maxLength={30} />
        </label>
        <label>
          Gender
          <select name="gender" required>
            <option value="">Select</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="non-binary">Non-binary</option>
          </select>
        </label>
        <label>
          Race / Ethnicity
          <select name="race" required>
            <option value="">Select</option>
            <option value="White">White</option>
            <option value="Black">Black</option>
            <option value="Hispanic">Hispanic</option>
            <option value="Asian">Asian</option>
            <option value="Middle Eastern">Middle Eastern</option>
            <option value="Mixed">Mixed</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label>
          Hair color
          <select name="hairColor" required>
            <option value="">Select</option>
            <option value="black">Black</option>
            <option value="brown">Brown</option>
            <option value="blonde">Blonde</option>
            <option value="red">Red</option>
            <option value="auburn">Auburn</option>
            <option value="gray">Gray</option>
            <option value="white">White</option>
          </select>
        </label>
        <label>
          Eye color
          <select name="eyeColor" required>
            <option value="">Select</option>
            <option value="brown">Brown</option>
            <option value="blue">Blue</option>
            <option value="green">Green</option>
            <option value="hazel">Hazel</option>
            <option value="gray">Gray</option>
            <option value="amber">Amber</option>
          </select>
        </label>
        <button type="submit" className="new-life-btn" disabled={loading}>
          {loading ? 'Starting life…' : 'Begin life'}
        </button>
      </form>
    </section>
  );
}
