// Frontend mock-AI progress simulator: while the backend analyzes (or when we are
// offline), show believable staged steps so the user feels "something is happening".
export const AI_STEPS = [
  'Uploading photos securely…',
  'Running disaster classification (mock Gemini)…',
  'Estimating severity & confidence…',
  'Writing blockchain verification hash…',
  'Notifying mediator dashboard…',
];

export function simulateAiProgress(onStep) {
  let i = 0;
  const timer = setInterval(() => {
    if (i < AI_STEPS.length) {
      onStep?.(AI_STEPS[i], i);
      i += 1;
    } else {
      clearInterval(timer);
    }
  }, 700);
  return () => clearInterval(timer);
}

// Local mock AI result when backend is unreachable — keyword aware like the server.
export function localMockAi(title = '', description = '') {
  const hint = `${title} ${description}`.toLowerCase();
  if (/flood|water|rain/.test(hint))
    return { isDisaster: true, disasterType: 'flood', severity: 'high', confidence: 87, description: 'Simulated AI (offline): flooding detected.', recommendations: ['Evacuate low areas', 'Deploy boat teams', 'Open shelters'] };
  if (/fire|burn|smoke/.test(hint))
    return { isDisaster: true, disasterType: 'fire', severity: 'critical', confidence: 91, description: 'Simulated AI (offline): fire detected.', recommendations: ['Call fire services', 'Evacuate 100m radius', 'Cut gas/power if safe'] };
  if (/quake|collapse|building/.test(hint))
    return { isDisaster: true, disasterType: 'earthquake', severity: 'critical', confidence: 89, description: 'Simulated AI (offline): structural collapse pattern.', recommendations: ['Search & rescue', 'Cordon area', 'Triage camp'] };
  if (/accident|road|crash|vehicle/.test(hint))
    return { isDisaster: true, disasterType: 'road_accident', severity: 'high', confidence: 84, description: 'Simulated AI (offline): road accident scenario.', recommendations: ['Dispatch ambulance', 'Clear lane', 'Divert traffic'] };
  return { isDisaster: true, disasterType: 'other', severity: 'medium', confidence: 78, description: 'Simulated AI (offline): emergency detected.', recommendations: ['Contact authorities', 'Ensure safety', 'Dispatch nearest team'] };
}
