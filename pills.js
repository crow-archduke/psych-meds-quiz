// What each kind of medicine does to the player. `text` finishes the sentence "Possible side effect: ...".
// `short`: label while it lasts. `boxes`: for how many of the next boxes it lasts. Without it the effect is instant or lasts the whole game.
export const KINDS = {
  benzo: { name: 'Benzodiazepines', color: '#2f6bff', text: 'time may skip forwards or backwards.' },
  antidepressant: { name: 'Antidepressants', color: '#ffd500', text: 'everything looks a little brighter.' },
  antipsychotic: { name: 'Antipsychotics', short: 'Antipsychotic', color: '#8a3dff', text: 'strange figures fade away for a while.', boxes: 3 },
  dementia: { name: 'Dementia medicines', color: '#00ffb3', text: 'the white noise clears.' },
  stimulant: { name: 'Stimulants', short: 'Stimulant', color: '#ff7a00', text: 'perfectly sharp sight, but everything shakes.', boxes: 1 },
  focus: { name: 'Other ADHD medicines', short: 'ADHD medicine', color: '#ffb48a', text: 'slightly sharper sight for a while.', boxes: 3 },
  sleep: { name: 'Sleeping pills and sedatives', short: 'Sleeping pill', color: '#c3b1ff', text: 'heavy eyelids. Time passes more slowly.', boxes: 2 },
  mood: { name: 'Mood stabilisers', short: 'Mood stabiliser', color: '#5dff2e', text: 'steadier sight. Your next time skip is cancelled.', boxes: 3 },
  calm: { name: 'Other anxiety medicines', short: 'Anxiety medicine', color: '#00d5ff', text: 'steadier hands and a quieter picture.', boxes: 3 },
  alcohol: { name: 'Alcohol dependence medicines', short: 'Alcohol medicine', color: '#ff3df2', text: 'your next mistake hits twice as hard.' },
  opioid: { name: 'Opioid dependence medicines', short: 'Opioid medicine', color: '#d99100', text: 'a warm glow. Time passes more slowly.', boxes: 2 },
  delirium: { name: 'Biperiden', short: 'Biperiden', color: '#aab0b8', text: 'you may see people who are not there.', boxes: 3 },
};

const BENZOS = ['alprazolam', 'bromazepam', 'chlordiazepoxide', 'diazepam', 'clobazam', 'clonazepam'];
const TYPES = {
  'antidepressant': 'antidepressant', 'antipsychotic': 'antipsychotic', 'dementia medicine': 'dementia',
  'ADHD stimulant': 'stimulant', 'wakefulness medicine': 'stimulant', 'ADHD medicine': 'focus',
  'sleeping medicine': 'sleep', 'sedative': 'sleep',
  'mood stabiliser': 'mood', 'mood stabiliser / anti-epileptic': 'mood',
  'anxiolytic': 'calm', 'anxiolytic / anti-epileptic': 'calm',
  'alcohol dependence treatment': 'alcohol', 'opioid dependence treatment': 'opioid', 'movement side-effect treatment': 'delirium',
};
export const kindOf = med => BENZOS.includes(med.ingredient) ? 'benzo' : TYPES[med.type];
