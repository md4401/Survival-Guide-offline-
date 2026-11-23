import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { PLAY } from '../src/lib/store';

describe('store builds', () => {
  it('the default build is the sideload one', () => { expect(PLAY).toBe(false); });
  it('the Google Play workflow strips restricted permissions and needs signing secrets', () => {
    const w = fs.readFileSync('.github/workflows/play.yml', 'utf8');
    expect(w).toContain('SEND_SMS'); expect(w).toContain('STORE: play'); expect(w).toContain('ANDROID_KEYSTORE_B64'); expect(w).toContain('bundleRelease');
  });
  it('the manifest never asks for install-packages or background location', () => {
    const m = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(m).not.toContain('REQUEST_INSTALL_PACKAGES'); expect(m).not.toContain('ACCESS_BACKGROUND_LOCATION');
  });
  it('Play assets exist with the required sizes', () => {
    for (const l of ['en', 'pt']) { const f = fs.readFileSync(`store/play/${l}/feature-graphic.png`); expect(f.readUInt32BE(16)).toBe(1024); expect(f.readUInt32BE(20)).toBe(500); const p = fs.readFileSync(`store/play/${l}/phone-1-home.png`); expect(p.readUInt32BE(16)).toBe(1080); expect(p.readUInt32BE(20)).toBe(2160); }
    const i = fs.readFileSync('store/play/icon-512.png'); expect(i.readUInt32BE(16)).toBe(512); expect(i.readUInt32BE(20)).toBe(512);
  });
});
