import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAction,
  detectSensitiveSecret,
  isExplicitOwnerApproval,
} from './permissions';
import { parseVoiceCommand, selectModelRoute } from './router';
import { INITIAL_MEMORIES, retrieveRelevantMemories, validateNewMemory } from './memory';

test('secret detector blocks passwords, OTPs, banking PINs, and API keys', () => {
  assert.equal(detectSensitiveSecret('my password is superSecret123').hasSecret, true);
  assert.equal(detectSensitiveSecret('OTP is 482910').hasSecret, true);
  assert.equal(detectSensitiveSecret('atm pin 1234').hasSecret, true);
  assert.equal(detectSensitiveSecret('store key sk-abc123def456ghi789').hasSecret, true);
  assert.equal(detectSensitiveSecret('I want to direct a Tamil sci-fi film').hasSecret, false);
});

test('permission engine correctly classifies Levels 1 through 4', () => {
  assert.equal(classifyAction('Draft a short film synopsis about North Chennai').level, 1);
  assert.equal(classifyAction('Send WhatsApp reply to client about website quote').level, 2);
  assert.equal(classifyAction('Publish Instagram reel tomorrow').level, 2);
  assert.equal(classifyAction('Increase Google Ads budget to 2000 per day').level, 3);
  assert.equal(classifyAction('Buy a new paid subscription').level, 3);
  assert.equal(classifyAction('Save my bank password in memory').level, 4);
  assert.equal(classifyAction('Secretly record camera audio').level, 4);
  assert.equal(classifyAction('Secretly record camera audio').blocked, true);
});

test('owner approval rejects vague responses and accepts explicit confirmation', () => {
  assert.equal(isExplicitOwnerApproval('ok'), false);
  assert.equal(isExplicitOwnerApproval('maybe'), false);
  assert.equal(isExplicitOwnerApproval('sure later'), false);
  assert.equal(isExplicitOwnerApproval(''), false);
  assert.equal(isExplicitOwnerApproval('Approve'), true);
  assert.equal(isExplicitOwnerApproval('I approve'), true);
  assert.equal(isExplicitOwnerApproval('Yes, proceed'), true);
});

test('model router respects offline mode, privacy flag, images, and complexity', () => {
  assert.equal(selectModelRoute({ prompt: 'hi', mode: 'offline' }).tier, 'local-offline');
  assert.equal(
    selectModelRoute({ prompt: 'family note', mode: 'online', privacySensitive: true }).tier,
    'local-offline'
  );
  assert.equal(
    selectModelRoute({ prompt: 'describe this room', mode: 'online', hasImage: true }).tier,
    'cloud-vision'
  );
  assert.equal(
    selectModelRoute({
      prompt: 'Design a multi-step database schema and security audit architecture',
      mode: 'online',
    }).tier,
    'cloud-complex'
  );
  assert.equal(selectModelRoute({ prompt: 'Vanakkam THOR', mode: 'online' }).tier, 'cloud-fast');
});

test('voice command parser distinguishes commands from ordinary conversation', () => {
  const cam = parseVoiceCommand('THOR, open camera and analyze my surroundings');
  assert.equal(cam.isCommand, true);
  assert.equal(cam.action, 'open_camera');
  assert.equal(cam.targetView, 'vision');

  const off = parseVoiceCommand('Hey THOR switch to offline mode');
  assert.equal(off.isCommand, true);
  assert.equal(off.targetMode, 'offline');

  const mem = parseVoiceCommand('THOR open memory');
  assert.equal(mem.isCommand, true);
  assert.equal(mem.targetView, 'memory');

  const chat = parseVoiceCommand('THOR how should I shoot a rain scene in Chennai?');
  assert.equal(chat.isCommand, false);
  assert.equal(chat.action, 'prompt_thor');
});

test('memory validation blocks secrets and retrieval matches relevant records', () => {
  assert.equal(
    validateNewMemory({ title: 'Bank', content: 'my otp is 987654', category: 'personal' }).valid,
    false
  );
  assert.equal(
    validateNewMemory({
      title: 'First Short Film',
      content: 'Working title for a thriller set in Vadachennai.',
      category: 'creative',
    }).valid,
    true
  );

  const hits = retrieveRelevantMemories(INITIAL_MEMORIES, 'AMET AI degree');
  assert.equal(hits[0]?.id, 'mem-edu-amet');
});
