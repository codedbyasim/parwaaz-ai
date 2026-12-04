import assert from "node:assert/strict";
import test from "node:test";
import type { GoogleGenAI } from "@google/genai";
import { geminiModel, geminiMode, getClient } from "./gemini";
import { describeUpload } from "./storage";

const TOUCHED = [
  "GOOGLE_GENAI_USE_VERTEXAI",
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GEMINI_MODEL",
  "GOOGLE_CLOUD_PROJECT",
  "GOOGLE_CLOUD_LOCATION",
  "DATABASE_URL",
  "BLOB_READ_WRITE_TOKEN",
] as const;

type Probe = GoogleGenAI & {
  apiClient: {
    getBaseUrl(): string;
    getApiVersion(): string;
    isVertexAI(): boolean;
  };
};

function snapshot(): Record<(typeof TOUCHED)[number], string | undefined> {
  return Object.fromEntries(TOUCHED.map((key) => [key, process.env[key]])) as Record<
    (typeof TOUCHED)[number],
    string | undefined
  >;
}

function restore(saved: Record<(typeof TOUCHED)[number], string | undefined>) {
  for (const key of TOUCHED) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

function clearGeminiEnv() {
  for (const key of TOUCHED) delete process.env[key];
}

test("Gemini client follows express mode, the API key, then the project", () => {
  const saved = snapshot();
  try {
    clearGeminiEnv();
    process.env.GEMINI_MODEL = "  ";
    assert.equal(geminiModel(), "gemini-3.5-flash");
    assert.equal(geminiMode(), null);
    assert.equal(getClient(), null);

    process.env.GEMINI_MODEL = "gemini-3-flash-preview";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GOOGLE_CLOUD_LOCATION = "us-central1";
    assert.equal(geminiModel(), "gemini-3-flash-preview");
    assert.equal(geminiMode(), "api-key");
    const api = getClient() as Probe | null;
    assert.ok(api);
    assert.equal(api.vertexai, false);
    assert.equal(api.apiClient.isVertexAI(), false);
    assert.match(api.apiClient.getBaseUrl(), /generativelanguage\.googleapis\.com/);

    process.env.GOOGLE_GENAI_USE_VERTEXAI = "true";
    process.env.GOOGLE_CLOUD_PROJECT = "should-not-win";
    assert.equal(geminiMode(), "vertex-express");
    const express = getClient() as Probe | null;
    assert.ok(express);
    assert.equal(express.vertexai, true);
    assert.equal(express.apiClient.isVertexAI(), true);
    assert.match(express.apiClient.getBaseUrl(), /^https:\/\/aiplatform\.googleapis\.com\/?$/);
    assert.equal(express.apiClient.getApiVersion(), "v1");
    assert.doesNotMatch(express.apiClient.getBaseUrl(), /generativelanguage/);

    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;
    process.env.GOOGLE_CLOUD_PROJECT = "parwaaz-project";
    process.env.GOOGLE_CLOUD_LOCATION = "us-central1";
    assert.equal(geminiMode(), "vertex");
    const project = getClient() as Probe | null;
    assert.ok(project);
    assert.equal(project.vertexai, true);
    assert.match(project.apiClient.getBaseUrl(), /us-central1-aiplatform\.googleapis\.com/);
  } finally {
    restore(saved);
  }
});

test("DATABASE_URL keeps uploads in memory", async () => {
  const saved = snapshot();
  try {
    clearGeminiEnv();
    process.env.DATABASE_URL = "postgres://user:pass@ep-example.neon.tech/neondb?sslmode=require";
    const stored = await describeUpload("statement.pdf", Buffer.from("%PDF-1.4"), "application/pdf");
    assert.equal(stored.storage, "memory");
    assert.equal(stored.bytes, 8);
    assert.match(stored.sha256, /^[a-f0-9]{64}$/);
    assert.equal(stored.name, "statement.pdf");
  } finally {
    restore(saved);
  }
});
