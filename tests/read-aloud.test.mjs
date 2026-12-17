import { test } from "node:test";
import assert from "node:assert/strict";
import { pickVoice, primaryLanguage, speechText } from "../lib/read-aloud.ts";

const voice = (lang, localService, isDefault = false, name = `${lang}-${localService}-${isDefault}`) => ({ lang, localService, default: isDefault, name });

test("only a voice on this device is picked; network voices only = no voice", () => {
  assert.equal(pickVoice([voice("en-US", false, true), voice("en-GB", false)], "en"), null);
  const local = voice("en-GB", true);
  assert.equal(pickVoice([voice("en-US", false, true), local], "en"), local);
});

test("the voice speaks the page language: Indonesian is not Malay", () => {
  assert.equal(pickVoice([voice("id-ID", true, true)], "ms"), null);
  const malay = voice("ms-MY", true);
  assert.equal(pickVoice([voice("id-ID", true, true), malay], "ms"), malay);
  assert.equal(pickVoice([voice("en-US", true)], "ms"), null);
});

test("en-US and en_US are both English, and the device default comes first", () => {
  assert.equal(primaryLanguage("en_US"), "en");
  assert.equal(primaryLanguage("EN-us"), "en");
  const first = voice("en_US", true);
  const deflt = voice("en-US", true, true);
  assert.equal(pickVoice([first], "en"), first);
  assert.equal(pickVoice([first, deflt], "en"), deflt);
  assert.equal(pickVoice([first, voice("en-AU", true)], "en"), first);
});

test("no voices, or no language, = no voice", () => {
  assert.equal(pickVoice([], "en"), null);
  assert.equal(pickVoice([voice("en-US", true, true)], ""), null);
});

test("the text read is the heading and the sentences, each ending in a stop", () => {
  assert.equal(speechText(["Leave your bag", "Walk to the door. "]), "Leave your bag. Walk to the door.");
  assert.equal(speechText(["Ready?", "", "Go: now"]), "Ready? Go: now.");
});
