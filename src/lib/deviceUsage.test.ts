import { describe, expect, it } from 'vitest';
import { appGroup, groupUsage } from './deviceUsage';

describe('grupy aplikacji', () => {
  it('rozpoznaje aplikacje z iPhone\'a i Maca', () => {
    expect(appGroup({ app: 'Claude', pkg: 'com.anthropic.claudefordesktop' })).toBe('Praca');
    expect(appGroup({ app: 'WhatsApp', pkg: 'net.whatsapp.WhatsApp' })).toBe('Komunikacja');
    expect(appGroup({ app: 'Phone Call', pkg: 'com.apple.InCallService' })).toBe('Komunikacja');
    expect(appGroup({ app: 'X', pkg: 'com.atebits.Tweetie2' })).toBe('Social');
    expect(appGroup({ app: 'YouTube', pkg: 'com.google.ios.youtube' })).toBe('Rozrywka');
    expect(appGroup({ app: 'Chrome', pkg: 'com.google.Chrome' })).toBe('Przeglądarka');
    expect(appGroup({ app: 'Google Maps', pkg: 'com.google.Maps' })).toBe('Narzędzia');
    expect(appGroup({ app: 'Atoll', pkg: 'com.example.atoll' })).toBe('Inne');
  });

  it('sumuje tę samą aplikację z obu urządzeń i sortuje grupy', () => {
    const groups = groupUsage([
      { date: '2026-12-12', device: 'iphone', total_minutes: 40, apps: [{ app: 'Claude', pkg: 'com.anthropic.claude', min: 10 }, { app: 'YouTube', pkg: 'com.google.ios.youtube', min: 30 }] },
      { date: '2026-12-12', device: 'mac', total_minutes: 50, apps: [{ app: 'Claude', pkg: 'com.anthropic.claudefordesktop', min: 50 }] },
    ]);
    expect(groups).toEqual([
      { name: 'Praca', minutes: 60, apps: ['Claude'] },
      { name: 'Rozrywka', minutes: 30, apps: ['YouTube'] },
    ]);
  });
});
