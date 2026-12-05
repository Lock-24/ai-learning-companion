import { describe, expect, it } from 'vitest';
import { mapMediaDeviceError, mapSpeechError } from '../src/hooks/useSpeechRecognition';

describe('Speech Recognition & MediaDevices Helpers', () => {
  it('maps MediaDevices permission and hardware errors to clear user messages', () => {
    const denied = new Error('Permission denied');
    denied.name = 'NotAllowedError';
    expect(mapMediaDeviceError(denied)).toContain('permission was denied');

    const notFound = new Error('No mic');
    notFound.name = 'NotFoundError';
    expect(mapMediaDeviceError(notFound)).toContain('No microphone was detected');

    const notReadable = new Error('In use');
    notReadable.name = 'NotReadableError';
    expect(mapMediaDeviceError(notReadable)).toContain('in use by another app');

    const security = new Error('Insecure');
    security.name = 'SecurityError';
    expect(mapMediaDeviceError(security)).toContain('HTTPS');
  });

  it('maps Web Speech API error codes and ignores benign no-speech/aborted', () => {
    expect(mapSpeechError('not-allowed')).toContain('permission was denied');
    expect(mapSpeechError('service-not-allowed')).toContain('permission was denied');
    expect(mapSpeechError('audio-capture')).toContain('audio capture failed');
    expect(mapSpeechError('network')).toContain('network error');
    expect(mapSpeechError('no-speech')).toBeNull();
    expect(mapSpeechError('aborted')).toBeNull();
  });
});
