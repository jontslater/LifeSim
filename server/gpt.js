import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const LOG_TOKEN_USAGE = process.env.LOG_TOKEN_USAGE === '1';

const STAT_KEYS = ['health', 'happiness', 'smarts', 'looks'];
const clamp = (v, min = 0, max = 100) => Math.min(max, Math.max(min, v));

const SYSTEM_PROMPT = `Life sim: one player character. Narrative and choices from their perspective only.

RULES:
- Protagonist = player. No shifting to NPCs. Write "You..." or use character name.
- AGE: Match content to age. Age 6+: no baby/toddler (no mobiles, cribs, babbling). Use school, friends, hobbies, sports. Age 13+: teen/adult.
- choices: exactly 4 actions the player can take. Under 10 words each. Age-appropriate.
- narrative: 2-4 sentences, vivid, fits player age. Turn = day or notable period. Adults: can include work + evening in one.
- statChanges: health, happiness, smarts, looks as -25 to +25. moneyChange: integer.
- LIFE EVENTS: When age/context fit: relationships, milestones, careers, education, assets, pets, health, prison, emigration.
- PERIODIC PROMPT in user: offer 1-2 choices that shape year/life (goals, big decisions). Keep 4 choices varied.
- EXPANSION GATING: Supernatural/sci-fi/royal/apocalypse/time/crime/fantasy only when user says "EXPANSIONS ENABLED" and lists theme. No expansions: no expansion-themed choices; no supernaturalUpdates etc. Vague hints OK; resolve as normal life only.
- DEATH: Return isDead: true, deathReason when they die (accident, illness, old age, health/happiness 0).
UPDATES (include when relevant): relationshipUpdates, jobUpdates, educationUpdates, assetUpdates, healthConditionUpdates, prisonUpdates, locationUpdate, inheritanceUpdate { from, amount }.
PROFILE: interests (building, design, science, music, art, sports, reading, nature, cooking, travel, social…), traits (curious, creative, bold, social, ambitious…). Return interestUpdates/traitUpdates with lowercase tags. goalSuggestion, lifeChapterSummary optional.
Output ONLY valid JSON. No markdown.`;

const BIRTH_SYSTEM = `You generate birth scenarios for a life sim. The narrative is from the BABY's perspective - what the baby experiences (sights, sounds, sensations). Parents and setting are context only.

CRITICAL: Do NOT give the baby a name. The player will choose their name later. Use only "you" or "the baby" - never "baby [Name]" or any first name.
Output ONLY valid JSON.
Required: narrative (2-3 sentences from the baby's experience - "You are born...", "You feel...", "You hear..."), parents (object with motherName, fatherName, lastName, motherJob, fatherJob, location).
Focus on the baby's first moments, not the parents' actions.`;

const SURNAMES = [
  'Anderson', 'Bennett', 'Brooks', 'Campbell', 'Chen', 'Clark', 'Collins', 'Davis', 'Diaz', 'Edwards',
  'Fernandez', 'Foster', 'Garcia', 'Gonzalez', 'Gray', 'Green', 'Hall', 'Harris', 'Hayes', 'Hernandez',
  'Hill', 'Howard', 'Jackson', 'James', 'Johnson', 'Jones', 'Kim', 'King', 'Lee', 'Lewis',
  'Lopez', 'Martin', 'Martinez', 'Miller', 'Mitchell', 'Moore', 'Morgan', 'Murphy', 'Nguyen', 'Parker',
  'Patel', 'Perez', 'Peterson', 'Phillips', 'Powell', 'Price', 'Ramirez', 'Reed', 'Reyes', 'Reynolds',
  'Richardson', 'Rivera', 'Roberts', 'Robinson', 'Rodriguez', 'Rogers', 'Ross', 'Russell', 'Sanchez', 'Sanders',
  'Scott', 'Simmons', 'Smith', 'Stewart', 'Sullivan', 'Taylor', 'Thomas', 'Thompson', 'Torres', 'Turner',
  'Walker', 'Ward', 'Washington', 'Watson', 'White', 'Williams', 'Wilson', 'Wood', 'Wright', 'Young',
];

const BIRTH_LOCATIONS = [
  'Austin, Texas', 'Barcelona, Spain', 'Berlin, Germany', 'Brisbane, Australia', 'Cairo, Egypt',
  'Cape Town, South Africa', 'Dublin, Ireland', 'Edinburgh, Scotland', 'Helsinki, Finland', 'Istanbul, Turkey',
  'Lisbon, Portugal', 'Mexico City, Mexico', 'Montreal, Canada', 'Mumbai, India', 'Nairobi, Kenya',
  'New Orleans, USA', 'Oslo, Norway', 'Rio de Janeiro, Brazil', 'Seoul, South Korea', 'Stockholm, Sweden',
  'Sydney, Australia', 'Toronto, Canada', 'Vienna, Austria', 'Warsaw, Poland', 'Auckland, New Zealand',
  'Athens, Greece', 'Birmingham, England', 'Bogotá, Colombia', 'Buenos Aires, Argentina', 'Chicago, USA',
  'Copenhagen, Denmark', 'Lagos, Nigeria', 'Manila, Philippines', 'Moscow, Russia', 'Paris, France',
  'Rome, Italy', 'Amsterdam, Netherlands', 'Belgrade, Serbia', 'Reykjavik, Iceland',
];

function randomSurname() {
  return SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
}

function randomBirthLocation() {
  return BIRTH_LOCATIONS[Math.floor(Math.random() * BIRTH_LOCATIONS.length)];
}

function getSeason(turnsThisYear) {
  const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'];
  return SEASONS[Math.floor((turnsThisYear ?? 0) / 2) % 4];
}

function logTokenUsage(usage, label = 'turn') {
  if (!LOG_TOKEN_USAGE || !usage) return;
  const u = usage;
  const inCost = ((u.prompt_tokens || 0) / 1e6) * 0.5;
  const outCost = ((u.completion_tokens || 0) / 1e6) * 1.5;
  console.log(`[tokens] ${label} in=${u.prompt_tokens} out=${u.completion_tokens} total=${u.total_tokens} est.$${(inCost + outCost).toFixed(4)}`);
}

function stateSummary(game) {
  const s = game.stats || {};
  const parts = [
    `Age: ${game.age} (${game.age === 0 ? 'newborn baby' : game.age < 3 ? 'toddler' : game.age < 13 ? 'child' : game.age < 18 ? 'teen' : 'adult'})`,
    `Money: $${game.money ?? 0}`,
    `Stats: health ${s.health ?? 0}, happiness ${s.happiness ?? 0}, smarts ${s.smarts ?? 0}, looks ${s.looks ?? 0}`,
  ];
  if (game.character?.firstName) parts.push(`Name: ${game.character.firstName} ${game.character.lastName || ''}`);
  if (game.character?.gender) parts.push(`Gender: ${game.character.gender}`);
  if (game.character?.race) parts.push(`Race: ${game.character.race}`);
  if (game.parents?.location) parts.push(`Location: ${game.parents.location}`);
  if (game.parents?.motherName) parts.push(`Mother: ${game.parents.motherName} ${game.parents.lastName || ''}`);
  if (game.parents?.fatherName) parts.push(`Father: ${game.parents.fatherName} ${game.parents.lastName || ''}`);
  const season = getSeason(game.turnsThisYear);
  if (season) parts.push(`Current season: ${season}`);
  if (game.job) parts.push(`Job: ${game.job} (salary $${game.salary ?? 0})`);
  if (game.education) parts.push(`Education: ${game.education}`);
  if (game.spouse) parts.push(`Spouse: ${game.spouse}`);
  if (game.pets?.length) parts.push(`Pets: ${game.pets.map((p) => (typeof p === 'object' ? p.name : p)).join(', ')}`);
  if (game.healthConditions?.length) parts.push(`Conditions: ${game.healthConditions.join(', ')}`);
  if (game.inPrison) parts.push(`In prison: ${game.prisonYearsLeft} years left`);
  if (game.children?.length) parts.push(`Children: ${game.children.join(', ')}`);
  if (game.friends?.length) parts.push(`Friends: ${game.friends.join(', ')}`);
  if (game.situationSummary) parts.push(`Situation: ${game.situationSummary}`);
  if (game.recentEvents?.length) parts.push(`Recent: ${game.recentEvents.slice(-3).join('; ')}`);
  if (game.interests?.length) parts.push(`Interests: ${game.interests.join(', ')}`);
  if (game.traits?.length) parts.push(`Traits: ${game.traits.join(', ')}`);
  if (game.currentGoal) parts.push(`Goal: ${String(game.currentGoal).slice(0, 80)}`);
  if (game.lifeChapterSummary) parts.push(`Chapter: ${String(game.lifeChapterSummary).slice(0, 100)}`);
  const expansions = game.expansions || [];
  if (expansions.includes('supernatural')) {
    if (game.supernaturalType) parts.push(`Supernatural: ${game.supernaturalType}`);
    if (game.supernaturalHunter) parts.push('Job can be supernatural hunter');
  }
  if (expansions.includes('superhero') && (game.superStatus || game.superOrigin)) {
    parts.push(`Super: ${game.superStatus || 'none'}${game.superOrigin ? ` (origin: ${game.superOrigin})` : ''}`);
  }
  if (expansions.includes('space')) parts.push(`Era: ${game.era || 'modern'}${game.spaceRole ? `, role: ${game.spaceRole}` : ''}`);
  if (expansions.includes('royalty') && (game.title || game.kingdom)) parts.push(`Royalty: ${game.title || 'commoner'}${game.kingdom ? ` in ${game.kingdom}` : ''}`);
  if (expansions.includes('apocalypse') && (game.apocalypsePhase || game.survivorRole)) parts.push(`Apocalypse: ${game.apocalypsePhase || '—'}${game.survivorRole ? `, ${game.survivorRole}` : ''}`);
  if (expansions.includes('timetravel') && (game.currentEra || game.timelineId)) parts.push(`Time: ${game.currentEra || '—'}${game.timelineId ? ` (${game.timelineId})` : ''}`);
  if (expansions.includes('crime') && (game.crimeTier || game.territory)) parts.push(`Crime: ${game.crimeTier || '—'}${game.territory ? `, ${game.territory}` : ''}`);
  if (expansions.includes('fantasy') && (game.magicType || (game.quests?.length))) parts.push(`Fantasy: ${game.magicType || '—'}${game.quests?.length ? `, quests: ${game.quests.length}` : ''}`);
  return parts.join('. ');
}

const EXPANSION_PROMPT_BLOCKS = {
  supernatural: `SUPERNATURAL: Character can be or become vampire, werewolf, ghost, or witch (via bite, curse, death for ghost, etc.). Or be a supernatural hunter. Jobs: supernatural hunter, exorcist. When transforming or changing hunter status, return supernaturalUpdates: { supernaturalType?: "vampire"|"werewolf"|"ghost"|"witch", supernaturalHunter?: boolean }.`,
  superhero: `SUPERHERO: Character can become hero, villain, or vigilante via freak accident, experiment, or drug. World may include other supers. Return superheroUpdates: { superStatus?: "hero"|"villain"|"vigilante", superOrigin?: "accident"|"experiment"|"drug"|"inherited" } when relevant.`,
  space: `SPACE: World can be spacefaring; character can be colonist, astronaut, diplomat. Return spaceUpdates: { era?: "modern"|"space", spaceRole?: "colonist"|"astronaut"|"diplomat" } when relevant.`,
  royalty: `ROYALTY: Character can rise through nobility to knight, noble, monarch. Return royaltyUpdates: { title?: "commoner"|"knight"|"noble"|"monarch", kingdom?: string } when relevant.`,
  apocalypse: `APOCALYPSE: Outbreak, survival, or rebuilding phase. Return apocalypseUpdates: { apocalypsePhase?: "outbreak"|"survival"|"rebuilding", survivorRole?: string } when relevant.`,
  timetravel: `TIME TRAVEL: Character can jump eras or timelines. Return timetravelUpdates: { currentEra?: string, timelineId?: string } when relevant.`,
  crime: `CRIME EMPIRE: Character can rise from street to crew, boss, or empire. Return crimeUpdates: { crimeTier?: "street"|"crew"|"boss"|"empire", territory?: string } when relevant.`,
  fantasy: `FANTASY: Character can be mage, dragon, fae, warrior in a mythical world. Return fantasyUpdates: { magicType?: "mage"|"dragon"|"fae"|"warrior", quests?: string[] } when relevant.`,
};

function getExpansionPromptText(game) {
  const expansions = game.expansions || [];
  if (expansions.length === 0) return '';
  return 'EXPANSIONS ENABLED: ' + expansions.map((id) => EXPANSION_PROMPT_BLOCKS[id]).filter(Boolean).join(' ');
}

function ageContext(age) {
  if (age <= 2) return 'baby/toddler: crawling, first words, feeding, naps';
  if (age <= 5) return 'preschooler: toys, preschool, learning basics, playdates';
  if (age <= 12) return 'child: school, friends, hobbies, sports, homework—NOT baby toys or mobiles';
  if (age <= 17) return 'teen: high school, social life, dating, part-time jobs';
  return 'adult: career, relationships, bills, independence';
}

const LIFE_STAGE_AGES = [5, 13, 18, 21, 30, 40, 50, 65];

function periodicChoiceGuidance(game) {
  const age = Number(game.age) || 0;
  const turnsThisYear = Number(game.turnsThisYear) || 0;
  const interests = game.interests || [];
  const traits = game.traits || [];
  const parts = [];
  if (turnsThisYear === 0 && age > 0) {
    parts.push(`This is the start of a new year of life (just turned ${age}). Include at least one or two choices that could shape the character's year or life direction (e.g. goals, commitments, a big decision, or a change they're considering).`);
  }
  if (LIFE_STAGE_AGES.includes(age)) {
    parts.push(`This is a major life stage (age ${age}). Include at least one consequential choice that could define this period (e.g. education path, career move, relationship, lifestyle change, or major commitment).`);
  }
  if (interests.length > 0 || traits.length > 0) {
    const profileNudge = [];
    if (interests.length) profileNudge.push(`interests: ${interests.join(', ')}`);
    if (traits.length) profileNudge.push(`traits: ${traits.join(', ')}`);
    parts.push(`Profile-aware: ${profileNudge.join('; ')}. Offer at least one choice that aligns with their interests or personality when age-appropriate (e.g. building → design project, science → experiment, social → event).`);
  }
  return parts.length ? parts.join(' ') : '';
}

export async function generateBirth() {
  const lastName = randomSurname();
  const location = randomBirthLocation();
  const userPrompt = `Generate a birth scenario. Use these exact details:
- Family last name: ${lastName}
- Birth location: ${location}
Include parents' first names and jobs that fit this location. The narrative should describe the birth from the baby's perspective (You are born..., You feel...). Parents are context.
IMPORTANT: Do NOT name the baby. The player chooses the name later. Use only "you" in the narrative. Never write "baby [Name]" or any first name. Make it vivid. Output JSON only.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: BIRTH_SYSTEM },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.9,
    max_tokens: 512,
  });

  logTokenUsage(completion.usage, 'birth');
  const text = completion.choices[0]?.message?.content?.trim() || '{}';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  let parsed = {};
  if (jsonMatch) {
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch (_) {}
  }
  const parents = parsed.parents && typeof parsed.parents === 'object'
    ? {
        motherName: String(parsed.parents.motherName || 'Unknown'),
        fatherName: String(parsed.parents.fatherName || 'Unknown'),
        lastName,
        motherJob: String(parsed.parents.motherJob || 'Unknown'),
        fatherJob: String(parsed.parents.fatherJob || 'Unknown'),
        location,
      }
    : { motherName: 'Unknown', fatherName: 'Unknown', lastName, motherJob: 'Unknown', fatherJob: 'Unknown', location };

  return {
    narrative: typeof parsed.narrative === 'string' ? parsed.narrative : 'You are born into the world.',
    parents,
  };
}

export async function generateCharacterStart(game) {
  const char = game.character || {};
  const parents = game.parents || {};
  const userPrompt = `A baby was just born. Age: 0. Character: ${char.firstName} ${char.lastName || parents.lastName}, ${char.gender}, ${char.race}, ${char.hairColor} hair, ${char.eyeColor} eyes.
Parents (context only): ${parents.motherName} (${parents.motherJob}) and ${parents.fatherName} (${parents.fatherJob}). Location: ${parents.location}.

Write from the baby's perspective. Narrative: what does ${char.firstName} experience in their first moments? (You feel..., You hear..., You sense...). Others may be present but the focus is on the baby's experience.
Choices: exactly 4 things the BABY can do next (e.g. "Fall asleep", "Cry for attention", "Grasp a finger", "Look around"). Each choice is an action the baby takes. Output JSON only.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.8,
    max_tokens: 600,
  });
  logTokenUsage(completion.usage, 'character');
  const text = completion.choices[0]?.message?.content?.trim() || '{}';
  return parseResponse(text);
}

export async function generateTurn(game, chosenChoiceText) {
  const age = game.age ?? 0;
  const userPrompt = `State: ${stateSummary(game)}

The player is ${age} years old. Age-appropriate context: ${ageContext(age)}. Narrative and choices MUST reflect what a ${age}-year-old would actually experience and do.
${age >= 6 ? 'IMPORTANT: This character is NOT a baby. Do NOT use: mobiles, crib toys, rattles, babbling, grasping toys, "giggle at mobile". Use school, friends, homework, hobbies, or sports instead.' : ''}
Current season: ${getSeason(game.turnsThisYear)}. Use seasonal flavor when natural (e.g. "cold winter morning", "warm summer evening").
${periodicChoiceGuidance(game) ? `PERIODIC PROMPT: ${periodicChoiceGuidance(game)}` : ''}
${getExpansionPromptText(game)}
${!(game.expansions || []).length ? 'This game has NO paid expansions. All 4 choices and the narrative must stay in the normal world—no vampires, superpowers, aliens, royalty, apocalypse, time travel, crime empires, or fantasy magic. Do not return supernaturalUpdates, superheroUpdates, or any other expansion *Updates.' : ''}

The player character chose: "${chosenChoiceText}"

Narrative: Describe what happens to the PLAYER. Write from their perspective (You...). Be specific and vivid. The situation and outcome must fit a ${age}-year-old. When age-appropriate (e.g. adult with job), include both work/day and evening in one response. Include life events when they fit (relationships, loss, milestones, romance, etc.).
Choices: exactly 4 actions the PLAYER can do next. Each choice must be something a ${age}-year-old would realistically do—no baby activities if age 6+. Include options that could lead to life events when age-appropriate.
Include jobUpdates, educationUpdates, relationshipUpdates, assetUpdates, healthConditionUpdates, prisonUpdates, locationUpdate when relevant. If the player dies, set isDead: true and deathReason. Output JSON only.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.8,
    max_tokens: 800,
  });
  logTokenUsage(completion.usage, 'turn');
  const text = completion.choices[0]?.message?.content?.trim() || '{}';
  return parseResponse(text);
}

export async function generateCustom(game, customText) {
  const age = game.age ?? 0;
  const userPrompt = `State: ${stateSummary(game)}

The player is ${age} years old. Age-appropriate context: ${ageContext(age)}. Narrative and choices MUST reflect what a ${age}-year-old would actually experience and do.
${age >= 6 ? 'IMPORTANT: This character is NOT a baby. Do NOT use: mobiles, crib toys, rattles, babbling, grasping toys. Use school, friends, homework, hobbies, or sports instead.' : ''}
Current season: ${getSeason(game.turnsThisYear)}. Use seasonal flavor when natural (e.g. "cold winter morning", "warm summer evening").
${periodicChoiceGuidance(game) ? `PERIODIC PROMPT: ${periodicChoiceGuidance(game)}` : ''}
${getExpansionPromptText(game)}
${!(game.expansions || []).length ? 'This game has NO paid expansions. Resolve the player\'s request in the normal world only. If they asked for something expansion-themed (vampires, superpowers, etc.), have them try something mundane that fits (e.g. a book, a movie, a rumor) and give a normal outcome. Do not return any supernaturalUpdates, superheroUpdates, spaceUpdates, royaltyUpdates, apocalypseUpdates, timetravelUpdates, crimeUpdates, or fantasyUpdates.' : ''}

The player wants to: "${customText}"

Narrative: Describe what happens from the PLAYER's perspective (You...). Be specific and vivid. The situation must fit a ${age}-year-old. When age-appropriate (e.g. adult with job), include both work/day and evening in one response. Life events (marriage, death, birth, romance, etc.) may occur when age-appropriate.
If the player asks to become more/less of something (e.g. "try to be more confident", "be more outgoing"), return traitUpdates to reflect it. Use interestUpdates when their request clearly aligns with a new interest.
Choices: exactly 4 actions the PLAYER can do next. Each choice must be something a ${age}-year-old would realistically do—no baby activities if age 6+. Include jobUpdates, educationUpdates, relationshipUpdates, etc. when relevant. If the player dies, set isDead: true and deathReason. Output JSON only.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.8,
    max_tokens: 800,
  });
  logTokenUsage(completion.usage, 'custom');
  const text = completion.choices[0]?.message?.content?.trim() || '{}';
  return parseResponse(text);
}

function parseResponse(text) {
  let parsed;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch (_) {
      parsed = {};
    }
  } else {
    parsed = {};
  }

  const statChanges = parsed.statChanges && typeof parsed.statChanges === 'object' ? parsed.statChanges : {};
  const safeStatChanges = {};
  STAT_KEYS.forEach((k) => {
    if (typeof statChanges[k] === 'number') safeStatChanges[k] = clamp(statChanges[k], -50, 50);
  });

  const fallbackNarrative = 'The moment passes. Time moves forward.';
  const fallbackChoices = ['See what happens next', 'Try something new', 'Rest and reflect', 'Explore your options'];

  function choiceToString(c) {
    if (typeof c === 'string') return c.trim() || 'Continue';
    if (c && typeof c === 'object') {
      const s = c.text ?? c.label ?? c.choice ?? c.content ?? c.value;
      if (typeof s === 'string') return s.trim() || 'Continue';
    }
    return 'Continue';
  }

  const choices = Array.isArray(parsed.choices) && parsed.choices.length >= 4
    ? parsed.choices.slice(0, 4).map(choiceToString)
    : fallbackChoices;

  const relationshipUpdates = parsed.relationshipUpdates && typeof parsed.relationshipUpdates === 'object' ? parsed.relationshipUpdates : null;
  const jobUpdates = parsed.jobUpdates && typeof parsed.jobUpdates === 'object' ? parsed.jobUpdates : null;
  const educationUpdates = parsed.educationUpdates && typeof parsed.educationUpdates === 'object' ? parsed.educationUpdates : null;
  const assetUpdates = parsed.assetUpdates && typeof parsed.assetUpdates === 'object' ? parsed.assetUpdates : null;
  const healthConditionUpdates = parsed.healthConditionUpdates && typeof parsed.healthConditionUpdates === 'object' ? parsed.healthConditionUpdates : null;
  const prisonUpdates = parsed.prisonUpdates && typeof parsed.prisonUpdates === 'object' ? parsed.prisonUpdates : null;
  const locationUpdate = typeof parsed.locationUpdate === 'string' ? parsed.locationUpdate : null;
  const isDead = !!parsed.isDead;
  const deathReason = typeof parsed.deathReason === 'string' ? parsed.deathReason : null;
  const inheritanceUpdate = parsed.inheritanceUpdate && typeof parsed.inheritanceUpdate === 'object' && typeof parsed.inheritanceUpdate.amount === 'number'
    ? { from: String(parsed.inheritanceUpdate.from || 'Relative'), amount: Math.max(0, parsed.inheritanceUpdate.amount) }
    : null;

  const interestUpdates = parsed.interestUpdates && typeof parsed.interestUpdates === 'object'
    ? { add: Array.isArray(parsed.interestUpdates.add) ? parsed.interestUpdates.add.map(String).filter(Boolean) : [], remove: Array.isArray(parsed.interestUpdates.remove) ? parsed.interestUpdates.remove.map(String).filter(Boolean) : [] }
    : null;
  const traitUpdates = parsed.traitUpdates && typeof parsed.traitUpdates === 'object'
    ? { add: Array.isArray(parsed.traitUpdates.add) ? parsed.traitUpdates.add.map(String).filter(Boolean) : [], remove: Array.isArray(parsed.traitUpdates.remove) ? parsed.traitUpdates.remove.map(String).filter(Boolean) : [] }
    : null;

  const goalSuggestion = typeof parsed.goalSuggestion === 'string' && parsed.goalSuggestion.trim() ? parsed.goalSuggestion.trim().slice(0, 120) : null;
  const lifeChapterSummary = typeof parsed.lifeChapterSummary === 'string' && parsed.lifeChapterSummary.trim() ? parsed.lifeChapterSummary.trim().slice(0, 300) : null;

  const expansionUpdateKeys = ['supernatural', 'superhero', 'space', 'royalty', 'apocalypse', 'timetravel', 'crime', 'fantasy'];
  const expansionUpdates = {};
  for (const id of expansionUpdateKeys) {
    const key = id + 'Updates';
    if (parsed[key] && typeof parsed[key] === 'object') expansionUpdates[key] = parsed[key];
  }

  return {
    narrative: typeof parsed.narrative === 'string' && parsed.narrative.length > 10 ? parsed.narrative : fallbackNarrative,
    choices,
    statChanges: safeStatChanges,
    moneyChange: typeof parsed.moneyChange === 'number' ? parsed.moneyChange : 0,
    situationSummary: typeof parsed.situationSummary === 'string' ? parsed.situationSummary : null,
    relationshipUpdates,
    jobUpdates,
    educationUpdates,
    assetUpdates,
    healthConditionUpdates,
    prisonUpdates,
    locationUpdate,
    isDead,
    deathReason,
    inheritanceUpdate,
    interestUpdates,
    traitUpdates,
    goalSuggestion,
    lifeChapterSummary,
    ...expansionUpdates,
  };
}
