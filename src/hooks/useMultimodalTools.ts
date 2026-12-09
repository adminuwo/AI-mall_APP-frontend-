import { useState } from 'react';
import { imageApi, pdfApi, videoApi, voiceApi } from '../services/aiMallApi';

/**
 * Hook wrapping multimodal AI Mall utility endpoints (/voice, /image, /video, /pdf)
 * with loading and error state for Chat and Agent screens.
 */
export function useMultimodalTools() {
  const [busyTool, setBusyTool] = useState<
    'voice' | 'image' | 'video' | 'pdf' | null
  >(null);
  const [toolError, setToolError] = useState<string | null>(null);

  const runVoice = async (
    payload: Record<string, unknown>,
    subPath = '/transcribe'
  ) => {
    try {
      setBusyTool('voice');
      setToolError(null);
      return await voiceApi.process(payload, subPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice request failed.';
      setToolError(msg);
      throw err;
    } finally {
      setBusyTool(null);
    }
  };

  const generateImage = async (prompt: string, subPath = '/generate') => {
    try {
      setBusyTool('image');
      setToolError(null);
      return await imageApi.generate({ prompt }, subPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image generation failed.';
      setToolError(msg);
      throw err;
    } finally {
      setBusyTool(null);
    }
  };

  const generateVideo = async (prompt: string, subPath = '/generate') => {
    try {
      setBusyTool('video');
      setToolError(null);
      return await videoApi.generate({ prompt }, subPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video generation failed.';
      setToolError(msg);
      throw err;
    } finally {
      setBusyTool(null);
    }
  };

  const analyzePdf = async (
    payload: Record<string, unknown>,
    subPath = '/analyze'
  ) => {
    try {
      setBusyTool('pdf');
      setToolError(null);
      return await pdfApi.analyze(payload, subPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF analysis failed.';
      setToolError(msg);
      throw err;
    } finally {
      setBusyTool(null);
    }
  };

  return {
    busyTool,
    toolError,
    runVoice,
    generateImage,
    generateVideo,
    analyzePdf,
  };
}

