// Makes the checked-out app show a sample day instead of asking Screen Time, which does not work in a simulator.
// Only for the screenshot workflow: run it on a throwaway checkout and never commit the result.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../modules/still-tracker/screenTime.ts', import.meta.url);
const source = readFileSync(file, 'utf8');
const marker = 'export const screenTime: ScreenTimeNative | null =';
if (source.split(marker).length !== 2) throw new Error('screenTime.ts changed; update this script');

// Minutes, from six days ago until today. Quarter-hours, like the real counts.
const week = [165, 210, 120, 90, 180, 240, 135];
const sample = `
const sampleWeek = ${JSON.stringify(week)};
export const screenTime: ScreenTimeNative | null = {
  async getSnapshot() {
    const now = new Date();
    const history: Record<string, number> = {};
    sampleWeek.forEach((minutes, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (sampleWeek.length - 1 - i));
      const pad = (n: number) => String(n).padStart(2, '0');
      history[d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())] = minutes;
    });
    return {
      authorization: 'approved', monitoring: true, leaves: ${week.at(-1) / 15}, apps: 4, categories: 1,
      config: '15 min x 96, sample', history, log: [], notifications: true, live: true, liveSupported: true,
    };
  },
  async requestAuthorization() { return 'approved'; },
  async presentAppPicker() { return false; },
  async startMonitoring() {},
  async stopMonitoring() {},
  async setNotifications(enabled) { return enabled; },
  async setLive() {},
  async refreshSurfaces() {},
};
`;
writeFileSync(file, source.slice(0, source.indexOf(marker)) + sample.trimStart());
