const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const getMockAnalysis = (hintText = '') => {
  const hint = String(hintText || '').toLowerCase();
  // Keyword-driven mock so the demo "AI" feels alive and relevant to what the user typed.
  const pick = (cond, type, sev, conf, desc, recs) => (cond ? { type, sev, conf, desc, recs } : null);
  const scenario =
    pick(hint.includes('flood') || hint.includes('water') || hint.includes('rain'), 'flood', 'high', 87,
      'Simulated AI analysis: Image/text indicates flooding with water covering roads and low-lying buildings.',
      ['Evacuate affected areas immediately', 'Deploy flood rescue teams with boats', 'Set up emergency shelters on high ground', 'Monitor water levels continuously']) ||
    pick(hint.includes('fire') || hint.includes('burn') || hint.includes('smoke'), 'fire', 'critical', 91,
      'Simulated AI analysis: Signs of fire/smoke detected. Possible structure fire requiring immediate response.',
      ['Call fire services immediately', 'Evacuate the building and 100m radius', 'Cut off gas/electricity if safe', 'Deploy fire rescue team with breathing apparatus']) ||
    pick(hint.includes('earthquake') || hint.includes('quake') || hint.includes('collapse') || hint.includes('building'), 'earthquake', 'critical', 89,
      'Simulated AI analysis: Possible structural collapse consistent with earthquake damage.',
      ['Search & rescue with sniffer dogs', 'Cordon off unstable structures', 'Set up triage and medical camp', 'Check for gas leaks and aftershocks']) ||
    pick(hint.includes('accident') || hint.includes('road') || hint.includes('crash') || hint.includes('vehicle'), 'road_accident', 'high', 84,
      'Simulated AI analysis: Road accident scenario detected. Casualties possible, traffic blocked.',
      ['Dispatch ambulance + traffic police', 'Clear road for emergency lane', 'Provide first-aid on site', 'Divert traffic via alternate route']) ||
    pick(hint.includes('storm') || hint.includes('cyclone') || hint.includes('wind') || hint.includes('tree'), 'storm', 'medium', 80,
      'Simulated AI analysis: Storm damage — fallen trees, damaged roofs, possible power outage.',
      ['Clear fallen trees from roads', 'Restore power lines safely', 'Shelter in sturdy buildings', 'Deploy storm cleanup crew']) ||
    pick(hint.includes('landslide') || hint.includes('land slide') || hint.includes('hill'), 'landslide', 'high', 83,
      'Simulated AI analysis: Landslide risk — debris on hillside roads, possible buried path.',
      ['Block hillside road section', 'Deploy earthmovers cautiously', 'Check for trapped persons', 'Monitor slope for further slides']);
  if (scenario) {
    return {
      isDisaster: true,
      disasterType: scenario.type,
      severity: scenario.sev,
      confidence: scenario.conf,
      description: scenario.desc,
      recommendations: scenario.recs,
    };
  }
  return {
    isDisaster: true,
    disasterType: 'other',
    severity: 'medium',
    confidence: 78,
    description: 'Simulated AI analysis: Emergency situation detected from report text. Rescue coordination recommended.',
    recommendations: [
      'Contact local authorities',
      'Ensure personal safety first',
      'Dispatch nearest rescue team',
      'Monitor situation and update status',
    ],
  };
};

const parseAIResponse = (text) => {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        isDisaster: parsed.isDisaster ?? true,
        disasterType: parsed.disasterType || 'other',
        severity: parsed.severity || 'medium',
        confidence: parsed.confidence ?? 75,
        description: parsed.description || 'AI analysis completed.',
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations
          : ['Contact local authorities', 'Ensure personal safety'],
      };
    }
  } catch (err) {
    // fall through to mock
  }

  return {
    isDisaster: text.toLowerCase().includes('disaster') || text.toLowerCase().includes('emergency'),
    disasterType: 'other',
    severity: 'medium',
    confidence: 70,
    description: text.substring(0, 500),
    recommendations: ['Contact local authorities', 'Ensure personal safety', 'Evacuate if necessary'],
  };
};

const analyzeDisasterImage = async (imagePath, hintText = '') => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your-gemini-api-key') {
    console.log('GEMINI_API_KEY not set, using mock AI analysis');
    // Small staged delay so the frontend "AI is analyzing..." overlay feels alive.
    await new Promise((r) => setTimeout(r, 900));
    return getMockAnalysis(hintText);
  }

  try {
    const fullPath = path.isAbsolute(imagePath)
      ? imagePath
      : path.join(__dirname, '..', imagePath);

    if (!fs.existsSync(fullPath)) {
      console.log('Image file not found, using mock AI analysis');
      return getMockAnalysis(hintText);
    }

    const imageBuffer = fs.readFileSync(fullPath);
    const base64Image = imageBuffer.toString('base64');

    const ext = path.extname(fullPath).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
    };
    const mimeType = mimeTypes[ext] || 'image/jpeg';

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Analyze this image for disaster/emergency situations. Respond ONLY with valid JSON in this exact format:
{
  "isDisaster": true/false,
  "disasterType": "flood/earthquake/fire/road_accident/storm/landslide/other",
  "severity": "low/medium/high/critical",
  "confidence": 0-100,
  "description": "detailed description of what you see",
  "recommendations": ["recommendation1", "recommendation2", "recommendation3"]
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType,
        },
      },
    ]);

    const responseText = result.response.text();
    return parseAIResponse(responseText);
  } catch (error) {
    console.error('Gemini AI analysis error:', error.message);
    return getMockAnalysis(hintText);
  }
};

module.exports = { analyzeDisasterImage };
