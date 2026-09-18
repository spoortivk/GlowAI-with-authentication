import { CreatorProject } from '../../types';

/**
 * Standard CRC32 calculation for ZIP local and central directory headers.
 */
function makeCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function calculateCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  filename: string;
  data: Uint8Array;
}

/**
 * Creates a standard uncompressed ZIP archive (format store 0) in browser memory.
 */
export function createZipArchive(files: { name: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = files.map((f) => ({
    filename: f.name,
    data: encoder.encode(f.content)
  }));

  const localHeadersAndData: Uint8Array[] = [];
  const centralDirHeaders: Uint8Array[] = [];

  let currentOffset = 0;

  // Current DOS time and date
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2) & 0x1f) >>> 0);
  const dosDate =
    (((now.getFullYear() - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    ((now.getDate() & 0x1f) >>> 0);

  entries.forEach((entry) => {
    const filenameBytes = encoder.encode(entry.filename);
    const crc = calculateCrc32(entry.data);
    const size = entry.data.length;

    // --- Local File Header (30 bytes + filename + data) ---
    const localHeader = new Uint8Array(30 + filenameBytes.length);
    const lv = new DataView(localHeader.buffer);

    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // General purpose bit flag (Bit 11 = UTF-8)
    lv.setUint16(8, 0, true); // Compression method: 0 = Store
    lv.setUint16(10, dosTime, true); // Last mod file time
    lv.setUint16(12, dosDate, true); // Last mod file date
    lv.setUint32(14, crc, true); // CRC-32
    lv.setUint32(18, size, true); // Compressed size
    lv.setUint32(22, size, true); // Uncompressed size
    lv.setUint16(26, filenameBytes.length, true); // Filename length
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(filenameBytes, 30);

    localHeadersAndData.push(localHeader, entry.data);

    // --- Central Directory File Header (46 bytes + filename) ---
    const cdHeader = new Uint8Array(46 + filenameBytes.length);
    const cv = new DataView(cdHeader.buffer);

    cv.setUint32(0, 0x02014b50, true); // Central directory header signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed to extract
    cv.setUint16(8, 0x0800, true); // General purpose bit flag
    cv.setUint16(10, 0, true); // Compression method: 0
    cv.setUint16(12, dosTime, true); // Mod time
    cv.setUint16(14, dosDate, true); // Mod date
    cv.setUint32(16, crc, true); // CRC-32
    cv.setUint32(20, size, true); // Compressed size
    cv.setUint32(24, size, true); // Uncompressed size
    cv.setUint16(28, filenameBytes.length, true); // Filename length
    cv.setUint16(30, 0, true); // Extra field length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal file attributes
    cv.setUint32(38, 0, true); // External file attributes
    cv.setUint32(42, currentOffset, true); // Relative offset of local header
    cdHeader.set(filenameBytes, 46);

    centralDirHeaders.push(cdHeader);

    currentOffset += localHeader.length + entry.data.length;
  });

  const centralDirOffset = currentOffset;
  let centralDirSize = 0;
  centralDirHeaders.forEach((chunk) => {
    centralDirSize += chunk.length;
  });

  // --- End of Central Directory Record (22 bytes) ---
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);

  ev.setUint32(0, 0x06054b50, true); // End of central dir signature
  ev.setUint16(4, 0, true); // Number of this disk
  ev.setUint16(6, 0, true); // Disk where central directory starts
  ev.setUint16(8, entries.length, true); // Number of central directory records on this disk
  ev.setUint16(10, entries.length, true); // Total number of central directory records
  ev.setUint32(12, centralDirSize, true); // Size of central directory
  ev.setUint32(16, centralDirOffset, true); // Offset of start of central directory
  ev.setUint16(20, 0, true); // Comment length

  const allChunks = [...localHeadersAndData, ...centralDirHeaders, eocd];
  return new Blob(allChunks, { type: 'application/zip' });
}

/**
 * Formats a project into the 13 required text files.
 */
export function buildProjectTextFiles(project: CreatorProject): { name: string; content: string }[] {
  const storyTxt = `=====================================================
GLOWBOT CREATOR STUDIO: STORY SCRIPT
Title: ${project.story.title || 'Untitled Comedy Short'}
Duration: ${project.duration} seconds | Format: ${project.videoFormat}
Prompt: "${project.prompt}"
=====================================================

[OPENING HOOK - FIRST 2 SECONDS]
${project.story.openingHook}

[SETUP]
${project.story.setup}

[ESCALATING COMEDY]
${project.story.escalation}

[CLIMAX & CHAOS]
${project.story.climax}

[ENDING & SURPRISE]
${project.story.ending}

[FINAL PUNCHLINE]
${project.story.punchline}

-----------------------------------------------------
FULL READ-THROUGH:
${project.story.fullStoryText}
`;

  const scenePromptsTxt = `=====================================================
SCENE-BY-SCENE VIDEO GENERATION PROMPTS (VERTICAL 9:16)
Optimized for: YouTube Shorts, Kling AI, Runway Gen-3, Google Veo
=====================================================
${project.scenes
  .map(
    (s) => `
SCENE ${s.sceneNumber} (${s.durationSeconds}s):
Visual Hook: ${s.visualHook}
Visual Action: ${s.visualDescription}
Camera Movement: ${s.cameraMovement}
Expressions & Body Language: ${s.facialExpressions} | ${s.bodyLanguage}
Environment & Lighting: ${s.environment} | ${s.lighting}
Visual Punchline: ${s.visualPunchline}

>>> PROMPT FOR KLING AI:
${s.klingPrompt}

>>> PROMPT FOR RUNWAY GEN-3:
${s.runwayPrompt}

>>> PROMPT FOR GOOGLE VEO:
${s.veoPrompt}

NEGATIVE PROMPT:
${s.negativePrompt}
-----------------------------------------------------`
  )
  .join('\n')}
`;

  const dialogueTxt = `=====================================================
CHARACTER DIALOGUE & ANIMAL REACTION PLAN
=====================================================
${project.dialogue
  .map(
    (d, i) => `
Line ${i + 1} [Scene ${d.sceneNumber}] - ${d.characterName}:
"${d.dialogue}"
Tone: ${d.deliveryTone}
${d.animalSound ? `Animal Sound Cue: [${d.animalSound}]` : ''}
${d.soundEffect ? `Sound Effect: [${d.soundEffect}]` : ''}
Pause After: ${d.pauseAfterMs}ms before next comedic beat
`
  )
  .join('\n')}
`;

  const voiceInstructionsTxt = `=====================================================
VOICE INSTRUCTIONS & PERFORMANCE DIRECTIONS
=====================================================
${Object.entries(project.voiceInstructions)
  .map(
    ([charName, inst]) => `
[CHARACTER: ${charName}]
Role: ${inst.role}
Age Impression: ${inst.ageImpression}
Mood & Emotion: ${inst.mood} (${inst.emotion})
Speaking Speed: ${inst.speakingSpeed}
Pitch: ${inst.pitch}
Energy: ${inst.energy}
Pronunciation Notes: ${inst.pronunciationNotes}
Pause Instructions: ${inst.pauseInstructions}
Reactions & Laughs: ${inst.reactionNotes}
Dialogue Delivery Style: ${inst.deliveryStyle}
-----------------------------------------------------`
  )
  .join('\n')}
`;

  const voiceAssignmentsTxt = `=====================================================
VOICE ASSIGNMENTS & SETTINGS
=====================================================
${Object.entries(project.voiceAssignments)
  .map(
    ([slot, assign]) => `
Slot: ${slot.toUpperCase()}
Assigned Voice: ${assign.voiceName} (ID: ${assign.voiceId})
Emotion Tuning: ${assign.emotion}
Pitch Multiplier: ${assign.pitch}x
Speed Multiplier: ${assign.speed}x
`
  )
  .join('\n')}
`;

  const soundEffectsTxt = `=====================================================
SOUND EFFECTS (SFX) CUE SHEET
=====================================================
${project.soundEffects
  .map(
    (sfx) => `
Time: 00:${sfx.timeSec.toString().padStart(2, '0')}
Sound Name: ${sfx.name}
Trigger Event: ${sfx.triggerEvent}
Audio Cue / Style: ${sfx.audioCue}
Suggested File Name: ${sfx.suggestedFile}
`
  )
  .join('\n')}
`;

  const captionsTxt = `=====================================================
CAPTIONS & SUBTITLE PACING (YOUTUBE SHORTS HIGH-RETENTION)
=====================================================
${project.captions
  .map(
    (c) => `
[${c.timestamp}] ${c.text} ${c.emoji || ''}
${c.emphasisWord ? `  -> Highlight Key Word: "${c.emphasisWord}"` : ''}`
  )
  .join('\n')}
`;

  const youtubeTitlesTxt = `=====================================================
YOUTUBE TITLES (CLICK-WORTHY & VIRAL COMEDY HOOKS)
=====================================================
${project.youtubeTitles.map((title, idx) => `${idx + 1}. ${title}`).join('\n\n')}
`;

  const youtubeDescriptionTxt = `=====================================================
YOUTUBE DESCRIPTION
=====================================================
${project.youtubeDescription}
`;

  const hashtagsTxt = `=====================================================
TRENDING COMEDY & SHORTS HASHTAGS
=====================================================
${project.hashtags.join(' ')}
`;

  const thumbnailPromptTxt = `=====================================================
THUMBNAIL PROMPT (MIDJOURNEY / DALL-E / FLUX / GEMINI IMAGE)
=====================================================
${project.thumbnailPrompt}
`;

  const capcutEditingPlanTxt = `=====================================================
CAPCUT EDITING PLAN & TIMELINE
=====================================================
Recommended Export Settings:
Aspect Ratio: ${project.capcutEditingPlan.exportSettings.aspectRatio} (Vertical Shorts)
Resolution: ${project.capcutEditingPlan.exportSettings.resolution}
Frame Rate: ${project.capcutEditingPlan.exportSettings.frameRate}
Audio Mix: ${project.capcutEditingPlan.exportSettings.audioMix}

Background Music Suggestion:
${project.capcutEditingPlan.backgroundMusicSuggestion}

Punchline Emphasis Technique:
${project.capcutEditingPlan.punchlineEmphasisTechnique}

TIMELINE CUTS & KEYFRAMES:
${project.capcutEditingPlan.timeline
  .map(
    (t) => `
SCENE ${t.scene} [${t.duration}]:
Visual Action: ${t.visualAction}
Audio Track: ${t.audioTrack}
SFX Track: ${t.sfx}
Zoom & Camera Shake: ${t.zoomShake}
Transition to Next: ${t.transition}
-----------------------------------------------------`
  )
  .join('\n')}
`;

  const productionChecklistTxt = `=====================================================
COMPLETE YOUTUBE SHORTS PRODUCTION CHECKLIST
=====================================================
${project.productionChecklist
  .map(
    (item) => `
[${item.completed ? 'X' : ' '}] Step ${item.step}: [${item.category}] ${item.task}
    Description: ${item.description}
`
  )
  .join('\n')}
`;

  return [
    { name: 'story.txt', content: storyTxt },
    { name: 'scene-prompts.txt', content: scenePromptsTxt },
    { name: 'dialogue.txt', content: dialogueTxt },
    { name: 'voice-instructions.txt', content: voiceInstructionsTxt },
    { name: 'voice-assignments.txt', content: voiceAssignmentsTxt },
    { name: 'sound-effects.txt', content: soundEffectsTxt },
    { name: 'captions.txt', content: captionsTxt },
    { name: 'youtube-titles.txt', content: youtubeTitlesTxt },
    { name: 'youtube-description.txt', content: youtubeDescriptionTxt },
    { name: 'hashtags.txt', content: hashtagsTxt },
    { name: 'thumbnail-prompt.txt', content: thumbnailPromptTxt },
    { name: 'capcut-editing-plan.txt', content: capcutEditingPlanTxt },
    { name: 'production-checklist.txt', content: productionChecklistTxt }
  ];
}

/**
 * Triggers download of a single text file in the browser.
 */
export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Downloads the complete project package as a ZIP archive.
 */
export function downloadProjectZip(project: CreatorProject): void {
  const files = buildProjectTextFiles(project);
  const zipBlob = createZipArchive(files);
  const safeTitle = (project.story.title || 'creator-project')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .substring(0, 30);
  const filename = `${safeTitle}-${project.id.slice(-6)}.zip`;

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
