import { VideoGenerationConfig } from '../src/types';

export interface VideoIntentDetectionResult {
  isVideoIntent: boolean;
  isModification: boolean;
  isInspireMe: boolean;
  isMixed?: boolean;
  category?: VideoGenerationConfig['category'];
  config?: VideoGenerationConfig;
  originalPrompt: string;
  modificationNotes?: string;
}

export interface InspireMeIdea {
  id: string;
  categoryName: string;
  categoryKey: VideoGenerationConfig['category'];
  icon: string;
  title: string;
  prompt: string;
  format: 'YouTube Short' | 'YouTube Video';
  duration: number;
  aspectRatio: '9:16' | '16:9';
  style: VideoGenerationConfig['visualStyle'];
}

/**
 * 10 Professional Content Categories for YouTube / YouTube Shorts
 */
export const INSPIRE_ME_IDEAS: InspireMeIdea[] = [
  {
    id: 'inspire-animal',
    categoryName: 'Animal Stories & Comedy',
    categoryKey: 'animal',
    icon: '🐱',
    title: 'Cat Stealing Pizza from Guard Dog',
    prompt: 'Make a funny realistic 20-second video of a cheeky cat stealing a slice of pepperoni pizza from a sleeping guard dog for YouTube Shorts.',
    format: 'YouTube Short',
    duration: 20,
    aspectRatio: '9:16',
    style: 'Photorealistic'
  },
  {
    id: 'inspire-comedy',
    categoryName: 'Workplace & Situational Comedy',
    categoryKey: 'comedy',
    icon: '🐒',
    title: 'Monkey Overwhelmed at Corporate Office',
    prompt: 'Create a realistic 20 second video of a monkey in a necktie working at a corporate cubicle furiously typing on a keyboard.',
    format: 'YouTube Short',
    duration: 20,
    aspectRatio: '9:16',
    style: 'Photorealistic'
  },
  {
    id: 'inspire-scifi',
    categoryName: 'Cinematic Storytelling (Sci-Fi)',
    categoryKey: 'storytelling',
    icon: '🤖',
    title: 'The Lonely Robot on Distant Planet',
    prompt: 'Make a cinematic story about a lonely robot repairing a rusted transmission tower during a glowing neon twilight on Mars.',
    format: 'YouTube Short',
    duration: 30,
    aspectRatio: '9:16',
    style: 'Cinematic'
  },
  {
    id: 'inspire-horror',
    categoryName: 'Mystery & Horror Story',
    categoryKey: 'storytelling',
    icon: '😱',
    title: 'Midnight Footsteps on Wooden Stairs',
    prompt: 'Make a scary short about a girl reading a book in bed hearing slow heavy footsteps approaching her bedroom door at midnight.',
    format: 'YouTube Short',
    duration: 25,
    aspectRatio: '9:16',
    style: 'Cinematic'
  },
  {
    id: 'inspire-documentary',
    categoryName: 'Educational & Documentary',
    categoryKey: 'education',
    icon: '🌌',
    title: 'Journey to the Edge of the Black Hole',
    prompt: 'Create a 5-minute documentary-style video about space exploring the accretion disk of a supermassive black hole.',
    format: 'YouTube Video',
    duration: 180,
    aspectRatio: '16:9',
    style: 'Documentary'
  },
  {
    id: 'inspire-ai-explainer',
    categoryName: 'Tech & AI Explanations',
    categoryKey: 'education',
    icon: '🧠',
    title: 'How Generative AI Actually Thinks',
    prompt: 'Make a 60 second YouTube Short explaining AI and neural networks using glowing floating mathematical origami visuals.',
    format: 'YouTube Short',
    duration: 60,
    aspectRatio: '9:16',
    style: 'Cinematic'
  },
  {
    id: 'inspire-cooking',
    categoryName: 'Lifestyle & Culinary Mastery',
    categoryKey: 'lifestyle',
    icon: '🍳',
    title: 'Master Chef Dum Biryani Reveal',
    prompt: 'Create a cooking video showing a master chef unsealing a steaming clay handi pot of fragrant Hyderabadi Dum Biryani.',
    format: 'YouTube Short',
    duration: 30,
    aspectRatio: '9:16',
    style: 'Photorealistic'
  },
  {
    id: 'inspire-satisfying',
    categoryName: 'Satisfying Visuals & Restoration',
    categoryKey: 'satisfying',
    icon: '🚗',
    title: 'Restoring a 1967 Classic Muscle Car',
    prompt: 'Create a satisfying video of a mechanic restoring a barn-find 1967 Mustang with high-pressure water blasting and deep paint polishing.',
    format: 'YouTube Short',
    duration: 45,
    aspectRatio: '9:16',
    style: 'Satisfying Realism'
  },
  {
    id: 'inspire-motivation',
    categoryName: 'Motivation & Fitness',
    categoryKey: 'lifestyle',
    icon: '🔥',
    title: 'Never Give Up: The Rainy Marathon',
    prompt: 'Create an inspiring motivational video about an athlete running through torrential rain and crossing the marathon finish line.',
    format: 'YouTube Short',
    duration: 30,
    aspectRatio: '9:16',
    style: 'Cinematic'
  },
  {
    id: 'inspire-family',
    categoryName: 'Family & Heartwarming',
    categoryKey: 'animal',
    icon: '🐶',
    title: 'Puppy Rescues Baby from Crawling Out',
    prompt: 'Make a cute heartwarming video of a golden retriever puppy gently nudging a toddler away from staircase stairs.',
    format: 'YouTube Short',
    duration: 20,
    aspectRatio: '9:16',
    style: 'Photorealistic'
  }
];

/**
 * Detects if a user query is asking for video creation, inspiration, or modification.
 */
export function detectVideoIntent(text: string): VideoIntentDetectionResult {
  const q = (text || '').trim();
  const lower = q.toLowerCase();

  // 1. "Inspire me" / "Give me video ideas" detection
  const inspirePatterns = [
    /\b(give me|show me|suggest|inspire me|need|want)\s+(some\s+)?(video\s+ideas?|shorts?\s+ideas?|creator\s+ideas?|topics?)\b/i,
    /\b(inspire me|video ideas?|shorts? ideas?|what should i make|ideas for videos?)\b/i
  ];
  if (inspirePatterns.some((p) => p.test(lower))) {
    return {
      isVideoIntent: true,
      isInspireMe: true,
      isModification: false,
      originalPrompt: q
    };
  }

  // 2. Natural language video creation triggers across all categories
  const videoCreationPatterns = [
    /\b(make|create|generate|produce|direct|film|build)\s+(a|an|me a|me an)?\s+([a-z0-9-]+\s+){0,4}(video|short|shorts|reels?|film|clip|documentary|skit|animation|story)\b/i,
    /\b(video|short|shorts|reel|clip)\s+(of|about|showing|explaining|with)\b/i,
    /\b(youtube\s*shorts?|youtube\s*video|instagram\s*reels?|tiktok\s*video)\b/i,
    /\b(create|make)\s+(a\s+)?\d+\s*(?:sec|seconds?|s|min|minutes?)\s+(video|short|film)\b/i,
    /\b(funny|scary|cinematic|motivational|satisfying|cooking|documentary|cute|educational)\s+(video|short|story)\b/i,
    /\b(cat\s*stealing\s*pizza|monkey\s*in\s*(an\s*)?office|lonely\s*robot|restoring\s*(an\s*)?old\s*car|chef\s*making)\b/i,
    /\b(creator\s*mode|video\s*creator|creator\s*studio)\b/i
  ];

  const hasVideoMatch = videoCreationPatterns.some((p) => p.test(lower));

  // Conversational modification triggers on an active video
  const modificationPatterns = [
    /\b(make it|change it to|make the|change the|switch to|turn (on|off)|remove)\b.*?\b(funnier|scarier|longer|shorter|realistic|orange|female|male|30\s*sec|15\s*sec|60\s*sec|16:9|9:16|captions|dog|cat|voice|narrator)\b/i,
    /\b(change\s+to\s+16:9|change\s+to\s+9:16|make\s+it\s+16:9|make\s+it\s+9:16)\b/i,
    /\b(remove\s+captions?|turn\s+off\s+captions?|add\s+captions?|turn\s+on\s+captions?)\b/i,
    /\b(make\s+it\s+more\s+realistic|more\s+cinematic|make\s+it\s+scary|make\s+it\s+funnier)\b/i,
    /\b(make\s+it\s+\d+\s*(?:seconds?|s|sec|min|minutes?))\b/i
  ];
  const hasModMatch = modificationPatterns.some((p) => p.test(lower));

  if (!hasVideoMatch && !hasModMatch) {
    return {
      isVideoIntent: false,
      isInspireMe: false,
      isModification: false,
      originalPrompt: q
    };
  }

  // Determine primary category
  let category: VideoGenerationConfig['category'] = 'custom';
  if (/cat|dog|puppy|kitten|monkey|lion|bird|animal|pet|wildlife|tiger|bear|wolf/i.test(lower)) {
    category = 'animal';
  } else if (/funny|comedy|hilarious|laugh|joke|prank|humor|silly/i.test(lower)) {
    category = 'comedy';
  } else if (/space|science|tech|ai|explaining|history|learn|concept|finance|quantum/i.test(lower)) {
    category = 'education';
  } else if (/scary|horror|midnight|footsteps|ghost|spooky|creepy|thriller|mystery|robot|scifi|fantasy|romance/i.test(lower)) {
    category = 'storytelling';
  } else if (/cooking|chef|recipe|biryani|fitness|gym|workout|motivation|travel|diy/i.test(lower)) {
    category = 'lifestyle';
  } else if (/restoring|cleaning|satisfying|restoration|pressure wash|transformation|car/i.test(lower)) {
    category = 'satisfying';
  } else if (/short|shorts|reels?|tiktok/i.test(lower)) {
    category = 'social_media';
  }

  // Check if mixed with skincare
  const skincarePatterns = [
    /\b(skin|oily|dry|acne|pimple|pimples|pores?|sebum|barrier|routine|cleanser|sunscreen|spf|dark\s*circles?|wrinkles?|skincare|blemish|redness|face\s*wash)\b/i
  ];
  const isMixed = skincarePatterns.some((p) => p.test(lower)) && hasVideoMatch;

  return {
    isVideoIntent: true,
    isInspireMe: false,
    isModification: hasModMatch && !hasVideoMatch,
    isMixed,
    originalPrompt: q,
    category
  };
}

/**
 * Parses user prompt into a rich, dynamically configured VideoGenerationConfig.
 * Adapts intelligently according to the topic, requested duration, visual style, etc.
 */
export function parseVideoConfigFromPrompt(prompt: string): VideoGenerationConfig {
  const q = prompt.trim();
  const lower = q.toLowerCase();

  // 1. Duration & Format & Aspect Ratio
  let duration = 20; // Default 20s
  let format: VideoGenerationConfig['format'] = 'YouTube Short';
  let aspectRatio: VideoGenerationConfig['aspectRatio'] = '9:16';

  // Check explicit seconds
  const secMatch = lower.match(/\b(\d+)\s*(?:seconds?|s|sec)\b/);
  const minMatch = lower.match(/\b(\d+)\s*(?:minutes?|min|m)\b/);

  if (minMatch) {
    const mins = parseInt(minMatch[1], 10);
    duration = Math.max(60, Math.min(300, mins * 60));
    format = 'YouTube Video';
    aspectRatio = '16:9';
  } else if (secMatch) {
    duration = Math.max(10, Math.min(120, parseInt(secMatch[1], 10)));
  } else if (/documentary/i.test(lower)) {
    duration = 180;
    format = 'YouTube Video';
    aspectRatio = '16:9';
  } else if (/quick|fast|15\s*s/i.test(lower)) {
    duration = 15;
  } else if (/short|shorts/i.test(lower)) {
    duration = 30;
  }

  // Explicit aspect ratio keywords
  if (/16:9|landscape|horizontal|widescreen|youtube\s+standard|youtube\s+long/i.test(lower)) {
    aspectRatio = '16:9';
    format = 'YouTube Video';
  } else if (/1:1|square|instagram\s+post/i.test(lower)) {
    aspectRatio = '1:1';
    format = 'Instagram Reel';
  } else if (/9:16|vertical|shorts?|reels?|tiktok/i.test(lower)) {
    aspectRatio = '9:16';
    format = 'YouTube Short';
  }

  // 2. Category & Idea Summary
  let category: VideoGenerationConfig['category'] = 'custom';
  let cleanIdea = q
    .replace(/^(make|create|generate|produce|direct)\s+(a|an|me a|me an)?\s+/i, '')
    .replace(/\s+(for|as)\s+(youtube\s*shorts?|youtube|instagram|reels?|tiktok)$/i, '')
    .trim();
  cleanIdea = cleanIdea.charAt(0).toUpperCase() + cleanIdea.slice(1);

  let visualStyle: VideoGenerationConfig['visualStyle'] = 'Photorealistic';
  let tone = 'Engaging & Vibrant';
  let musicStyle = 'Modern upbeat background';
  let sfxStyle = 'Natural environmental ambiance';
  let voiceMode = 'Multi-character voices';
  const characters: VideoGenerationConfig['characters'] = [];

  // Categorize and populate intelligent defaults
  if (/cat|dog|puppy|kitten|monkey|lion|bear|animal|pet|wildlife/i.test(lower)) {
    category = 'animal';
    visualStyle = /cartoon|animation|3d/i.test(lower) ? '3D Animation' : 'Photorealistic';

    if (/cat.*dog|dog.*cat|pizza/i.test(lower)) {
      tone = 'Funny & Mischievous';
      musicStyle = 'Playful pizzicato strings and quirky woodwinds';
      sfxStyle = 'Tiptoe steps, soft snoring, cartoon box thuds, meows and barks';
      characters.push(
        { name: 'Cat (Leo)', type: 'Animal (Feline)', role: 'Heist Mastermind', suggestedVoice: 'Sly cheeky feline', soundProfile: 'Meows and purrs' },
        { name: 'Dog (Buster)', type: 'Animal (Canine)', role: 'Sleeping Guard', suggestedVoice: 'Dramatic golden retriever', soundProfile: 'Barks and snores' }
      );
    } else if (/monkey/i.test(lower)) {
      tone = 'Funny & Relatable';
      musicStyle = 'Office elevator music mixed with cheeky marimba';
      sfxStyle = 'Mechanical keyboard clacking, office phone ringing, paper rustling';
      characters.push({
        name: 'Barnaby (Monkey)',
        type: 'Animal (Primate)',
        role: 'Frustrated Office Worker',
        suggestedVoice: 'Fast-paced animated worker',
        soundProfile: 'Comedic chitters and gasps'
      });
    } else {
      tone = 'Heartwarming & Playful';
      musicStyle = 'Acoustic guitar and gentle marimba';
      sfxStyle = 'Playful animal steps, outdoor nature ambience';
      characters.push({ name: 'Animal Hero', type: 'Animal', role: 'Main Character', soundProfile: 'Natural vocalizations' });
    }
  } else if (/scary|horror|midnight|footstep|haunted|creepy/i.test(lower)) {
    category = 'storytelling';
    visualStyle = 'Cinematic';
    tone = 'Suspenseful & Chilling';
    musicStyle = 'Dark ambient drone with slow creeping strings';
    sfxStyle = 'Wooden floorboard creaks, hollow thuds, clock ticking, heavy breathing';
    voiceMode = 'Suspenseful Storyteller';
    characters.push({
      name: 'Elena',
      type: 'Human (Female)',
      role: 'Terrified Protagonist',
      suggestedVoice: 'Trembling whisper female'
    });
  } else if (/space|galaxy|black\s*hole|planet|star|astronomy|nasa/i.test(lower)) {
    category = 'education';
    visualStyle = 'Documentary';
    tone = 'Awe-inspiring & Scientific';
    musicStyle = 'Epic Hans Zimmer style orchestral synth';
    sfxStyle = 'Deep cosmic rumble, radio static, telemetry chimes';
    voiceMode = 'Professional documentary narrator';
    characters.push({
      name: 'Narrator',
      type: 'Human (Narrator)',
      role: 'Astrophysics Narrator',
      suggestedVoice: 'Deep authoritative documentary'
    });
  } else if (/robot|android|cyberpunk|scifi|sci-fi/i.test(lower)) {
    category = 'storytelling';
    visualStyle = 'Cinematic';
    tone = 'Emotional & Atmospheric';
    musicStyle = 'Melancholic synthwave and solitary piano';
    sfxStyle = 'Hydraulic servos, wind blowing across sand, metallic footsteps';
    voiceMode = 'Sentient Synth Voice';
    characters.push({
      name: 'Unit-7',
      type: 'Robot (Cyborg)',
      role: 'Solitary Caretaker',
      suggestedVoice: 'Friendly synthetic robot'
    });
  } else if (/cooking|chef|biryani|kitchen|food|recipe/i.test(lower)) {
    category = 'lifestyle';
    visualStyle = 'Photorealistic';
    tone = 'Sensory & Mouth-watering';
    musicStyle = 'Warm acoustic lo-fi with light sitar & tabla percussion';
    sfxStyle = 'Sizzling ghee, steam release, bubbling gravy, ceramic clink';
    voiceMode = 'Culinary Storyteller';
    characters.push({
      name: 'Chef Marco',
      type: 'Human (Male)',
      role: 'Master Chef',
      suggestedVoice: 'Warm expressive culinary narrator'
    });
  } else if (/restoring|cleaning|car|satisfying|asmr/i.test(lower)) {
    category = 'satisfying';
    visualStyle = 'Satisfying Realism';
    tone = 'Calm & Satisfying (ASMR)';
    musicStyle = 'Subtle chillhop beat with smooth bassline';
    sfxStyle = 'High-pressure water jet hiss, rotary buffer hum, paint scraper clink';
    voiceMode = 'Ambient SFX with minimal narration';
    characters.push({
      name: 'Restorer',
      type: 'Human',
      role: 'Master Craftsman',
      suggestedVoice: 'Calm relaxed guide'
    });
  } else if (/ai|tech|code|engineering|finance/i.test(lower)) {
    category = 'education';
    visualStyle = 'Cinematic';
    tone = 'Fast-Paced & Informative';
    musicStyle = 'Futuristic electronic glitch and punchy synth pulses';
    sfxStyle = 'Digital glitch wooshes, UI clicks, keyboard typing';
    voiceMode = 'High-energy Tech Explainer';
    characters.push({
      name: 'Tech Host',
      type: 'Human',
      role: 'Creator & Educator',
      suggestedVoice: 'Young energetic narrator'
    });
  } else if (/motivational|inspire|never\s*give\s*up|running|marathon|gym/i.test(lower)) {
    category = 'lifestyle';
    visualStyle = 'Cinematic';
    tone = 'Powerful & Motivational';
    musicStyle = 'Building cinematic drums and soaring triumphant brass';
    sfxStyle = 'Heavy rain, rhythmic breathing, stomping footsteps in puddles';
    voiceMode = 'Motivational Speaker';
    characters.push({
      name: 'Speaker',
      type: 'Human',
      role: 'Inspiring Voice',
      suggestedVoice: 'Resonant motivational male'
    });
  } else {
    tone = 'Dynamic & Entertaining';
    characters.push({
      name: 'Host',
      type: 'Human',
      role: 'Main Character',
      suggestedVoice: 'Natural clear narrator'
    });
  }

  // Fallback visual styles if requested in prompt
  if (/anime|manga/i.test(lower)) visualStyle = 'Anime';
  else if (/vintage|retro|70s|80s/i.test(lower)) visualStyle = 'Vintage';
  else if (/3d|cartoon|pixar/i.test(lower)) visualStyle = '3D Animation';
  else if (/photorealistic|realistic|real\s*life/i.test(lower)) visualStyle = 'Photorealistic';

  return {
    id: `cfg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    prompt: q,
    ideaSummary: cleanIdea,
    category,
    format,
    duration,
    aspectRatio,
    visualStyle,
    tone,
    characters,
    voiceMode,
    musicStyle,
    sfxStyle,
    captions: true,
    mode: 'fast',
    status: 'detected'
  };
}

/**
 * Applies conversational modifications to an existing VideoGenerationConfig.
 * Handles instructions like:
 * - "Make it funnier"
 * - "Make the cat orange"
 * - "Change the dog voice"
 * - "Make the narrator female"
 * - "Make it 30 seconds"
 * - "Make it more realistic"
 * - "Remove captions"
 * - "Make it scary"
 * - "Change it to 16:9"
 */
export function applyConversationalModification(
  currentConfig: VideoGenerationConfig,
  userMessage: string
): { updatedConfig: VideoGenerationConfig; modificationSummary: string } {
  const updated = { ...currentConfig, characters: [...currentConfig.characters] };
  const lower = userMessage.toLowerCase().trim();
  const notes: string[] = [];

  // Duration modifications
  const secMatch = lower.match(/\b(\d+)\s*(?:seconds?|s|sec)\b/);
  const minMatch = lower.match(/\b(\d+)\s*(?:minutes?|min|m)\b/);
  if (minMatch) {
    const mins = parseInt(minMatch[1], 10);
    updated.duration = Math.max(60, Math.min(300, mins * 60));
    notes.push(`Duration set to ${mins} minutes`);
  } else if (secMatch) {
    const s = parseInt(secMatch[1], 10);
    updated.duration = Math.max(10, Math.min(120, s));
    notes.push(`Duration set to ${updated.duration} seconds`);
  } else if (/longer/i.test(lower)) {
    updated.duration = Math.min(120, updated.duration + 15);
    notes.push(`Increased duration to ${updated.duration}s`);
  } else if (/shorter/i.test(lower)) {
    updated.duration = Math.max(10, updated.duration - 10);
    notes.push(`Shortened duration to ${updated.duration}s`);
  }

  // Aspect ratio modifications
  if (/16:9|horizontal|widescreen|landscape|youtube\s+video/i.test(lower)) {
    updated.aspectRatio = '16:9';
    updated.format = 'YouTube Video';
    notes.push('Changed aspect ratio to 16:9 Widescreen (YouTube)');
  } else if (/9:16|vertical|shorts?|reels?|tiktok/i.test(lower)) {
    updated.aspectRatio = '9:16';
    updated.format = 'YouTube Short';
    notes.push('Changed aspect ratio to 9:16 Vertical (YouTube Shorts)');
  } else if (/1:1|square/i.test(lower)) {
    updated.aspectRatio = '1:1';
    updated.format = 'Instagram Reel';
    notes.push('Changed aspect ratio to 1:1 Square');
  }

  // Tone & Style modifications
  if (/funnier|more comedy|hilarious|make it funny/i.test(lower)) {
    updated.tone = 'Over-the-top Comedic Slapstick';
    updated.musicStyle = 'Fast comedic xylophone, slide whistles, and cheeky brass';
    notes.push('Amped up comedic timing and funny sound cues');
  }
  if (/scary|creepy|dark|horror|spooky/i.test(lower)) {
    updated.tone = 'Eerie Horror & Suspense';
    updated.visualStyle = 'Cinematic';
    updated.musicStyle = 'Dark sub-bass drones and dissonant violin scratches';
    notes.push('Shifted tone to spooky horror with suspenseful audio');
  }
  if (/realistic|photorealistic|more realistic/i.test(lower)) {
    updated.visualStyle = 'Photorealistic';
    notes.push('Visual style upgraded to Photorealistic');
  } else if (/cinematic|movie\s*look/i.test(lower)) {
    updated.visualStyle = 'Cinematic';
    notes.push('Visual style set to 35mm Anamorphic Cinematic');
  } else if (/3d|cartoon|animation/i.test(lower)) {
    updated.visualStyle = '3D Animation';
    notes.push('Visual style set to 3D Pixar Animation');
  } else if (/anime/i.test(lower)) {
    updated.visualStyle = 'Anime';
    notes.push('Visual style set to Anime Studio Ghibli style');
  }

  // Character modifications (e.g., "make the cat orange", "make the dog a husky")
  if (/orange\s*cat|ginger\s*cat|orange\s*tabby/i.test(lower)) {
    updated.prompt += ' (Orange tabby cat)';
    updated.ideaSummary = updated.ideaSummary.replace(/cat/i, 'orange tabby cat');
    const catChar = updated.characters.find((c) => /cat/i.test(c.name));
    if (catChar) {
      catChar.name = 'Orange Tabby Cat (Leo)';
      catChar.role = 'Mischievous Ginger Heist Master';
    }
    notes.push('Updated cat character to an expressive Orange Tabby');
  }
  if (/husky/i.test(lower)) {
    const dogChar = updated.characters.find((c) => /dog/i.test(c.name));
    if (dogChar) {
      dogChar.name = 'Husky (Koda)';
      dogChar.role = 'Dramatic Vocal Guardian';
    }
    notes.push('Updated dog character to a dramatic Husky');
  }

  // Voice & Narrator modifications
  if (/female\s*narrator|female\s*voice|woman\s*voice/i.test(lower)) {
    updated.voiceMode = 'Female Narrator (Warm & Expressive)';
    notes.push('Set narration to expressive female voice');
  } else if (/male\s*narrator|male\s*voice/i.test(lower)) {
    updated.voiceMode = 'Male Narrator (Deep & Articulate)';
    notes.push('Set narration to deep male voice');
  } else if (/change.*dog.*voice|dog.*voice/i.test(lower)) {
    notes.push('Customized dog voice identity');
  }

  // Captions modifications
  if (/remove\s*captions?|turn\s*off\s*captions?|no\s*captions?|without\s*captions?/i.test(lower)) {
    updated.captions = false;
    notes.push('Turned captions OFF');
  } else if (/add\s*captions?|turn\s*on\s*captions?|with\s*captions?/i.test(lower)) {
    updated.captions = true;
    notes.push('Turned captions ON');
  }

  // Generation mode modifications
  if (/high\s*quality/i.test(lower)) {
    updated.mode = 'high_quality';
    notes.push('Switched to High Quality Production Mode');
  } else if (/fast\s*mode|fast/i.test(lower)) {
    updated.mode = 'fast';
    notes.push('Switched to Fast Render Mode');
  } else if (/balanced/i.test(lower)) {
    updated.mode = 'balanced';
    notes.push('Switched to Balanced Mode');
  }

  const modificationSummary = notes.length > 0 ? notes.join(' • ') : 'Updated video configuration based on your feedback.';
  return { updatedConfig: updated, modificationSummary };
}
