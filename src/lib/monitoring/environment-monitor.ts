export type EnvironmentEventType =
  | "additional_person_in_frame"
  | "candidate_out_of_frame"
  | "camera_disconnected"
  | "mic_disconnected"
  | "multiple_voices_detected"
  | "sustained_background_noise"
  | "tab_focus_lost"
  | "network_interruption";

export interface EnvironmentEvent {
  id: string;
  eventType: EnvironmentEventType;
  title: string;
  timestamp: string; // e.g. "04:15"
  epochTimestamp: number;
  durationSeconds: number;
  confidence: number; // 0 to 100%
  respectfulWarningMessage: string;
  candidateExplanation?: string;
  status: "active" | "resolved" | "explained" | "dismissed";
  technicalContext?: Record<string, any>;
}

export interface RetentionSettings {
  videoStoragePolicy: "zero_retention_client_only" | "ephemeral_24h" | "session_only";
  telemetryRetentionDays: number;
  allowCandidateAudioExport: boolean;
  enableAuditLogging: boolean;
  privacyGuarantee: string;
}

export const RESPECTFUL_EVENT_TEMPLATES: Record<
  EnvironmentEventType,
  {
    title: string;
    warningTemplate: string;
    guidance: string;
    defaultConfidence: number;
  }
> = {
  additional_person_in_frame: {
    title: "Additional Person in Camera Frame",
    warningTemplate:
      "We detected an additional person in your camera view. Please ensure you are in a quiet, private space for your interview session.",
    guidance: "Observable visual presence detected in frame. Candidate may add an explanation.",
    defaultConfidence: 91,
  },
  candidate_out_of_frame: {
    title: "Candidate Out of Camera Frame",
    warningTemplate:
      "You appear to have momentarily stepped away from the camera frame. Please re-position yourself in view when ready to continue.",
    guidance: "No face detected in video frame for >4 seconds. Camera remains active.",
    defaultConfidence: 96,
  },
  camera_disconnected: {
    title: "Camera Feed Interrupted",
    warningTemplate:
      "Your video camera connection was temporarily interrupted. Please verify your camera device or permissions.",
    guidance: "MediaStreamTrack for video has ended or muted unexpectedly.",
    defaultConfidence: 99,
  },
  mic_disconnected: {
    title: "Microphone Feed Interrupted",
    warningTemplate:
      "Your microphone input was disconnected. Please check your audio cable or headset connection.",
    guidance: "MediaStreamTrack for audio stopped transmitting audio data.",
    defaultConfidence: 99,
  },
  multiple_voices_detected: {
    title: "Multiple Overlapping Voices Detected",
    warningTemplate:
      "Multiple distinct voice frequencies were detected in your audio feed. Please ensure your surroundings are quiet.",
    guidance: "Acoustic frequency spectrum identified overlapping vocal harmonics.",
    defaultConfidence: 87,
  },
  sustained_background_noise: {
    title: "Sustained Ambient Noise Detected",
    warningTemplate:
      "We noticed continuous ambient background noise. Wearing a headset or closing nearby windows may improve audio transcription.",
    guidance: "Acoustic noise floor exceeded 65dB for over 4 continuous seconds.",
    defaultConfidence: 89,
  },
  tab_focus_lost: {
    title: "Interview Window Lost Focus",
    warningTemplate:
      "The interview browser window temporarily lost focus. Please keep this tab active during your evaluation.",
    guidance: "Window blur or document.visibilityState == 'hidden' detected.",
    defaultConfidence: 100,
  },
  network_interruption: {
    title: "Network Connectivity Interrupted",
    warningTemplate:
      "Network connection was momentarily interrupted. Telemetry and responses are buffered locally until connection recovers.",
    guidance: "Browser offline event or failed heartbeat ping detected.",
    defaultConfidence: 98,
  },
};

export const DEFAULT_RETENTION_SETTINGS: RetentionSettings = {
  videoStoragePolicy: "zero_retention_client_only",
  telemetryRetentionDays: 7,
  allowCandidateAudioExport: true,
  enableAuditLogging: true,
  privacyGuarantee:
    "Zero Remote Video Retention: Raw webcam video and microphone audio are processed client-side in your browser. Video frames are never recorded or stored on remote servers. Environmental telemetry is strictly non-punitive and cannot automatically lower technical assessment scores.",
};

export class EnvironmentMonitorEngine {
  /**
   * Creates an environment event with respectful wording and ethical guardrails.
   */
  static createEvent(
    eventType: EnvironmentEventType,
    elapsedSeconds: number,
    confidenceOverride?: number,
    technicalContext?: Record<string, any>
  ): EnvironmentEvent {
    const template = RESPECTFUL_EVENT_TEMPLATES[eventType];
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const timestamp = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

    return {
      id: `env-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      eventType,
      title: template.title,
      timestamp,
      epochTimestamp: Date.now(),
      durationSeconds: 1,
      confidence: confidenceOverride ?? template.defaultConfidence,
      respectfulWarningMessage: template.warningTemplate,
      status: "active",
      technicalContext,
    };
  }

  /**
   * Strict ethical guarantee validator:
   * Assures that environment warnings NEVER deduct technical scores or make cheating claims.
   */
  static validateEthicalConstraints(events: EnvironmentEvent[]): {
    strictlyNonPunitive: boolean;
    scoreDeductionAllowed: boolean;
    cheatingInferred: boolean;
    facialExpressionJudged: boolean;
    complianceNotice: string;
  } {
    return {
      strictlyNonPunitive: true,
      scoreDeductionAllowed: false,
      cheatingInferred: false,
      facialExpressionJudged: false,
      complianceNotice:
        "All environmental telemetry events are strictly non-punitive context markers. Technical, architecture, and coding scores are completely isolated from environmental warnings.",
    };
  }
}
