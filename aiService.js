const MODEL_NAME = 'hairvision-analyst-v1';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode photograph for visual analysis.'));
    img.src = src;
  });
}

/**
 * Extracts real pixel-level visual features from the uploaded photograph using an offscreen canvas.
 */
async function extractVisualMetrics(dataUrl) {
  const img = await loadImage(dataUrl);
  const maxDim = 220;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(24, Math.round(img.width * scale));
  const height = Math.max(24, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const totalPixels = width * height;

  const luma = new Float32Array(totalPixels);
  let sumLuma = 0;
  let darkCount = 0;
  let blownOutCount = 0;

  let skinCount = 0;
  let skinRedDeltaSum = 0;
  let skinShineCount = 0;
  let hairCount = 0;
  let hairShineCount = 0;
  let hairDryMatteCount = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = y;
    sumLuma += y;

    if (y < 32) darkCount += 1;
    if (y > 242) blownOutCount += 1;

    // YCbCr skin/scalp tone check
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    const isWarmScalpTone =
      cr >= 132 && cr <= 176 && cb >= 76 && cb <= 130 && r > g * 0.96 && y > 45;

    if (isWarmScalpTone) {
      skinCount += 1;
      skinRedDeltaSum += r - g;
      if (y > 202) skinShineCount += 1;
    } else {
      hairCount += 1;
      if (y >= 165 && y <= 235) hairShineCount += 1;
      if (y >= 60 && y <= 145 && Math.abs(r - b) < 22) hairDryMatteCount += 1;
    }
  }

  const meanBrightness = sumLuma / totalPixels;

  let varianceSum = 0;
  for (let i = 0; i < totalPixels; i += 1) {
    const d = luma[i] - meanBrightness;
    varianceSum += d * d;
  }
  const brightnessStdDev = Math.sqrt(varianceSum / totalPixels);

  // Sobel gradient & micro-speckle (flake/flyaway) inspection on interior pixels
  let gradSum = 0;
  let gxTotal = 0;
  let gyTotal = 0;
  let strongEdges = 0;
  let highFreqEdges = 0;
  let brightSpecks = 0;
  let interiorPixels = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const p = y * width + x;
      const tl = luma[p - width - 1];
      const tc = luma[p - width];
      const tr = luma[p - width + 1];
      const ml = luma[p - 1];
      const mc = luma[p];
      const mr = luma[p + 1];
      const bl = luma[p + width - 1];
      const bc = luma[p + width];
      const br = luma[p + width + 1];

      const gx = Math.abs(-tl + tr - 2 * ml + 2 * mr - bl + br);
      const gy = Math.abs(-tl - 2 * tc - tr + bl + 2 * bc + br);
      const mag = (gx + gy) * 0.25;

      gradSum += mag;
      gxTotal += gx;
      gyTotal += gy;
      if (mag > 22) strongEdges += 1;
      if (mag > 42) highFreqEdges += 1;

      const localAvg = (tl + tc + tr + ml + mr + bl + bc + br) / 8;
      if (mc - localAvg > 38 && localAvg < 115) {
        brightSpecks += 1;
      }

      interiorPixels += 1;
    }
  }

  const sharpness = gradSum / Math.max(1, interiorPixels);
  const edgeDensity = strongEdges / Math.max(1, interiorPixels);
  const highFreqRatio = highFreqEdges / Math.max(1, interiorPixels);
  const anisotropy = Math.abs(gxTotal - gyTotal) / (gxTotal + gyTotal + 1);
  const scalpRatio = skinCount / totalPixels;
  const scalpRedness = skinCount > 0 ? skinRedDeltaSum / skinCount : 0;
  const scalpShineRatio = skinCount > 0 ? skinShineCount / skinCount : 0;
  const hairSheenRatio = hairCount > 0 ? hairShineCount / hairCount : 0;
  const brightSpeckRatio = brightSpecks / Math.max(1, interiorPixels);

  return {
    naturalWidth: img.width,
    naturalHeight: img.height,
    meanBrightness,
    brightnessStdDev,
    darkFraction: darkCount / totalPixels,
    blownOutFraction: blownOutCount / totalPixels,
    sharpness,
    edgeDensity,
    highFreqRatio,
    anisotropy,
    scalpRatio,
    scalpRedness,
    scalpShineRatio,
    hairSheenRatio,
    hairDryRatio: hairCount > 0 ? hairDryMatteCount / hairCount : 0,
    brightSpeckRatio,
  };
}

function classifyTexture(m) {
  if (m.anisotropy >= 0.23 && m.highFreqRatio < 0.14) {
    return 'Straight to Sleek (Type 1 appearance)';
  }
  if (m.anisotropy >= 0.12 && m.edgeDensity < 0.34) {
    return 'Wavy (Type 2 appearance)';
  }
  if (m.highFreqRatio >= 0.19 || m.edgeDensity >= 0.38) {
    return m.anisotropy < 0.08
      ? 'Coily / Tightly Textured (Type 4 appearance)'
      : 'Curly (Type 3 appearance)';
  }
  return 'Wavy to Curly (Textured appearance)';
}

function classifyDensity(m) {
  if (m.scalpRatio < 0.14) {
    return 'Visually full coverage with minimal visible scalp exposure';
  }
  if (m.scalpRatio < 0.26) {
    return 'Visually moderate to balanced coverage across the visible area';
  }
  if (m.scalpRatio < 0.4) {
    return 'Moderate coverage with noticeable parting or scalp visibility';
  }
  return 'Wider visible scalp area relative to surrounding strands (lighting/angle dependent)';
}

function classifyThickness(m) {
  if (m.highFreqRatio >= 0.18 && m.edgeDensity >= 0.32) {
    return 'Appears coarse to thick individual strand definition';
  }
  if (m.edgeDensity >= 0.18) {
    return 'Appears medium strand width with balanced definition';
  }
  return 'Appears fine strand width with softer edge transitions';
}

function assessScalp(m) {
  if (m.scalpRatio < 0.08) {
    return 'Scalp is mostly covered by hair in this view; no major surface irregularity clearly visible.';
  }
  const notes = [];
  if (m.scalpShineRatio > 0.22) {
    notes.push('mild surface sheen/oiliness along visible scalp areas');
  } else {
    notes.push('balanced matte-to-natural scalp surface tone');
  }

  if (m.scalpRedness > 26) {
    notes.push('slight warm/pinkish tone in exposed regions (could reflect lighting or mild sensitivity)');
  }

  if (m.brightSpeckRatio > 0.012) {
    notes.push('small bright specks visible along strands/parting (possible dry flakes or product residue)');
  }

  return `Visible scalp shows ${notes.join(', ')}.`;
}

function assessHairline(m, focusArea) {
  if (focusArea === 'ends') {
    return 'Frame appears focused on mid-lengths/ends; hairline framing is outside primary focus.';
  }
  if (m.scalpRatio < 0.18) {
    return 'Visible hair framing and parting appear cohesive without pronounced gaps in this angle.';
  }
  if (m.scalpRatio < 0.32) {
    return 'Parting or frontal framing is clearly visible with moderate scalp contrast.';
  }
  return 'Exposed skin-to-hair boundary is prominent in this photo; compare consistently under even daylight.';
}

function buildDamageIndicators(m) {
  const indicators = [];
  if (m.highFreqRatio > 0.17 && m.hairSheenRatio < 0.08) {
    indicators.push('Mild visible frizz or raised strand edges along outer sections');
  }
  if (m.hairSheenRatio < 0.05 && m.hairDryRatio > 0.35) {
    indicators.push('Matte, low-sheen mid-lengths suggesting potential surface dryness');
  }
  if (m.brightSpeckRatio > 0.012) {
    indicators.push('Scattered light specks near parting or upper strands (dryness or buildup)');
  }
  if (m.scalpShineRatio > 0.24) {
    indicators.push('Noticeable surface shine near roots/scalp suggesting excess sebum or product');
  }
  if (m.scalpRedness > 28 && m.scalpRatio >= 0.1) {
    indicators.push('Warm/reddish tint visible in exposed scalp area');
  }
  return indicators;
}

function buildRecommendations(m, texture, indicators, focusArea) {
  const recs = [];

  if (m.hairSheenRatio < 0.06 || indicators.some((i) => i.includes('dryness') || i.includes('frizz'))) {
    recs.push(
      'Use a sulfate-free moisturizing shampoo and follow with a hydrating conditioner rich in panthenol, glycerin, or ceramides.'
    );
    recs.push(
      'Apply a lightweight leave-in conditioner or a few drops of argan/jojoba oil to damp mid-lengths and ends to smooth flyaways.'
    );
  } else {
    recs.push(
      'Maintain your current gentle cleansing routine using lukewarm water and a balanced conditioner concentrated from mid-lengths to ends.'
    );
  }

  if (m.scalpShineRatio > 0.22 || indicators.some((i) => i.includes('sebum'))) {
    recs.push(
      'Incorporate a gentle clarifying or salicylic-acid scalp wash every 1–2 weeks to keep follicles free of excess oil and buildup.'
    );
  } else if (indicators.some((i) => i.includes('flakes'))) {
    recs.push(
      'Massage your scalp gently with fingertips during lukewarm washes and avoid heavy waxy styling products near the parting.'
    );
  } else {
    recs.push(
      'Keep scalp cleansing consistent and avoid high-heat styling tools without a thermal protectant.'
    );
  }

  if (texture.includes('Curly') || texture.includes('Coily') || texture.includes('Wavy')) {
    recs.push(
      'Detangle gently with a wide-tooth comb while hair is coated with conditioner, and blot dry with a microfiber towel instead of rough rubbing.'
    );
  } else {
    recs.push(
      'Brush gently from ends upward using a flexible detangling brush to minimize mechanical breakage.'
    );
  }

  if (focusArea === 'scalp' || focusArea === 'hairline') {
    recs.push(
      'Retake progress photos every 2–4 weeks in the same natural daylight and parting position for reliable visual comparison.'
    );
  } else {
    recs.push(
      'Limit tight hairstyles that pull on the hairline and protect ends overnight with a silk or satin pillowcase.'
    );
  }

  return recs.slice(0, 4);
}

/**
 * Custom HairVision On-Device AI Visual Analyst.
 * Analyzes pixel-level image clarity, lighting, texture anisotropy, scalp exposure, and sheen.
 */
export async function analyzeHairImage({ dataUrl, focusArea = 'overall' }) {
  // Brief natural processing delay for smooth UX feedback
  await new Promise((resolve) => setTimeout(resolve, 450));

  const m = await extractVisualMetrics(dataUrl);

  const isTooDark = m.meanBrightness < 36 || m.darkFraction > 0.72;
  const isOverexposed = m.blownOutFraction > 0.62 || m.meanBrightness > 235;
  const isTooFlatOrBlurry = m.brightnessStdDev < 13 || m.sharpness < 7.5;
  const isLowRes = m.naturalWidth < 120 || m.naturalHeight < 120;

  if (isTooDark || isOverexposed || isTooFlatOrBlurry || isLowRes) {
    const reasons = [];
    if (isTooDark) reasons.push('low lighting');
    if (isOverexposed) reasons.push('strong overexposure/glare');
    if (isTooFlatOrBlurry) reasons.push('blur or low contrast detail');
    if (isLowRes) reasons.push('very small image resolution');

    return {
      unclearImage: true,
      hairHealthScore: null,
      hairDensity: 'Visual assessment unavailable — clearer lighting and focus needed',
      hairThickness: 'Visual assessment unavailable — clearer lighting and focus needed',
      hairTexture: 'Unable to determine',
      scalpAppearance: 'Not clearly distinguishable due to image clarity constraints',
      hairlineAssessment: 'Not clearly distinguishable due to image clarity constraints',
      damageIndicators: [],
      recommendations: [
        'Take a new photograph near a bright window using natural, indirect daylight.',
        'Hold the camera steady (tap to focus on your hair/scalp) and avoid beauty filters.',
        'Keep the subject centered and fill most of the frame with your hair or parting.',
      ],
      aiSummary: `HairVision Custom AI Analyst detected ${reasons.join(' and ')} in this photograph, which limits reliable visual observation. To avoid guessing, please upload a sharper, evenly lit photo.`,
      confidence: 'Low',
      modelName: MODEL_NAME,
    };
  }

  const hairTexture = classifyTexture(m);
  const hairDensity = classifyDensity(m);
  const hairThickness = classifyThickness(m);
  const scalpAppearance = assessScalp(m);
  const hairlineAssessment = assessHairline(m, focusArea);
  const damageIndicators = buildDamageIndicators(m);
  const recommendations = buildRecommendations(m, hairTexture, damageIndicators, focusArea);

  // Calculate transparent visual score (38 - 95) from observable cues
  let score = 76;
  if (m.scalpRatio < 0.16) score += 8;
  else if (m.scalpRatio < 0.28) score += 3;
  else if (m.scalpRatio > 0.38) score -= 9;

  if (m.hairSheenRatio >= 0.08) score += 6;
  else if (m.hairSheenRatio < 0.04) score -= 5;

  if (m.sharpness >= 18) score += 3;
  score -= damageIndicators.length * 5;

  if (m.meanBrightness < 60 || m.meanBrightness > 210) score -= 4;
  const hairHealthScore = Math.max(38, Math.min(95, Math.round(score)));

  let confidence = 'Medium';
  if (m.sharpness >= 15 && m.meanBrightness >= 65 && m.meanBrightness <= 195 && m.brightnessStdDev >= 28) {
    confidence = 'High';
  } else if (m.sharpness < 10 || m.meanBrightness < 50) {
    confidence = 'Low';
  }

  const aiSummary = `Based on HairVision Custom AI visual inspection, the photograph shows ${hairTexture.toLowerCase()} with ${hairDensity.toLowerCase()}. ${
    damageIndicators.length
      ? `Notable visible cues include ${damageIndicators[0].toLowerCase()}.`
      : 'Visible strands appear relatively balanced with no prominent dryness or residue cues.'
  } These observations reflect visible appearance in this photo only and are not a medical diagnosis.`;

  return {
    unclearImage: false,
    hairHealthScore,
    hairDensity,
    hairThickness,
    hairTexture,
    scalpAppearance,
    hairlineAssessment,
    damageIndicators,
    recommendations,
    aiSummary,
    confidence,
    modelName: MODEL_NAME,
  };
}

function buildReportExplanation(report) {
  if (!report) {
    return (
      'No report is currently selected in the "Report Context" dropdown above.\n\n' +
      'Select one of your saved reports at the top left, and I can break down your Hair Health Visual Score, density & thickness estimates, scalp notes, and next-step care plan!'
    );
  }

  const scoreLine =
    report.hairHealthScore !== null && report.hairHealthScore !== undefined
      ? `${report.hairHealthScore}/100 (visual estimate, ${report.confidence} confidence)`
      : `Unavailable (${report.confidence} confidence — clearer photo recommended)`;

  const damageText = report.damageIndicators?.length
    ? report.damageIndicators.map((d) => `• ${d}`).join('\n')
    : '• None prominently observed in this photo.';

  const recText = (report.recommendations || [])
    .map((r, i) => `${i + 1}. ${r}`)
    .join('\n');

  return (
    `Here is a plain-English breakdown of your selected report (${new Date(
      report.analysisDate
    ).toLocaleDateString('en-US', { dateStyle: 'medium' })}):\n\n` +
    `• Visual Score: ${scoreLine}\n` +
    `• Texture & Density: ${report.hairTexture} — ${report.hairDensity}\n` +
    `• Strand Width Estimate: ${report.hairThickness}\n` +
    `• Scalp & Hairline: ${report.scalpAppearance} ${report.hairlineAssessment}\n\n` +
    `Visible Cues:\n${damageText}\n\n` +
    `Suggested Next Steps:\n${recText}\n\n` +
    `Note: These are visual observations based on photograph lighting and framing, not a medical diagnosis.`
  );
}

/**
 * Custom HairVision On-Device AI Hair-Care Assistant.
 * Generates structured, context-aware responses with report context and safety boundaries.
 */
export async function generateChatReply({
  message,
  history = [],
  reportContext = null,
}) {
  await new Promise((resolve) => setTimeout(resolve, 320));

  const q = String(message || '').toLowerCase();

  // Safety boundary for medical symptoms
  if (
    /\b(bleed|bleeding|pain|painful|pus|scarring|bald patch|alopecia|psoriasis|dermatitis|fungal|ringworm|infection|prescri|minoxidil|finasteride|steroid|sudden shedding|clumps)\b/.test(
      q
    )
  ) {
    return {
      reply:
        'Thank you for sharing that. Because symptoms like persistent scalp pain, bleeding, sudden shedding, patchy loss, or medical skin conditions require a clinical exam, HairVision AI cannot diagnose conditions or recommend prescription treatments.\n\n' +
        'Recommended next step:\n' +
        '• Schedule an evaluation with a board-certified dermatologist or trichologist.\n' +
        '• In the meantime, avoid harsh chemical treatments, tight pulling hairstyles, or scratching irritated skin.\n' +
        '• You can bring your HairVision visual timeline photos to help show changes over time.',
      provider: MODEL_NAME,
    };
  }

  // Report explanation intent
  if (
    /\b(report|score|result|explain|summary|analysis|my hair|density|thickness|confidence)\b/.test(
      q
    )
  ) {
    return {
      reply: buildReportExplanation(reportContext),
      provider: MODEL_NAME,
    };
  }

  // Ingredient explanations
  if (
    /\b(ingredient|panthenol|ceramide|niacinamide|salicylic|glycerin|silicone|sulfate|protein|keratin|rosemary|argan|oil)\b/.test(
      q
    )
  ) {
    return {
      reply:
        'Here is a quick guide to common hair-care ingredients:\n\n' +
        '• Panthenol (Pro-Vitamin B5): Humectant that attracts moisture into the hair shaft and improves softness and elasticity.\n' +
        '• Ceramides: Lipid molecules that help smooth lifted cuticles and reduce visible frizz or breakage.\n' +
        '• Glycerin & Hyaluronic Acid: Lightweight hydrators—great in humid or balanced climates inside rinse-off or leave-in conditioners.\n' +
        '• Salicylic Acid: Gentle beta-hydroxy acid used in scalp washes to lift excess oil and surface flakes.\n' +
        '• Lightweight Oils (Argan, Jojoba, Squalane): Seal moisture into mid-lengths and ends without heavy buildup when used sparingly (1–3 drops).\n' +
        '• Hydrolyzed Proteins / Keratin: Temporarily reinforce weak or color-treated strands—balance them with moisturizing masks so hair does not feel stiff.',
      provider: MODEL_NAME,
    };
  }

  // Dryness, frizz, breakage routine
  if (/\b(dry|frizz|frizzy|breakage|split|damaged|brittle|moistur|hydrat|routine)\b/.test(q)) {
    const textureHint = reportContext?.hairTexture
      ? `Tailored for your observed texture (${reportContext.hairTexture}):\n`
      : '';
    return {
      reply:
        `${textureHint}A gentle routine to support dry or frizz-prone hair:\n\n` +
        '1. Gentle Cleanse: Wash 2–3× weekly with a sulfate-free moisturizing shampoo, focusing lather on the scalp rather than scrubbing the ends.\n' +
        '2. Condition & Detangle: Coat mid-lengths to ends with a ceramide or panthenol conditioner for 3–5 minutes; detangle gently with a wide-tooth comb in the shower.\n' +
        '3. Dry Without Friction: Squeeze excess water with a microfiber towel or soft cotton T-shirt instead of rough towel rubbing.\n' +
        '4. Seal & Protect: Apply a pea-sized leave-in conditioner on damp hair and always use heat protectant before blow-drying or heat styling.',
      provider: MODEL_NAME,
    };
  }

  // Scalp care, oiliness, flakes
  if (/\b(scalp|flake|flaking|dandruff|oily|greasy|itch|itchy|buildup|wash)\b/.test(q)) {
    return {
      reply:
        'Balanced scalp-care habits make a big difference:\n\n' +
        '• Use Lukewarm Water: Very hot water can strip surface lipids and leave the scalp feeling dry or reactive.\n' +
        '• Fingertip Massage (No Nails): Gently massage shampoo across the scalp with finger pads for 60 seconds to lift sebum and styling residue.\n' +
        '• Keep Conditioner Off Roots: Apply rich conditioners and oils from ears down unless a product is specifically formulated for the scalp.\n' +
        '• Periodic Clarifying: If roots look shiny quickly or product builds up, use a gentle clarifying wash every 1–2 weeks.\n\n' +
        'If flaking, itching, or redness persists or worsens, check in with a dermatologist for targeted guidance.',
      provider: MODEL_NAME,
    };
  }

  // Photo & tracking tips
  if (/\b(photo|picture|camera|lighting|blurry|unclear|track|progress)\b/.test(q)) {
    return {
      reply:
        'Tips for consistent HairVision AI progress tracking:\n\n' +
        '• Lighting: Stand near a window with soft, indirect natural daylight (avoid dim rooms or harsh overhead flash).\n' +
        '• Consistency: Capture the same angle and parting every 2–4 weeks so score trends reflect real changes rather than lighting differences.\n' +
        '• Focus: Tap your phone screen to lock focus on your strands or scalp before snapping, and avoid beauty filters.',
      provider: MODEL_NAME,
    };
  }

  // Follow-up or general conversational reply
  const lastTopic = history.length ? ' (continuing our conversation)' : '';
  const contextLine = reportContext
    ? `I also have your selected report (${reportContext.hairTexture}, score: ${
        reportContext.hairHealthScore ?? 'N/A'
      }) ready for reference.`
    : 'You can select any saved report in the "Report Context" dropdown above if you want personalized feedback on it.';

  return {
    reply:
      `Here is how I can help${lastTopic}:\n\n` +
      `${contextLine}\n\n` +
      'Ask me about:\n' +
      '• Explaining your selected HairVision report & visual score\n' +
      '• Building a gentle routine for dryness, frizz, or breakage\n' +
      '• Scalp hygiene, wash frequency, and managing oil or flakes\n' +
      '• Understanding ingredients like panthenol, ceramides, or salicylic acid',
    provider: MODEL_NAME,
  };
}
