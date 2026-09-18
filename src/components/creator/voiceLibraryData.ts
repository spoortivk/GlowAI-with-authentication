import { VoiceOption } from '../../types';

export const HUMAN_VOICES: VoiceOption[] = [
  {
    id: 'voice-natural-male',
    name: 'Natural Male Narrator',
    category: 'human',
    characterType: 'Narrator',
    genderOrStyle: 'Male / Warm & Clear',
    mood: 'Engaging, friendly, articulate',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Crisp, natural, and inviting male narration with smooth cadence and realistic breathing pauses.',
    sampleLine: 'Welcome to today’s wild adventure! Keep your eyes on the screen, because this gets chaotic fast.',
    elevenLabsVoiceId: 'pNInz6obpgDQGcFmaJgB', // Adam
    webSpeechPitch: 1.0,
    webSpeechRate: 1.0
  },
  {
    id: 'voice-natural-female',
    name: 'Natural Female Narrator',
    category: 'human',
    characterType: 'Narrator',
    genderOrStyle: 'Female / Warm & Expressive',
    mood: 'Bright, welcoming, relatable',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Warm, charming female voice with authentic conversational rhythm and natural inflection.',
    sampleLine: 'Here is something you definitely do not see every day. Watch closely right now!',
    elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL', // Bella
    webSpeechPitch: 1.1,
    webSpeechRate: 1.0
  },
  {
    id: 'voice-young-energetic',
    name: 'Young Energetic Voice',
    category: 'human',
    characterType: 'High-Paced Narrator',
    genderOrStyle: 'Youthful / Dynamic',
    mood: 'Excited, punchy, upbeat',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'Fast-paced, vibrant voice perfect for quick YouTube Shorts hooks and high-retention storytelling.',
    sampleLine: 'Bro! You will NOT believe what happened next! Check this out!',
    elevenLabsVoiceId: 'ErXwobaYiN019PkySvjV', // Antoni
    webSpeechPitch: 1.2,
    webSpeechRate: 1.15
  },
  {
    id: 'voice-young-playful',
    name: 'Young Playful Voice',
    category: 'human',
    characterType: 'Playful Storyteller',
    genderOrStyle: 'Youthful / Cheerful',
    mood: 'Cheeky, spirited, fun',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'Playful, bouncy voice with expressive giggles, mock disbelief, and infectious good energy.',
    sampleLine: 'Wait... wait, did he really just do that? Oh no, he totally did!',
    elevenLabsVoiceId: 'MF3mGyEYCl7XYWbV9V6O', // Elli
    webSpeechPitch: 1.3,
    webSpeechRate: 1.1
  },
  {
    id: 'voice-comedy-narrator',
    name: 'Comedy Narrator',
    category: 'human',
    characterType: 'Deadpan / Sarcastic Comedy',
    genderOrStyle: 'Comedic Timing / Sarcastic',
    mood: 'Ironic, teasing, hilarious',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'Expert comedic delivery that pauses right before the punchline and emphasizes visual absurdity.',
    sampleLine: 'The plan was flawless. The execution... was an absolute, undisputed dumpster fire.',
    elevenLabsVoiceId: 'TX3LPaxmHKxFdv7VOQHJ', // Liam
    webSpeechPitch: 0.95,
    webSpeechRate: 1.05
  },
  {
    id: 'voice-cinematic-narrator',
    name: 'Cinematic Narrator',
    category: 'human',
    characterType: 'Movie Trailer Voice',
    genderOrStyle: 'Deep Baritone / Epic',
    mood: 'Grave, epic, mock-serious',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Deep, resonant movie trailer tone used ironically over ridiculous animal comedy.',
    sampleLine: 'In a world of guarded pepperoni... one feline dared to cross the line of destiny.',
    elevenLabsVoiceId: 'VR6AewLTigWG4xSOukaG', // Arnold
    webSpeechPitch: 0.75,
    webSpeechRate: 0.9
  },
  {
    id: 'voice-dramatic-storyteller',
    name: 'Dramatic Storyteller',
    category: 'human',
    characterType: 'Suspenseful Narrator',
    genderOrStyle: 'Theatrical / Intense',
    mood: 'Suspenseful, theatrical, building tension',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Theatrical pacing that builds unbearable suspense before erupting into harmless slapstick.',
    sampleLine: 'The stakes were unimaginable. Every second counted. And then... catastrophe struck.',
    elevenLabsVoiceId: 'onwK4e9ZLuTAKqWW03F9', // Daniel
    webSpeechPitch: 0.85,
    webSpeechRate: 0.95
  },
  {
    id: 'voice-calm-storyteller',
    name: 'Calm Storyteller',
    category: 'human',
    characterType: 'Documentary Narrator',
    genderOrStyle: 'Relaxed / Nature Doc Style',
    mood: 'Peaceful, observant, soothing',
    energyLevel: 'Low',
    language: 'English (US)',
    description: 'David Attenborough style serene narration observing animal antics with scholarly amusement.',
    sampleLine: 'Notice the predator’s stealthy approach... completely unaware that he is standing on a squeaky toy.',
    elevenLabsVoiceId: 'ZQe5CZPfIWxPeriod1', // George
    webSpeechPitch: 0.9,
    webSpeechRate: 0.95
  }
];

export const CHARACTER_VOICES: VoiceOption[] = [
  {
    id: 'voice-funny-cat',
    name: 'Funny Cat',
    category: 'character',
    characterType: 'Animal Character',
    genderOrStyle: 'Sly, cheeky feline',
    mood: 'Mischievous, smug, stealthy',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'High-pitched, mischievous cartoon cat voice that delivers sassy one-liners with mock innocence.',
    sampleLine: 'I have never seen this pizza before in my entire nine lives. Meow.',
    elevenLabsVoiceId: 'jBpfuIE2acCO8z3wKNLl', // Gigi
    webSpeechPitch: 1.45,
    webSpeechRate: 1.1,
    animalSoundCue: 'Suspicious sneering meow and purr'
  },
  {
    id: 'voice-funny-dog',
    name: 'Funny Dog',
    category: 'character',
    characterType: 'Animal Character',
    genderOrStyle: 'Goofy, bewildered canine',
    mood: 'Shocked, friendly, overdramatic',
    energyLevel: 'Extremely High',
    language: 'English (US)',
    description: 'Over-enthusiastic, dramatic golden retriever style voice that reacts with comedic shock.',
    sampleLine: 'My pizza! Who took my pizza?! Was it the mailman?! Woof!',
    elevenLabsVoiceId: 'yoZ06aMxZJJ28mfd3POQ', // Sam
    webSpeechPitch: 0.9,
    webSpeechRate: 1.15,
    animalSoundCue: 'Comedic shocked bark and panting'
  },
  {
    id: 'voice-cute-mouse',
    name: 'Cute Mouse',
    category: 'character',
    characterType: 'Tiny Animal',
    genderOrStyle: 'Ultra high-pitched squeak',
    mood: 'Hyperactive, clever, jittery',
    energyLevel: 'Extremely High',
    language: 'English (US)',
    description: 'Tiny, rapid-fire squeaky voice full of clever banter and lightning-speed escapes.',
    sampleLine: 'Too slow, big guy! That crust is mine! Squeak squeak!',
    elevenLabsVoiceId: 'AZnzlk1XvdvUeBnXmlld', // Domi
    webSpeechPitch: 1.8,
    webSpeechRate: 1.3,
    animalSoundCue: 'Rapid high-pitch mouse squeaks'
  },
  {
    id: 'voice-silly-frog',
    name: 'Silly Frog',
    category: 'character',
    characterType: 'Swamp Animal',
    genderOrStyle: 'Goofy guttural croak',
    mood: 'Clueless, relaxed, eccentric',
    energyLevel: 'Low',
    language: 'English (US)',
    description: 'Deep, bubbly, slightly confused cartoon frog voice with sudden tongue-snapping comedic pauses.',
    sampleLine: 'Ribbit... did somebody order a large fly pizza with extra pond scum?',
    elevenLabsVoiceId: 'N2lVS1w4EtoT3dr4eOWO', // Callum
    webSpeechPitch: 0.65,
    webSpeechRate: 0.85,
    animalSoundCue: 'Low comedic frog ribbit croak'
  },
  {
    id: 'voice-brave-lion',
    name: 'Brave Lion',
    category: 'character',
    characterType: 'Majestic Beast',
    genderOrStyle: 'Booming regal roar',
    mood: 'Proud, noble, easily startled',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'Boastful, regal lion voice that tries to sound terrifying but gets humbled by tiny harmless things.',
    sampleLine: 'I am the undisputed King of the Jungle! Wait, is that a cucumber?! ROAAAR!',
    elevenLabsVoiceId: 'SOYHLrjzK2X1ezoPC6cr', // Harry
    webSpeechPitch: 0.8,
    webSpeechRate: 0.95,
    animalSoundCue: 'Dramatically booming lion roar turning into a squeak'
  },
  {
    id: 'voice-funny-bear',
    name: 'Funny Bear',
    category: 'character',
    characterType: 'Big Furry Friend',
    genderOrStyle: 'Sleepy, clumsy giant',
    mood: 'Hungry, slow-witted, lovable',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Deep, muffled, food-obsessed bear voice who is always trying to eat snacks discreetly.',
    sampleLine: 'I was just inspecting the cheese for safety reasons... very thorough inspections.',
    elevenLabsVoiceId: 'pqHfZKP75CvOlQylNhV4', // Bill
    webSpeechPitch: 0.7,
    webSpeechRate: 0.9,
    animalSoundCue: 'Comedic tummy rumble and bear grunt'
  },
  {
    id: 'voice-cartoon-villain',
    name: 'Cartoon Villain',
    category: 'character',
    characterType: 'Comedic Antagonist',
    genderOrStyle: 'Snickering mastermind',
    mood: 'Theatrical, evil laugh, vain',
    energyLevel: 'High',
    language: 'English (US)',
    description: 'Over-the-top cartoon villain with flamboyant theatrical cackles and instantly ruined plans.',
    sampleLine: 'Mwahahaha! Finally, the ultimate slice is in my clutches! Wait, why is it hot?! Ow!',
    elevenLabsVoiceId: 'ODq5zmih8GrVes37Dizd', // Patrick
    webSpeechPitch: 1.1,
    webSpeechRate: 1.05,
    animalSoundCue: 'Theatrical villain chuckle and evil cough'
  },
  {
    id: 'voice-friendly-robot',
    name: 'Friendly Robot',
    category: 'character',
    characterType: 'Sci-Fi Companion',
    genderOrStyle: 'Synthetic bleep-bloop',
    mood: 'Logical, overly polite, malfunctioning',
    energyLevel: 'Medium',
    language: 'English (US)',
    description: 'Rhythmic, quirky robot synthesizer voice that recalculates pizza theft probabilities in real time.',
    sampleLine: 'Warning: Pepperoni coordinates compromised. Recalculating emotional distress: 100 percent. Beep.',
    elevenLabsVoiceId: 'z9fAnlkpzviPz146aGWa', // Glinda
    webSpeechPitch: 1.25,
    webSpeechRate: 1.0,
    animalSoundCue: 'Quirky electronic chime and dial-up beep'
  }
];

export const ALL_VOICE_OPTIONS: VoiceOption[] = [...HUMAN_VOICES, ...CHARACTER_VOICES];

export function getVoiceById(id: string): VoiceOption | undefined {
  return ALL_VOICE_OPTIONS.find((v) => v.id === id);
}
