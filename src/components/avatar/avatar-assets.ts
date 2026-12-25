export const AVATAR_MODEL_URL = "/avatar/interviewer.glb";
export const LIPSYNC_WORKLET_URL = "/avatar/headworklet.min.mjs";
export const LIPSYNC_MODEL_URL = "/avatar/model-en-mixed.bin";

export const loadAvatarEngine = () => import("@/components/avatar/interviewer-engine");
export const loadLipsyncEngine = () => import("@met4citizen/headaudio/dist/headaudio.min.mjs");

/** Warm the browser cache so the interviewer appears quickly in the room. */
export function preloadInterviewerAvatar() {
  void loadAvatarEngine().catch(() => undefined);
  void loadLipsyncEngine().catch(() => undefined);
  void fetch(AVATAR_MODEL_URL).then((response) => response.arrayBuffer()).catch(() => undefined);
}
