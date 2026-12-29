/**
 * ============================================================================
 * PaceIQ Sri Lanka — Exploratory 2D Fast-Bowling Front-Knee Biomechanics Lab
 * File: app.js
 * Description:
 *   Browser-based MediaPipe Pose inference, pixel-accurate `object-contain`
 *   canvas projection, true video pixel 2D knee-angle computation, >= 0.60
 *   joint visibility gating, frame-by-frame transport, four-phase detection and
 *   manual verification, Over 1 vs. Over 6 spell tracker, sagittal-plane exports
 *   reporting, and EN / සිංහල localization.
 *
 * Scientific Scope:
 *   Exploratory 2D side-on visual coaching inspector in projected video pixel
 *   coordinates. Descriptive kinematics only; non-diagnostic.
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ==========================================================================
  // 1. CONSTANTS & BIOMECHANICS CONFIGURATION
  // ==========================================================================
  const CONFIG = {
    FPS: 30,
    FRAME_DURATION: 1 / 30,
    VISIBILITY_THRESHOLD: 0.60,
    SAMPLE_VIDEO_URL: './assets/sample-bowling.mp4',
    MEDIAPIPE_BASE_URL: 'https://cdn.jsdelivr.net/npm/@mediapipe/pose/',
    CSV_FILENAME: 'paceiq_sri_lanka_spell_data.csv',
    BIOMECH_STORAGE_KEY: 'paceiq_biomech_logs_v2',
    LEG_LANDMARKS: {
      left: { hip: 23, knee: 25, ankle: 27 },
      right: { hip: 24, knee: 26, ankle: 28 },
    },
    COLORS: {
      skeletonLine: 'rgba(148, 163, 184, 0.35)',
      skeletonDot: 'rgba(148, 163, 184, 0.55)',
      activeLegSegment: '#22D3EE',     // Lab Cyan
      activeLegJoint: '#F59E0B',       // Sri Lanka Gold/Amber
      lowVisSegment: 'rgba(244, 63, 94, 0.65)', // Muted Rose
      lowVisJoint: 'rgba(251, 113, 133, 0.85)',
      arcFill: 'rgba(245, 158, 11, 0.18)',
      arcStroke: '#F59E0B',
      pillBg: 'rgba(9, 13, 22, 0.90)',
      pillBorder: '#22D3EE',
      pillText: '#F8FAFC',
    },
  };

  // ==========================================================================
  // 2. BILINGUAL DICTIONARY (EN / සිංහල)
  // ==========================================================================
  const I18N = {
    en: {
      brandTitle: 'PaceIQ Sri Lanka',
      brandBadge: '2D BOWLING LAB',
      brandSubtitle: '2D Fast-Bowling Biomechanics Lab',
      btnSampleVideo: 'Load Sample Video',
      btnSampleShort: '▶ Sample',
      btnUploadShort: '⇧ Upload',
      tabBiomechShort: '2D Lab',
      tabHistoryShort: 'History & Method',
      remarkRelMini: 'Rel',
      remarkFtMini: 'FT',
      btnResetMini: 'Reset',
      btnExportCsvShort: 'CSV',
      btnExportPdfShort: 'PDF',
      clearSessionShort: 'Clear',
      btnUploadVideo: 'Upload Video',
      btnLegLeft: 'Left Leg',
      btnLegRight: 'Right Leg',
      canvasPhaseReady: 'READY • SIDE-ON VIEW',
      canvasPlaying: 'PLAYING',
      canvasInspect: 'INSPECT • FRAME {frame}',
      lowVisibilityBanner: 'LOW JOINT VISIBILITY (< 0.60) — MEASUREMENT WITHHELD',
      cameraAngleWarning: 'NON-SIDE-ON CAMERA ANGLE — 2D ANGLES REQUIRE 90° SIDE VIEW',
      emptyStateTitle: 'Exploratory 2D Side-On Bowling Inspector',
      emptyStateDesc:
        'Load the sample fast-bowling clip or upload a side-on delivery video to inspect front-knee angles frame-by-frame in 2D pixel space.',
      btnEmptySample: 'Load Sample Bowling Clip',
      scrubberLabel: 'Video Timeline Scrubber',
      btnPrevFrame: '◄ 1F',
      remarkReleaseShort: 'Release',
      remarkFTShort: 'Follow-Through',
      phaseLegendText: 'Knee large · T trunk · H hip',
      phaseBfcBaseline: 'Baseline',
      deltaFromBfc: 'from BFC',
      deltaFromFfc: 'from FFC',
      deltaFromRel: 'from REL',
      overSelectShort: 'Over',
      ballNumberShort: 'Ball',
      spellMetricCol: 'Average angle',
      spellRowKnee: 'Front knee at FFC',
      spellRowTrunk: 'Trunk lean at release',
      spellRowHip: 'Front hip at FFC',
      toggleBallLog: 'Inspect individual logged balls',
      driftNearErrorNote: 'Knee drift ({value}) is within the ±5.8° error target. Check the frames before acting.',
      driftExceedsErrorNote: 'Knee drift ({value}) exceeds the ±5.8° target — inspect FFC frames for fatigue change.',
      btnPlay: 'Play',
      btnPause: 'Pause',
      btnNextFrame: '1F ►',
      speedLabel: 'Speed',
      fpsLabel: 'FPS',
      btnLockBowler: 'Lock Target Bowler',
      btnLockBowlerSelecting: 'Tap Bowler in Video…',
      btnLockBowlerRelock: 'Re-Lock Bowler',
      btnClearBowlerLock: 'Clear Lock',
      bowlerLockIdle: 'Multi-player guard: Click "Lock Target Bowler" and tap the bowler',
      bowlerLockSelecting: 'Click directly on the bowler in the video frame to isolate them',
      bowlerLockActive: 'Target bowler locked • Other players excluded via ROI tracking',
      scanPass1Progress: 'Pass 1/2: Locating bowling delivery… {percent}%',
      scanPass2Progress: 'Pass 2/2: Precision 1-frame phase scan… {percent}%',
      btnAutoDetectPhases: 'Auto-Detect 4 Phases',
      phaseScanProgressLabel: 'Phase scan progress',
      phaseNavigationLabel: 'Delivery phase navigation',
      phaseActionBFC: 'BFC',
      phaseActionFFC: 'FFC',
      phaseActionRelease: 'REL',
      phaseActionFT: 'FT',
      remarkLabel: 'Set Current Frame As:',
      remarkBFC: 'Re-Mark BFC',
      remarkFFC: 'Re-Mark FFC',
      remarkRelease: 'Re-Mark Release',
      remarkFT: 'Re-Mark FT',
      badgeAuto: 'AUTO',
      badgeVerified: 'VERIFIED',
      scanProgressIdle: 'Scanning delivery phases… {percent}%',
      scanNoVideo: 'Load a video before scanning phases',
      scanPoseUnavailable: 'Pose engine is unavailable; phase scan could not start',
      scanNoValidFrames: 'No frames passed the ≥ 0.60 front-leg visibility guard',
      scanFailed: 'Phase scan failed; try again or mark frames manually',
      scanComplete: 'Phase scan complete • Review AUTO phases and re-mark if needed',
      toastScanDone: 'Done • 4 Phases Detected',
      btnResetClipMarks: 'Reset Clip Marks',
      phaseBFCName: 'BFC · Back Foot Contact',
      phaseFFCName: 'FFC · Front Foot Contact',
      phaseReleaseName: 'Release · Ball Release',
      phaseFTName: 'FT · Follow-Through',
      phaseTLabel: 'T',
      phaseHLabel: 'H',
      phaseBFCFrameEmpty: 'BFC —',
      phaseFFCFrameEmpty: 'FFC —',
      phaseReleaseFrameEmpty: 'REL —',
      phaseFTFrameEmpty: 'FT —',
      phaseCanvasBFC: 'BFC • FRAME {frame}',
      phaseCanvasFFC: 'FFC • FRAME {frame}',
      phaseCanvasRelease: 'RELEASE • FRAME {frame}',
      phaseCanvasFT: 'FOLLOW-THROUGH • FRAME {frame}',
      keyPhaseDeltasTitle: 'KEY PHASE DELTAS',
      deltaBFCFFCLabel: 'BFC → FFC · Landing',
      deltaFFCReleaseLabel: 'FFC → Release · Bracing / Flexion',
      deltaReleaseFTLabel: 'Release → FT · Follow-Through',
      cardSelectedFrameTitle: 'SELECTED FRAME METRICS',
      liveTelemetryTag: '2D PIXEL',
      jointVisibilityLabel: 'Joint Visibility',
      activeLegTitle: 'Active Leg',
      poseStatusWaiting: 'Waiting for video • Load sample or upload clip',
      cardPhaseSummaryTitle: 'FOUR-PHASE DELIVERY SUMMARY',
      ffcColLabel: 'Front Foot (FFC)',
      releaseColLabel: 'Release',
      deltaColLabel: 'Change (Δ)',
      deltaSubLabel: 'Release − FFC',
      cardSpellTrackerTitle: 'OVER 1 VS. OVER 6 SPELL TRACKER',
      overSelectLabel: 'Spell Over',
      over1Option: 'Over 1',
      over6Option: 'Over 6',
      ballNumberLabel: 'Ball #',
      btnLogDelivery: 'Log Ball',
      over1AvgLabel: 'Over 1 Avg',
      over6AvgLabel: 'Over 6 Avg',
      overDiffLabel: 'Difference',
      thOver: 'Over',
      thBall: 'Ball',
      thBfc: 'BFC K/T/H',
      thFfc: 'FFC K/T/H',
      thRelease: 'Release K/T/H',
      thFt: 'FT K/T/H',
      thDelta: 'Δ°',
      cardEvidenceTitle: 'MEASUREMENT EVIDENCE & SCIENTIFIC SCOPE',
      evidenceVisibilityKey: 'Visibility Guard',
      evidenceCoordKey: 'Coordinate Space',
      evidenceCoordVal: 'True Video Pixels',
      evidenceKinoveaKey: 'Kinovea Validation Baseline',
      scientificDisclaimer:
        'Exploratory 2D side-on visual coaching inspector in projected video pixel coordinates. Joint landmarks with visibility below 0.60 are automatically withheld as “—”. Descriptive kinematics only; non-diagnostic and outside formal regulatory compliance or causal performance attribution.',
      btnExportCsv: 'Export CSV',
      btnExportPdf: 'PDF Report',
      // Dynamic runtime messages
      legLeftShort: 'Left',
      legRightShort: 'Right',
      tabBiomech: '2D Biomechanics Lab',
      tabHistory: 'History & Methodology',
      metricKnee: 'Front Knee',
      metricTrunk: 'Trunk Lean',
      metricHip: 'Front Hip',
      kneeAngleHelper: 'Front Knee (180° = fully extended / braced)',
      trunkAngleHelper: 'Trunk Lean (0° = upright)',
      hipAngleHelper: 'Front Hip Angle (Shoulder → Hip → Knee)',
      descriptorUnavailable: 'Kinematic descriptor: —',
      descriptorExtended: 'Extended / Braced',
      descriptorModerate: 'Moderate Flexion',
      descriptorFlexed: 'Flexed / Bent',
      descriptorTrunkUpright: 'Upright Trunk',
      descriptorTrunkModerate: 'Moderate Forward Lean',
      descriptorTrunkDeep: 'Deep Forward Flexion',
      descriptorHipOpen: 'Open / Extended Hip',
      descriptorHipAthletic: 'Athletic Hip Hinge',
      descriptorHipDeep: 'Deep Hip Flexion',
      metricKneeShort: 'Knee',
      metricTrunkShort: 'Trunk',
      metricHipShort: 'Hip',
      baselineDriftEmpty: 'Baseline drift (Over 6 − Over 1): —°',
      baselineDrift: 'Baseline drift (Over 6 − Over 1): {value}',
      thTrunk: 'Trunk°',
      thHip: 'Hip°',
      thFfcTrunk: 'FFC T°',
      thFfcHip: 'FFC H°',
      thReleaseTrunk: 'Rel T°',
      thReleaseHip: 'Rel H°',
      clearSession: 'Clear Session',
      confirmClearSession: 'Clear all saved biomechanics deliveries for this session?',
      historyTitle: 'Saved Sessions Dashboard',
      exportAllJson: 'Export All Data (JSON)',
      savedBiomechTitle: 'Biomechanics Deliveries',
      methodTitle: 'Scientific Methodology, Validity & Limitations',
      methodGoniometry: '2D Sagittal-Plane Goniometry: True-pixel vector angle math (acos) is used for Front Knee, Trunk Lean and Front Hip, avoiding aspect-ratio distortion.',
      methodGuard: 'Measurement Reliability Guard: Each metric requires all landmarks at visibility ≥ 0.60; unreliable frames are withheld (—°). FFC and Release are manually verified frame-by-frame.',
      methodScope: 'Explicit 2D Scope & Excluded Metrics: Elbow legality testing (ICC 15°), 3D trunk/shoulder rotation, and uncalibrated ground-distance stride length are excluded; accurate measurement requires calibrated 3D optical motion capture (e.g. 250Hz+ multi-camera systems), not single-camera 30fps 2D video.',
      historyEmpty: 'No saved records yet.',
      deleteRecord: 'Delete',
      historyOverBall: 'Over {over}, Ball {ball}',
      jsonExported: 'All PaceIQ data exported as JSON.',
      storageLoadError: 'Saved data could not be read; check browser storage settings.',
      storageSaveError: 'Changes are in this session but could not be saved to browser storage.',
      kinematicPrefix: 'Kinematic descriptor:',
      statusPoseLocked: 'Pose locked • Front knee metric usable (2D pixel space)',
      statusMetricLocked: 'Selected sagittal metric usable (2D pixel space)',
      statusLowVis: 'Low joint visibility (< 0.60) • Measurement withheld',
      statusNoPose: 'No bowler skeleton detected • Measurement withheld',
      statusSampleMissing:
        'Sample clip not found at assets/sample-bowling.mp4 • Add file or click Upload Video',
      statusLoadingSample: 'Loading sample bowling clip (assets/sample-bowling.mp4)…',
      statusVideoReady: 'Video ready • Scrub or step frames to inspect front knee',
      statusMarkBlocked: 'Cannot mark frame • Joint visibility must be >= 0.60',
      statusNeedVideo: 'Load a sample or local video before marking frames',
      statusFfcMarked: 'Front Foot Contact marked',
      statusReleaseMarked: 'Ball Release marked',
      statusBfcMarked: 'Back Foot Contact marked',
      statusFtMarked: 'Follow-Through marked',
      statusMarksReset: 'Current clip phase marks reset',
      statusSameFrameNote: 'Note: FFC and Release are on the same frame',
      statusLogBlocked: 'Mark at least one delivery phase before logging a ball',
      statusDeliveryLogged: 'Delivery logged to spell tracker',
      statusExportEmpty: 'No deliveries logged yet • Log at least 1 ball before exporting',
      statusCsvExported: 'Sagittal-plane CSV downloaded (paceiq_sri_lanka_spell_data.csv)',
      statusPopupBlocked: 'Popup blocked • Allow popups to open the print PDF report',
      statusPoseUnavailable: 'MediaPipe Pose CDN failed to load • Check internet connection',
      ballsLoggedSuffix: 'balls logged',
      ballLoggedSingular: 'ball logged',
    },
    si: {
      brandTitle: 'PaceIQ ශ්‍රී ලංකා',
      brandBadge: '2D පන්දු යැවීමේ විද්‍යාගාරය',
      brandSubtitle: '2D වේග පන්දු ජෛව යාන්ත්‍රික විද්‍යාගාරය',
      btnSampleVideo: 'නියැදි වීඩියෝව පූරණය කරන්න',
      btnSampleShort: '▶ නියැදිය',
      btnUploadShort: '⇧ අප්ලෝඩ්',
      tabBiomechShort: '2D ලැබ්',
      tabHistoryShort: 'ඉතිහාසය',
      remarkRelMini: 'මුදා.',
      remarkFtMini: 'FT',
      btnResetMini: 'මකන්න',
      btnExportCsvShort: 'CSV',
      btnExportPdfShort: 'PDF',
      clearSessionShort: 'මකන්න',
      btnUploadVideo: 'වීඩියෝව උඩුගත කරන්න',
      btnLegLeft: 'වම් පාදය',
      btnLegRight: 'දකුණු පාදය',
      canvasPhaseReady: 'සූදානම් • පැති දසුන',
      canvasPlaying: 'ධාවනය වේ',
      canvasInspect: 'පරීක්ෂා කිරීම • රාමුව {frame}',
      lowVisibilityBanner: 'සන්ධි දෘශ්‍යතාව අඩුයි (< 0.60) — මිනුම අත්හිටුවා ඇත',
      cameraAngleWarning: '90° පැති කැමරා කෝණයක් නොවේ — 2D කෝණ නිවැරදි නොවිය හැක',
      emptyStateTitle: 'ගවේෂණාත්මක 2D පැති-දසුන් පන්දු යැවීමේ පරීක්ෂකය',
      emptyStateDesc:
        '2D පික්සල් අවකාශයේ රාමුවෙන්-රාමුව ඉදිරිපස දණහිස් කෝණ පරීක්ෂා කිරීමට නියැදි වීඩියෝව පූරණය කරන්න හෝ පැති-දසුන් වීඩියෝවක් උඩුගත කරන්න.',
      btnEmptySample: 'නියැදි පන්දු යැවීමේ වීඩියෝව පූරණය කරන්න',
      scrubberLabel: 'වීඩියෝ කාලරේඛා පාලකය',
      btnPrevFrame: '◄ 1F',
      remarkReleaseShort: 'මුදාහැරීම',
      remarkFTShort: 'පසු ගමන',
      phaseLegendText: 'දණහිස ප්‍රධාන · T උඩුකය · H උකුල',
      phaseBfcBaseline: 'මූලික අගය',
      deltaFromBfc: 'BFC සිට',
      deltaFromFfc: 'FFC සිට',
      deltaFromRel: 'REL සිට',
      overSelectShort: 'වාරය',
      ballNumberShort: 'පන්දුව',
      spellMetricCol: 'මධ්‍යන්‍ය කෝණය',
      spellRowKnee: 'FFC හි ඉදිරි දණහිස',
      spellRowTrunk: 'මුදාහැරීමේදී උඩුකය නැමීම',
      spellRowHip: 'FFC හි ඉදිරි උකුල',
      toggleBallLog: 'සටහන් කළ එක් එක් පන්දුව බලන්න',
      driftNearErrorNote: 'දණහිස් වෙනස ({value}) ±5.8° දෝෂ සීමාව තුළයි. තීරණ ගැනීමට පෙර රාමු පරීක්ෂා කරන්න.',
      driftExceedsErrorNote: 'දණහිස් වෙනස ({value}) ±5.8° සීමාව ඉක්මවයි — මහන්සිය නිසා වෙනස් වී ඇත්දැයි FFC රාමු බලන්න.',
      btnPlay: 'ධාවනය',
      btnPause: 'විරාමය',
      btnNextFrame: '1F ►',
      speedLabel: 'වේගය',
      fpsLabel: 'රාමු/තත්',
      btnLockBowler: 'පන්දු යවන්නා අගුලු දමන්න',
      btnLockBowlerSelecting: 'වීඩියෝවේ පන්දු යවන්නා මත ක්ලික් කරන්න…',
      btnLockBowlerRelock: 'නැවත තෝරන්න',
      btnClearBowlerLock: 'අගුල ඉවත් කරන්න',
      bowlerLockIdle: 'බහු-ක්‍රීඩක ආරක්ෂාව: "පන්දු යවන්නා අගුලු දමන්න" ඔබා අදාළ ක්‍රීඩකයා තෝරන්න',
      bowlerLockSelecting: 'අනෙක් ක්‍රීඩකයන් ඉවත් කිරීමට වීඩියෝවේ පන්දු යවන්නා මත ක්ලික් කරන්න',
      bowlerLockActive: 'පන්දු යවන්නා අගුලු දැමීය • අනෙක් ක්‍රීඩකයන් ස්වයංක්‍රීයව ඉවත් කෙරේ',
      scanPass1Progress: 'පියවර 1/2: පන්දු යැවීමේ මොහොත සොයමින්… {percent}%',
      scanPass2Progress: 'පියවර 2/2: නිවැරදි රාමු අදියර පරීක්ෂාව… {percent}%',
      btnAutoDetectPhases: 'අදියර 4 ස්වයංක්‍රීයව හඳුනාගන්න',
      phaseScanProgressLabel: 'අදියර පරීක්ෂාවේ ප්‍රගතිය',
      phaseNavigationLabel: 'පන්දු යැවීමේ අදියර තේරීම',
      phaseActionBFC: 'BFC',
      phaseActionFFC: 'FFC',
      phaseActionRelease: 'මුදාහැරීම',
      phaseActionFT: 'පසු ගමන',
      remarkLabel: 'වත්මන් රාමුව ලෙස සකසන්න:',
      remarkBFC: 'BFC නැවත සලකුණු කරන්න',
      remarkFFC: 'FFC නැවත සලකුණු කරන්න',
      remarkRelease: 'මුදාහැරීම නැවත සලකුණු කරන්න',
      remarkFT: 'FT නැවත සලකුණු කරන්න',
      badgeAuto: 'ස්වයං',
      badgeVerified: 'තහවුරු කළ',
      scanProgressIdle: 'පන්දු යැවීමේ අදියර හඳුනාගනිමින්… {percent}%',
      scanNoVideo: 'අදියර පරීක්ෂා කිරීමට පෙර වීඩියෝවක් පූරණය කරන්න',
      scanPoseUnavailable: 'Pose එන්ජිම නොමැත; අදියර පරීක්ෂාව ආරම්භ කළ නොහැක',
      scanNoValidFrames: 'ඉදිරි පාද දෘශ්‍යතා සීමාව ≥ 0.60 සපුරාලූ රාමු නොමැත',
      scanFailed: 'අදියර පරීක්ෂාව අසාර්ථකයි; නැවත උත්සාහ කරන්න හෝ රාමු අතින් සලකුණු කරන්න',
      scanComplete: 'අදියර පරීක්ෂාව අවසන් • AUTO අදියර සමාලෝචනය කර අවශ්‍ය නම් නැවත සලකුණු කරන්න',
      toastScanDone: 'අවසන් • අදියර 4 හඳුනාගත්තා',
      btnResetClipMarks: 'ක්ලිප් සලකුණු යළි පිහිටුවන්න',
      phaseBFCName: 'BFC · පසුපස පාද ස්පර්ශය',
      phaseFFCName: 'FFC · ඉදිරි පාද ස්පර්ශය',
      phaseReleaseName: 'මුදාහැරීම · පන්දුව මුදාහැරීම',
      phaseFTName: 'FT · පසු ගමන',
      phaseTLabel: 'T',
      phaseHLabel: 'H',
      phaseBFCFrameEmpty: 'BFC —',
      phaseFFCFrameEmpty: 'FFC —',
      phaseReleaseFrameEmpty: 'REL —',
      phaseFTFrameEmpty: 'FT —',
      phaseCanvasBFC: 'BFC • රාමුව {frame}',
      phaseCanvasFFC: 'FFC • රාමුව {frame}',
      phaseCanvasRelease: 'මුදාහැරීම • රාමුව {frame}',
      phaseCanvasFT: 'පසු ගමන • රාමුව {frame}',
      keyPhaseDeltasTitle: 'අදියර කෝණ වෙනස්කම්',
      deltaBFCFFCLabel: 'BFC → FFC · ගොඩබෑම',
      deltaFFCReleaseLabel: 'FFC → මුදාහැරීම · තදවීම / නැමීම',
      deltaReleaseFTLabel: 'මුදාහැරීම → FT · පසු ගමන',
      cardSelectedFrameTitle: 'තෝරාගත් රාමු මිනුම්',
      liveTelemetryTag: '2D පික්සල්',
      jointVisibilityLabel: 'සන්ධි දෘශ්‍යතාව',
      activeLegTitle: 'සක්‍රීය පාදය',
      poseStatusWaiting: 'වීඩියෝව සඳහා රැඳී සිටී • නියැදියක් පූරණය හෝ උඩුගත කරන්න',
      cardPhaseSummaryTitle: 'අදියර හතරේ පන්දු යැවීමේ සාරාංශය',
      ffcColLabel: 'ඉදිරි පාදය (FFC)',
      releaseColLabel: 'මුදාහැරීම',
      deltaColLabel: 'වෙනස (Δ)',
      deltaSubLabel: 'මුදාහැරීම − FFC',
      cardSpellTrackerTitle: 'පන්දුවාර 1 එදිරිව 6 සංසන්දනය',
      overSelectLabel: 'පන්දුවාරය',
      over1Option: 'පන්දුවාර 1',
      over6Option: 'පන්දුවාර 6',
      ballNumberLabel: 'පන්දුව #',
      btnLogDelivery: 'සටහන් කරන්න',
      over1AvgLabel: 'පන්දුවාර 1 මධ්‍ය.',
      over6AvgLabel: 'පන්දුවාර 6 මධ්‍ය.',
      overDiffLabel: 'වෙනස',
      thOver: 'වාරය',
      thBall: 'පන්දුව',
      thBfc: 'BFC K/T/H',
      thFfc: 'FFC K/T/H',
      thRelease: 'මුදාහැරීම K/T/H',
      thFt: 'FT K/T/H',
      thDelta: 'Δ°',
      cardEvidenceTitle: 'මිනුම් සාක්ෂි සහ විද්‍යාත්මක විෂය පථය',
      evidenceVisibilityKey: 'දෘශ්‍යතා සීමාව',
      evidenceCoordKey: 'ඛණ්ඩාංක අවකාශය',
      evidenceCoordVal: 'සත්‍ය වීඩියෝ පික්සල්',
      evidenceKinoveaKey: 'Kinovea සත්‍යාපන පදනම',
      scientificDisclaimer:
        'ප්‍රක්ෂේපිත 2D වීඩියෝ පික්සල් ඛණ්ඩාංකවල ගවේෂණාත්මක පැති-දසුන් පුහුණු පරීක්ෂකයකි. 0.60 ට අඩු දෘශ්‍යතාවක් ඇති සන්ධි ලකුණු ස්වයංක්‍රීයව “—” ලෙස අත්හිටුවනු ලැබේ. විස්තරාත්මක චලන විද්‍යාව පමණි; වෛද්‍ය රෝග විනිශ්චයක් හෝ නියාමන තීරණයක් නොවේ.',
      btnExportCsv: 'CSV අපනයනය කරන්න',
      btnExportPdf: 'PDF වාර්තාව',
      // Dynamic runtime messages
      legLeftShort: 'වම්',
      legRightShort: 'දකුණු',
      tabBiomech: '2D ජෛව යාන්ත්‍රික විද්‍යාගාරය',
      tabHistory: 'ඉතිහාසය සහ ක්‍රමවේදය',
      metricKnee: 'ඉදිරි දණහිස',
      metricTrunk: 'උඩුකය නැමීම',
      metricHip: 'ඉදිරි උකුල',
      kneeAngleHelper: 'ඉදිරි දණහිස (180° = සම්පූර්ණයෙන් දිගහැරුණු / තද කළ)',
      trunkAngleHelper: 'උඩුකය නැමීම (0° = කෙළින්)',
      hipAngleHelper: 'ඉදිරි උකුල් කෝණය (උරහිස → උකුල → දණහිස)',
      descriptorUnavailable: 'චලන විස්තරය: —',
      descriptorExtended: 'දිගහැරුණු / තද කළ',
      descriptorModerate: 'මධ්‍යස්ථ නැමීම',
      descriptorFlexed: 'නැමුණු',
      descriptorTrunkUpright: 'කෙළින් උඩුකය',
      descriptorTrunkModerate: 'මධ්‍යස්ථ ඉදිරි නැමීම',
      descriptorTrunkDeep: 'ගැඹුරු ඉදිරි නැමීම',
      descriptorHipOpen: 'විවෘත උකුල',
      descriptorHipAthletic: 'සමබර උකුල් නැමීම',
      descriptorHipDeep: 'ගැඹුරු උකුල් නැමීම',
      metricKneeShort: 'දණහිස',
      metricTrunkShort: 'උඩුකය',
      metricHipShort: 'උකුල',
      baselineDriftEmpty: 'මූලික වෙනස (පන්දුවාර 6 − 1): —°',
      baselineDrift: 'මූලික වෙනස (පන්දුවාර 6 − 1): {value}',
      thTrunk: 'උඩුකය°',
      thHip: 'උකුල°',
      thFfcTrunk: 'FFC උඩුකය°',
      thFfcHip: 'FFC උකුල°',
      thReleaseTrunk: 'මුදා. උඩුකය°',
      thReleaseHip: 'මුදා. උකුල°',
      clearSession: 'සැසිය හිස් කරන්න',
      confirmClearSession: 'මෙම සැසියේ සුරැකි සියලු ජෛව යාන්ත්‍රික දත්ත හිස් කරන්නද?',
      historyTitle: 'සුරැකි සැසි පුවරුව',
      exportAllJson: 'සියලු දත්ත අපනයනය (JSON)',
      savedBiomechTitle: 'ජෛව යාන්ත්‍රික පන්දු වාර්තා',
      methodTitle: 'විද්‍යාත්මක ක්‍රමවේදය, වලංගුභාවය සහ සීමාවන්',
      methodGoniometry: '2D සජිටල් තල ගෝනියෝමිතිය: දණහිස, උඩුකය නැමීම සහ උකුල සඳහා සැබෑ පික්සල් දෛශික කෝණ ගණිතය (acos) භාවිතා කරයි; දර්ශන අනුපාත විකෘතිය වළක්වයි.',
      methodGuard: 'මිනුම් විශ්වසනීයතා සීමාව: එක් එක් මිනුමට සියලු ලකුණු දෘශ්‍යතාව ≥ 0.60 අවශ්‍යය; විශ්වාස කළ නොහැකි රාමු (—°) ලෙස අත්හිටුවයි. FFC සහ මුදාහැරීම රාමුවෙන් රාමුව අතින් තහවුරු කරයි.',
      methodScope: 'පැහැදිලි 2D විෂය පථය සහ බැහැර කළ මිනුම්: වැලමිට නීත්‍යනුකූලභාවය (ICC 15°), 3D උඩුකය/උරහිස් භ්‍රමණය සහ පරිමාණ නොකළ බිම් දුර පියවර දිග බැහැර කර ඇත; නිවැරදි මිනුම් සඳහා එක් කැමරාවක 30fps 2D වීඩියෝව නොව, ක්‍රමාංකිත 3D දෘශ්‍ය චලන ග්‍රහණය (උදා. 250Hz+ බහු කැමරා) අවශ්‍යය.',
      historyEmpty: 'තවම සුරැකි වාර්තා නැත.',
      deleteRecord: 'මකන්න',
      historyOverBall: 'පන්දුවාර {over}, පන්දුව {ball}',
      jsonExported: 'සියලු PaceIQ දත්ත JSON ලෙස අපනයනය කළා.',
      storageLoadError: 'සුරැකි දත්ත කියවිය නොහැකි විය; බ්‍රවුසර ගබඩා සැකසුම් පරීක්ෂා කරන්න.',
      storageSaveError: 'වෙනස්කම් මෙම සැසියේ ඇතත් බ්‍රවුසර ගබඩාවට සුරැකිය නොහැකි විය.',
      kinematicPrefix: 'චලන විස්තරය:',
      statusPoseLocked: 'ඉරියව්ව අගුලු දැමීය • ඉදිරිපස දණහිස් මිනුම වලංගුයි (2D පික්සල්)',
      statusMetricLocked: 'තෝරාගත් සජිටල් මිනුම භාවිතයට සුදුසුයි (2D පික්සල්)',
      statusLowVis: 'සන්ධි දෘශ්‍යතාව අඩුයි (< 0.60) • මිනුම අත්හිටුවා ඇත',
      statusNoPose: 'පන්දු යවන්නාගේ සැකිල්ල හඳුනා නොගත්තේය • මිනුම අත්හිටුවා ඇත',
      statusSampleMissing:
        'assets/sample-bowling.mp4 හමු නොවීය • ගොනුව එක් කරන්න හෝ වීඩියෝව උඩුගත කරන්න',
      statusLoadingSample: 'නියැදි පන්දු යැවීමේ වීඩියෝව පූරණය වෙමින් පවතී…',
      statusVideoReady: 'වීඩියෝව සූදානම් • දණහිස් කෝණය පරීක්ෂා කිරීමට රාමු ගෙනයන්න',
      statusMarkBlocked: 'රාමුව සලකුණු කළ නොහැක • සන්ධි දෘශ්‍යතාව >= 0.60 විය යුතුය',
      statusNeedVideo: 'රාමු සලකුණු කිරීමට පෙර වීඩියෝවක් පූරණය කරන්න',
      statusFfcMarked: 'ඉදිරි පාද ස්පර්ශය (FFC) සලකුණු කළා',
      statusReleaseMarked: 'පන්දුව මුදාහැරීම සලකුණු කළා',
      statusBfcMarked: 'පසුපස පාද ස්පර්ශය (BFC) සලකුණු කළා',
      statusFtMarked: 'පසු ගමන (FT) සලකුණු කළා',
      statusMarksReset: 'වත්මන් ක්ලිප් අදියර සලකුණු යළි පිහිටුවා ඇත',
      statusSameFrameNote: 'සටහන: FFC සහ මුදාහැරීම එකම රාමුවේ ඇත',
      statusLogBlocked: 'පන්දුව සටහන් කිරීමට පෙර අවම වශයෙන් එක් අදියරක් සලකුණු කරන්න',
      statusDeliveryLogged: 'පන්දුව සංසන්දන වගුවේ සටහන් කළා',
      statusExportEmpty: 'තවම පන්දු සටහන් කර නැත • අපනයනයට පෙර අවම වශයෙන් පන්දුවක් සටහන් කරන්න',
      statusCsvExported: 'සජිටල් තල CSV ගොනුව බාගත විය (paceiq_sri_lanka_spell_data.csv)',
      statusPopupBlocked: 'උත්පතන කවුළුව අවහිර කර ඇත • PDF වාර්තාව සඳහා popups අනුමත කරන්න',
      statusPoseUnavailable: 'MediaPipe Pose පූරණය අසාර්ථකයි • අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න',
      ballsLoggedSuffix: 'පන්දු සටහන්',
      ballLoggedSingular: 'පන්දුවක් සටහන්',
    },
  };

  const PHASES = [
    { type: 'bfc', stateKey: 'markedBFC', actionButtonId: 'btnPhaseBFC', actionKey: 'phaseActionBFC', remarkButtonId: 'btnRemarkBFC', summaryCardId: 'phaseSummaryBFC', badgeId: 'phaseBFCMethodBadge', angleId: 'bfcAngleValue', trunkId: 'bfcTrunkValue', hipId: 'bfcHipValue', frameId: 'bfcFrameMeta', nameKey: 'phaseBFCName', emptyKey: 'phaseBFCFrameEmpty', canvasKey: 'phaseCanvasBFC', color: '#A78BFA' },
    { type: 'ffc', stateKey: 'markedFFC', actionButtonId: 'btnPhaseFFC', actionKey: 'phaseActionFFC', remarkButtonId: 'btnRemarkFFC', summaryCardId: 'phaseSummaryFFC', badgeId: 'phaseFFCMethodBadge', angleId: 'ffcAngleValue', trunkId: 'ffcTrunkValue', hipId: 'ffcHipValue', frameId: 'ffcFrameMeta', nameKey: 'phaseFFCName', emptyKey: 'phaseFFCFrameEmpty', canvasKey: 'phaseCanvasFFC', color: '#F59E0B' },
    { type: 'release', stateKey: 'markedRelease', actionButtonId: 'btnPhaseRelease', actionKey: 'phaseActionRelease', remarkButtonId: 'btnRemarkRelease', summaryCardId: 'phaseSummaryRelease', badgeId: 'phaseReleaseMethodBadge', angleId: 'releaseAngleValue', trunkId: 'releaseTrunkValue', hipId: 'releaseHipValue', frameId: 'releaseFrameMeta', nameKey: 'phaseReleaseName', emptyKey: 'phaseReleaseFrameEmpty', canvasKey: 'phaseCanvasRelease', color: '#22D3EE' },
    { type: 'ft', stateKey: 'markedFT', actionButtonId: 'btnPhaseFT', actionKey: 'phaseActionFT', remarkButtonId: 'btnRemarkFT', summaryCardId: 'phaseSummaryFT', badgeId: 'phaseFTMethodBadge', angleId: 'ftAngleValue', trunkId: 'ftTrunkValue', hipId: 'ftHipValue', frameId: 'ftFrameMeta', nameKey: 'phaseFTName', emptyKey: 'phaseFTFrameEmpty', canvasKey: 'phaseCanvasFT', color: '#34D399' },
  ];

  // ==========================================================================
  // 3. DOM ELEMENT REFERENCES (EXACT VERBATIM IDs FROM index.html)
  // ==========================================================================
  const dom = {
    // Header Controls
    btnSampleVideo: document.getElementById('btnSampleVideo'),
    videoUploadInput: document.getElementById('videoUploadInput'),
    btnLegLeft: document.getElementById('btnLegLeft'),
    btnLegRight: document.getElementById('btnLegRight'),
    btnLegLeftMobile: document.getElementById('btnLegLeftMobile'),
    btnLegRightMobile: document.getElementById('btnLegRightMobile'),
    btnMetricKnee: document.getElementById('btnMetricKnee'),
    btnMetricTrunk: document.getElementById('btnMetricTrunk'),
    btnMetricHip: document.getElementById('btnMetricHip'),
    btnMetricKneeMobile: document.getElementById('btnMetricKneeMobile'),
    btnMetricTrunkMobile: document.getElementById('btnMetricTrunkMobile'),
    btnMetricHipMobile: document.getElementById('btnMetricHipMobile'),
    btnLangEn: document.getElementById('btnLangEn'),
    btnLangSi: document.getElementById('btnLangSi'),
    biomechHeaderControls: document.getElementById('biomechHeaderControls'),

    // Stage & Overlays
    videoStage: document.getElementById('videoStage'),
    videoPlayer: document.getElementById('videoPlayer'),
    poseCanvas: document.getElementById('poseCanvas'),
    canvasPhaseBadge: document.getElementById('canvasPhaseBadge'),
    canvasPhaseBadgeMobile: document.getElementById('canvasPhaseBadgeMobile'),
    canvasVisibilityBadge: document.getElementById('canvasVisibilityBadge'),
    canvasVisibilityBadgeMobile: document.getElementById('canvasVisibilityBadgeMobile'),
    lowVisibilityBanner: document.getElementById('lowVisibilityBanner'),
    cameraAngleBanner: document.getElementById('cameraAngleBanner'),
    videoEmptyState: document.getElementById('videoEmptyState'),
    btnEmptySample: document.getElementById('btnEmptySample'),

    // Transport & Scrubber
    timelineSlider: document.getElementById('timelineSlider'),
    frameTimeDisplay: document.getElementById('frameTimeDisplay'),
    btnPrevFrame: document.getElementById('btnPrevFrame'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnNextFrame: document.getElementById('btnNextFrame'),
    btnSpeed025: document.getElementById('btnSpeed025'),
    btnSpeed050: document.getElementById('btnSpeed050'),
    btnSpeed100: document.getElementById('btnSpeed100'),
    fpsSelect: document.getElementById('fpsSelect'),
    btnLockBowler: document.getElementById('btnLockBowler'),
    btnClearBowlerLock: document.getElementById('btnClearBowlerLock'),
    bowlerLockStatus: document.getElementById('bowlerLockStatus'),
    bowlerLockDot: document.getElementById('bowlerLockDot'),
    btnLockBowlerText: document.getElementById('btnLockBowlerText'),
    bowlerLockBanner: document.getElementById('bowlerLockBanner'),

    // Phase scan and controls
    btnAutoDetectPhases: document.getElementById('btnAutoDetectPhases'),
    scanProgressPanel: document.getElementById('scanProgressPanel'),
    scanProgressText: document.getElementById('scanProgressText'),
    scanProgressBar: document.getElementById('scanProgressBar'),
    btnPhaseBFC: document.getElementById('btnPhaseBFC'),
    btnPhaseFFC: document.getElementById('btnPhaseFFC'),
    btnPhaseRelease: document.getElementById('btnPhaseRelease'),
    btnPhaseFT: document.getElementById('btnPhaseFT'),
    btnRemarkBFC: document.getElementById('btnRemarkBFC'),
    btnRemarkFFC: document.getElementById('btnRemarkFFC'),
    btnRemarkRelease: document.getElementById('btnRemarkRelease'),
    btnRemarkFT: document.getElementById('btnRemarkFT'),
    btnResetClipMarks: document.getElementById('btnResetClipMarks'),

    // Telemetry Card
    liveKneeAngle: document.getElementById('liveKneeAngle'),
    liveMetricHelper: document.getElementById('liveMetricHelper'),
    miniKneeAngle: document.getElementById('miniKneeAngle'),
    miniTrunkAngle: document.getElementById('miniTrunkAngle'),
    miniHipAngle: document.getElementById('miniHipAngle'),
    mobileKneeAngle: document.getElementById('mobileKneeAngle'),
    mobileTrunkAngle: document.getElementById('mobileTrunkAngle'),
    mobileHipAngle: document.getElementById('mobileHipAngle'),
    kinematicDescriptor: document.getElementById('kinematicDescriptor'),
    kinematicDescriptorMobile: document.getElementById('kinematicDescriptorMobile'),
    paceiqToast: document.getElementById('paceiqToast'),
    paceiqToastText: document.getElementById('paceiqToastText'),
    baselineDrift: document.getElementById('baselineDrift'),
    liveVisibilityScore: document.getElementById('liveVisibilityScore'),
    activeLegLabel: document.getElementById('activeLegLabel'),
    poseStatusBar: document.getElementById('poseStatusBar'),

    // Phase Summary Card
    bfcAngleValue: document.getElementById('bfcAngleValue'),
    bfcTrunkValue: document.getElementById('bfcTrunkValue'),
    bfcHipValue: document.getElementById('bfcHipValue'),
    bfcFrameMeta: document.getElementById('bfcFrameMeta'),
    ffcAngleValue: document.getElementById('ffcAngleValue'),
    ffcTrunkValue: document.getElementById('ffcTrunkValue'),
    ffcHipValue: document.getElementById('ffcHipValue'),
    ffcFrameMeta: document.getElementById('ffcFrameMeta'),
    releaseAngleValue: document.getElementById('releaseAngleValue'),
    releaseTrunkValue: document.getElementById('releaseTrunkValue'),
    releaseHipValue: document.getElementById('releaseHipValue'),
    releaseFrameMeta: document.getElementById('releaseFrameMeta'),
    ftAngleValue: document.getElementById('ftAngleValue'),
    ftTrunkValue: document.getElementById('ftTrunkValue'),
    ftHipValue: document.getElementById('ftHipValue'),
    ftFrameMeta: document.getElementById('ftFrameMeta'),
    phaseSummaryBFC: document.getElementById('phaseSummaryBFC'),
    phaseSummaryFFC: document.getElementById('phaseSummaryFFC'),
    phaseSummaryRelease: document.getElementById('phaseSummaryRelease'),
    phaseSummaryFT: document.getElementById('phaseSummaryFT'),
    phaseBFCMethodBadge: document.getElementById('phaseBFCMethodBadge'),
    phaseFFCMethodBadge: document.getElementById('phaseFFCMethodBadge'),
    phaseReleaseMethodBadge: document.getElementById('phaseReleaseMethodBadge'),
    phaseFTMethodBadge: document.getElementById('phaseFTMethodBadge'),
    bfcFfcDeltaValue: document.getElementById('bfcFfcDeltaValue'),
    kneeDeltaValue: document.getElementById('kneeDeltaValue'),
    releaseFtDeltaValue: document.getElementById('releaseFtDeltaValue'),

    // Spell Tracker Card
    loggedBallsCount: document.getElementById('loggedBallsCount'),
    overSelect: document.getElementById('overSelect'),
    ballNumberInput: document.getElementById('ballNumberInput'),
    btnLogDelivery: document.getElementById('btnLogDelivery'),
    spellColFirstHeader: document.getElementById('spellColFirstHeader'),
    spellColLastHeader: document.getElementById('spellColLastHeader'),
    over1AvgAngle: document.getElementById('over1AvgAngle'),
    over6AvgAngle: document.getElementById('over6AvgAngle'),
    overDeltaAngle: document.getElementById('overDeltaAngle'),
    over1TrunkAvg: document.getElementById('over1TrunkAvg'),
    over6TrunkAvg: document.getElementById('over6TrunkAvg'),
    overTrunkDelta: document.getElementById('overTrunkDelta'),
    over1HipAvg: document.getElementById('over1HipAvg'),
    over6HipAvg: document.getElementById('over6HipAvg'),
    overHipDelta: document.getElementById('overHipDelta'),
    deliveryLogBody: document.getElementById('deliveryLogBody'),

    // Exports
    btnExportCsv: document.getElementById('btnExportCsv'),
    btnExportPdf: document.getElementById('btnExportPdf'),
    btnClearSession: document.getElementById('btnClearSession'),
    tabBiomech: document.getElementById('tabBiomech'),
    tabHistory: document.getElementById('tabHistory'),
    panelBiomech: document.getElementById('panelBiomech'),
    panelHistory: document.getElementById('panelHistory'),
    btnExportAllJson: document.getElementById('btnExportAllJson'),
    historyBiomechList: document.getElementById('historyBiomechList'),
  };

  // Critical DOM guard
  if (!dom.videoPlayer || !dom.poseCanvas || !dom.videoStage) {
    console.error('[PaceIQ] Missing critical stage elements (#videoPlayer, #poseCanvas, #videoStage).');
    return;
  }

  const ctx = dom.poseCanvas.getContext('2d');
  const roiCanvas = document.createElement('canvas');
  const roiCtx = roiCanvas.getContext('2d');

  // ==========================================================================
  // 4. APPLICATION STATE
  // ==========================================================================
  const state = {
    lang: 'en',
    activeLeg: 'left', // 'left' | 'right'
    activeMetric: 'knee',
    playbackRate: 1.0,
    hasLoadedVideo: false,
    isLoadingSample: false,
    activeObjectUrl: null,
    poseInstance: null,
    poseWarmedUp: false,
    poseInitPromise: null,
    isProcessingFrame: false,
    pendingPoseRequest: false,
    isAutoScanning: false,
    autoScanCompleted: false,
    autoScanWaiter: null,
    activePhaseType: null,
    scanPercent: 0,
    rafId: null,
    statusFlashTimer: null,
    lastLandmarks: null,
    activeCrop: null,

    // Target-bowler multi-player isolation tracker (ROI cropping + identity guard)
    tracker: {
      enabled: false,
      selecting: false,
      anchorTime: 0,
      anchorFrame: 0,
      anchorBox: null,
      currentBox: null,
      velocity: { vx: 0, vy: 0 },
      lastTrackedTime: null,
      consecutiveMisses: 0,
    },

    // Latest evaluated frame telemetry
    currentTelemetry: {
      frame: 0,
      time: 0,
      angle: null,
      visibility: null,
      isValid: false,
      poseDetected: false,
    },

    // Active clip manual marks
    markedBFC: null,
    markedFFC: null,
    markedRelease: null,
    markedFT: null,

    // Spell tracker collection (persists across clips in the current session)
    loggedDeliveries: readStoredArray(CONFIG.BIOMECH_STORAGE_KEY),
  };

  // ==========================================================================
  // 5. UTILITY HELPERS
  // ==========================================================================

  /**
   * Look up localized string by key with English fallback.
   * @param {string} key
   * @returns {string}
   */
  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  /**
   * Clamp a numeric value to [min, max].
   * @param {number} val
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /**
   * Compute integer frame index from timestamp at fixed nominal 30 FPS.
   * @param {number} timeSec
   * @returns {number}
   */
  function timeToFrame(timeSec) {
    if (!Number.isFinite(timeSec) || timeSec < 0) return 0;
    return Math.round(timeSec * CONFIG.FPS);
  }

  /**
   * Format angle to 1 decimal place with degree symbol or em-dash.
   * @param {number|null} deg
   * @returns {string}
   */
  function formatAngle(deg) {
    return Number.isFinite(deg) ? `${deg.toFixed(1)}°` : '—°';
  }

  /**
   * Format signed angle delta (e.g., +5.4°, -3.2°, 0.0°).
   * @param {number|null} delta
   * @returns {string}
   */
  function formatSignedDelta(delta) {
    if (!Number.isFinite(delta)) return '—°';
    const prefix = delta > 0 ? '+' : '';
    return `${prefix}${delta.toFixed(1)}°`;
  }

  function readStoredArray(key) {
    try {
      const saved = window.localStorage.getItem(key);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object') : [];
    } catch (err) {
      console.warn(`[PaceIQ] Could not read saved data (${key}):`, err);
      return [];
    }
  }

  function persistArray(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`[PaceIQ] Could not save data (${key}):`, err);
      setStatusBar(t('storageSaveError'), 'error', true);
      return false;
    }
  }

  function landmarkVisible(lm) {
    return Boolean(lm && typeof lm.visibility === 'number' && lm.visibility >= CONFIG.VISIBILITY_THRESHOLD);
  }

  function calculateTruePixelJointAngle(firstLm, vertexLm, lastLm, vw, vh) {
    if (!firstLm || !vertexLm || !lastLm || !vw || !vh) return null;
    const first = { x: firstLm.x * vw - vertexLm.x * vw, y: firstLm.y * vh - vertexLm.y * vh };
    const last = { x: lastLm.x * vw - vertexLm.x * vw, y: lastLm.y * vh - vertexLm.y * vh };
    const magnitude = Math.hypot(first.x, first.y) * Math.hypot(last.x, last.y);
    if (magnitude < 1e-6) return null;
    const dot = first.x * last.x + first.y * last.y;
    return (Math.acos(clamp(dot / magnitude, -1, 1)) * 180) / Math.PI;
  }

  function calculateTruePixelTrunkLean(shoulderLm, hipLm, vw, vh) {
    if (!shoulderLm || !hipLm || !vw || !vh) return null;
    const dx = (shoulderLm.x - hipLm.x) * vw;
    const dy = (shoulderLm.y - hipLm.y) * vh;
    const length = Math.hypot(dx, dy);
    if (length < 1e-6) return null;
    return (Math.acos(clamp(Math.abs(dy) / length, -1, 1)) * 180) / Math.PI;
  }

  /**
   * Escape HTML special characters for safe print-report template insertion.
   * @param {string|number} value
   * @returns {string}
   */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Update the telemetry status bar with tone styling.
   * @param {string} message
   * @param {'neutral'|'valid'|'warn'|'error'} tone
   * @param {boolean} temporaryFlash
   */
  function setStatusBar(message, tone = 'neutral', temporaryFlash = false) {
    if (!dom.poseStatusBar) return;

    if (state.statusFlashTimer) {
      clearTimeout(state.statusFlashTimer);
      state.statusFlashTimer = null;
    }

    const baseClasses = 'px-3 py-2 rounded-lg border text-xs font-mono truncate transition-colors';
    const toneClasses = {
      neutral: 'bg-slate-950/90 border-slate-800 text-slate-300',
      valid: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300',
      warn: 'bg-amber-950/50 border-amber-500/50 text-amber-300',
      error: 'bg-rose-950/60 border-rose-500/60 text-rose-200',
    };

    dom.poseStatusBar.className = `${baseClasses} ${toneClasses[tone] || toneClasses.neutral}`;
    dom.poseStatusBar.textContent = message;
    dom.poseStatusBar.title = message;

    if (temporaryFlash) {
      state.statusFlashTimer = setTimeout(() => {
        state.statusFlashTimer = null;
        refreshStatusBarFromTelemetry();
      }, 2800);
    }
  }

  /**
   * Restore status bar text based on current video & telemetry state.
   */
  function refreshStatusBarFromTelemetry() {
    if (!state.hasLoadedVideo) {
      setStatusBar(t('poseStatusWaiting'), 'neutral');
      return;
    }
    if (state.currentTelemetry.isValid) {
      setStatusBar(t('statusPoseLocked'), 'valid');
    } else if (state.currentTelemetry.poseDetected) {
      setStatusBar(t('statusLowVis'), 'error');
    } else {
      setStatusBar(t('statusNoPose'), 'warn');
    }
  }

  // ==========================================================================
  // 6. CANVAS SIZING & EXACT `object-contain` RECTANGLE PROJECTION
  // ==========================================================================

  /**
   * Match poseCanvas pixel buffer to videoStage client dimensions.
   */
  function syncCanvasDimensions() {
    const w = Math.max(1, Math.round(dom.videoStage.clientWidth));
    const h = Math.max(1, Math.round(dom.videoStage.clientHeight));

    if (dom.poseCanvas.width !== w || dom.poseCanvas.height !== h) {
      dom.poseCanvas.width = w;
      dom.poseCanvas.height = h;
    }

    // Re-render last pose immediately on resize while paused
    if (state.hasLoadedVideo && state.lastLandmarks) {
      renderPoseOverlay(state.lastLandmarks, state.currentTelemetry);
    } else if (!state.hasLoadedVideo) {
      clearPoseCanvas();
    }
  }

  /**
   * Compute exact video rendering rectangle matching CSS `object-contain`.
   * Ensures skeleton, joints, and knee arc align pixel-perfectly for both
   * portrait and landscape side-on bowling clips.
   *
   * @param {number} canvasW
   * @param {number} canvasH
   * @param {number} videoW
   * @param {number} videoH
   * @returns {{ offsetX: number, offsetY: number, drawWidth: number, drawHeight: number }}
   */
  function computeObjectContainRect(canvasW, canvasH, videoW, videoH) {
    if (!videoW || !videoH || !canvasW || !canvasH) {
      return { offsetX: 0, offsetY: 0, drawWidth: canvasW, drawHeight: canvasH };
    }

    const videoAspect = videoW / videoH;
    const canvasAspect = canvasW / canvasH;

    let drawWidth;
    let drawHeight;
    let offsetX;
    let offsetY;

    if (videoAspect > canvasAspect) {
      // Letterboxed top & bottom
      drawWidth = canvasW;
      drawHeight = canvasW / videoAspect;
      offsetX = 0;
      offsetY = (canvasH - drawHeight) / 2;
    } else {
      // Pillarboxed left & right
      drawHeight = canvasH;
      drawWidth = canvasH * videoAspect;
      offsetX = (canvasW - drawWidth) / 2;
      offsetY = 0;
    }

    return { offsetX, offsetY, drawWidth, drawHeight };
  }

  /**
   * Map a normalized MediaPipe landmark into canvas pixel coordinates inside
   * the `object-contain` video rectangle.
   * @param {{ x: number, y: number }} lm
   * @param {{ offsetX: number, offsetY: number, drawWidth: number, drawHeight: number }} rect
   * @returns {{ x: number, y: number }}
   */
  function landmarkToCanvasPx(lm, rect) {
    return {
      x: rect.offsetX + lm.x * rect.drawWidth,
      y: rect.offsetY + lm.y * rect.drawHeight,
    };
  }

  /**
   * Clear the overlay canvas completely.
   */
  function clearPoseCanvas() {
    if (!ctx) return;
    ctx.clearRect(0, 0, dom.poseCanvas.width, dom.poseCanvas.height);
  }

  // ==========================================================================
  // 7. TRUE VIDEO PIXEL 2D FRONT-KNEE ANGLE CALCULATION
  // ==========================================================================

  /**
   * Compute 2D internal angle at the knee in true video pixel coordinates.
   * 180° = Straight / Locked front leg.
   *
   * @param {{ x: number, y: number }} hipLm   Normalized MediaPipe hip landmark
   * @param {{ x: number, y: number }} kneeLm  Normalized MediaPipe knee landmark
   * @param {{ x: number, y: number }} ankleLm Normalized MediaPipe ankle landmark
   * @param {number} vw True videoWidth in pixels
   * @param {number} vh True videoHeight in pixels
   * @returns {number|null} Angle in degrees [0, 180] or null if degenerate
   */
  function calculateTruePixelKneeAngle(hipLm, kneeLm, ankleLm, vw, vh) {
    if (!hipLm || !kneeLm || !ankleLm || !vw || !vh) return null;

    // Convert normalized coordinates to true video pixel coordinates
    const hipPx = { x: hipLm.x * vw, y: hipLm.y * vh };
    const kneePx = { x: kneeLm.x * vw, y: kneeLm.y * vh };
    const anklePx = { x: ankleLm.x * vw, y: ankleLm.y * vh };

    // Vectors originating from the knee joint: knee -> hip and knee -> ankle
    const vHip = { x: hipPx.x - kneePx.x, y: hipPx.y - kneePx.y };
    const vAnkle = { x: anklePx.x - kneePx.x, y: anklePx.y - kneePx.y };

    const magHip = Math.hypot(vHip.x, vHip.y);
    const magAnkle = Math.hypot(vAnkle.x, vAnkle.y);

    if (magHip < 1e-6 || magAnkle < 1e-6) return null;

    const dotProduct = vHip.x * vAnkle.x + vHip.y * vAnkle.y;
    const cosTheta = clamp(dotProduct / (magHip * magAnkle), -1, 1);
    const angleRad = Math.acos(cosTheta);

    return (angleRad * 180) / Math.PI;
  }

  // ==========================================================================
  // 7B. MULTI-PLAYER ISOLATION — TARGET BOWLER ROI TRACKER
  // ==========================================================================

  /**
   * Compute clamped pixel crop rectangle from a normalized box { cx, cy, w, h }.
   */
  function getRoiCropPixels(box, vw, vh) {
    if (!box || !vw || !vh) return null;
    const minW = Math.max(160, vw * 0.24);
    const minH = Math.max(220, vh * 0.34);
    const cropW = clamp(Math.round(box.w * vw), minW, vw);
    const cropH = clamp(Math.round(box.h * vh), minH, vh);
    const x = clamp(Math.round(box.cx * vw - cropW / 2), 0, Math.max(0, vw - cropW));
    const y = clamp(Math.round(box.cy * vh - cropH / 2), 0, Math.max(0, vh - cropH));
    return { x, y, w: cropW, h: cropH, vw, vh };
  }

  /**
   * Prepare the image source for MediaPipe Pose: either the cropped target
   * bowler ROI canvas (when locked) or the full video element.
   */
  function getPoseInputSource() {
    const vw = dom.videoPlayer.videoWidth;
    const vh = dom.videoPlayer.videoHeight;
    if (!state.tracker.enabled || !state.tracker.currentBox || !vw || !vh || !roiCtx) {
      state.activeCrop = null;
      return dom.videoPlayer;
    }

    const nowTime = dom.videoPlayer.currentTime || 0;
    const isTimeJump =
      !state.isAutoScanning &&
      state.tracker.lastTrackedTime !== null &&
      Math.abs(nowTime - state.tracker.lastTrackedTime) > 0.35;

    if (isTimeJump) {
      state.tracker.velocity = { vx: 0, vy: 0 };
      state.tracker.consecutiveMisses = 0;
      if (state.tracker.anchorBox && Math.abs(nowTime - state.tracker.anchorTime) < 0.25) {
        state.tracker.currentBox = { ...state.tracker.anchorBox };
      } else {
        // Re-acquire bowler cleanly on full frame after replay loop or large scrub jump
        state.activeCrop = null;
        return dom.videoPlayer;
      }
    }

    // If tracker lost bowler for 4+ consecutive frames, do a full-frame re-acquire pass
    if (!state.isAutoScanning && state.tracker.consecutiveMisses >= 4) {
      state.activeCrop = null;
      return dom.videoPlayer;
    }

    const crop = getRoiCropPixels(state.tracker.currentBox, vw, vh);
    if (!crop || crop.w <= 0 || crop.h <= 0) {
      state.activeCrop = null;
      return dom.videoPlayer;
    }

    // Scale crop to a clean, aspect-preserving buffer (max 512px) for fast high-detail Pose
    const maxDim = 512;
    const scale = Math.min(1, maxDim / Math.max(crop.w, crop.h));
    const targetW = Math.max(64, Math.round(crop.w * scale));
    const targetH = Math.max(64, Math.round(crop.h * scale));
    if (roiCanvas.width !== targetW || roiCanvas.height !== targetH) {
      roiCanvas.width = targetW;
      roiCanvas.height = targetH;
    }
    roiCtx.clearRect(0, 0, targetW, targetH);
    roiCtx.drawImage(dom.videoPlayer, crop.x, crop.y, crop.w, crop.h, 0, 0, targetW, targetH);
    state.activeCrop = crop;
    return roiCanvas;
  }

  /**
   * Remap MediaPipe landmarks detected inside the ROI crop back into full
   * video normalized coordinates [0..1] so all pixel math stays 100% exact.
   */
  function remapLandmarksFromCrop(landmarks, crop) {
    if (!Array.isArray(landmarks) || !crop) return landmarks;
    return landmarks.map((lm) => ({
      ...lm,
      x: (crop.x + lm.x * crop.w) / crop.vw,
      y: (crop.y + lm.y * crop.h) / crop.vh,
    }));
  }

  /**
   * Compute a padded normalized tracking box from detected bowler landmarks.
   */
  function computeBoxFromLandmarks(landmarks) {
    if (!Array.isArray(landmarks)) return null;
    const coreIndices = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
    const visible = coreIndices
      .map((i) => landmarks[i])
      .filter((lm) => lm && Number.isFinite(lm.x) && Number.isFinite(lm.y) && (lm.visibility || 0) >= 0.45);
    if (visible.length < 4) return null;

    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    visible.forEach((lm) => {
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
    });

    const personW = Math.max(0.08, maxX - minX);
    const personH = Math.max(0.16, maxY - minY);

    // Generous headroom above shoulders so overhead Release arm is never clipped
    const padTop = Math.max(personH * 0.72, 0.22);
    const padBottom = Math.max(personH * 0.24, 0.08);
    const padSide = Math.max(personW * 0.80, personH * 0.44);

    const left = clamp(minX - padSide, 0, 1);
    const right = clamp(maxX + padSide, 0, 1);
    const top = clamp(minY - padTop, 0, 1);
    const bottom = clamp(maxY + padBottom, 0, 1);

    return {
      cx: (left + right) / 2,
      cy: (top + bottom) / 2,
      w: clamp(right - left, 0.28, 0.96),
      h: clamp(bottom - top, 0.42, 0.98),
      personCenterX: (minX + maxX) / 2,
      personCenterY: (minY + maxY) / 2,
    };
  }

  /**
   * Update active tracking box smoothly with anti-jump identity protection.
   * Returns true if the detected pose belongs to the locked bowler.
   */
  function updateTrackerFromLandmarks(landmarks, frameTime) {
    if (!state.tracker.enabled || !state.tracker.currentBox) return true;
    const jumped =
      state.tracker.lastTrackedTime !== null &&
      Math.abs(frameTime - state.tracker.lastTrackedTime) > 0.35;
    const nextBox = computeBoxFromLandmarks(landmarks);
    if (!nextBox) {
      state.tracker.consecutiveMisses += 1;
      state.tracker.velocity = { vx: 0, vy: 0 };
      // Gently expand search window without velocity drift so ROI never oscillates
      if (state.tracker.consecutiveMisses <= 3) {
        state.tracker.currentBox = {
          cx: state.tracker.currentBox.cx,
          cy: state.tracker.currentBox.cy,
          w: clamp(state.tracker.currentBox.w * 1.12, 0.28, 0.96),
          h: clamp(state.tracker.currentBox.h * 1.12, 0.42, 0.98),
        };
      }
      return false;
    }

    const prev = state.tracker.currentBox;
    const dist = Math.hypot(nextBox.personCenterX - prev.cx, nextBox.personCenterY - prev.cy);
    const maxJump = Math.max(prev.w, prev.h) * 0.62;
    if (!jumped && state.tracker.consecutiveMisses === 0 && state.activeCrop && dist > maxJump) {
      // Reject sudden jump to a different player during continuous playback
      state.tracker.consecutiveMisses += 1;
      return false;
    }

    // Snap immediately on replay/scrub jump or full-frame re-acquire; smooth gently otherwise
    const snap = jumped || !state.activeCrop || state.tracker.consecutiveMisses >= 3;
    const alpha = snap ? 1.0 : 0.55;
    const sizeAlpha = snap ? 1.0 : 0.35;
    const newCx = prev.cx + (nextBox.cx - prev.cx) * alpha;
    const newCy = prev.cy + (nextBox.cy - prev.cy) * alpha;
    const newW = prev.w + (nextBox.w - prev.w) * sizeAlpha;
    const newH = prev.h + (nextBox.h - prev.h) * sizeAlpha;

    state.tracker.velocity = { vx: 0, vy: 0 };
    state.tracker.currentBox = { cx: newCx, cy: newCy, w: newW, h: newH };
    state.tracker.lastTrackedTime = frameTime;
    state.tracker.consecutiveMisses = 0;

    // Refine anchorBox when right on the anchor frame
    if (Math.abs(frameTime - state.tracker.anchorTime) < 0.05) {
      state.tracker.anchorBox = { ...state.tracker.currentBox };
    }
    return true;
  }

  function updateBowlerLockUI() {
    if (dom.videoStage) {
      dom.videoStage.classList.toggle('selecting-bowler', state.tracker.selecting);
    }
    if (dom.btnLockBowler) {
      dom.btnLockBowler.setAttribute('aria-pressed', String(state.tracker.selecting || state.tracker.enabled));
      dom.btnLockBowler.className = state.tracker.selecting
        ? 'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-cyan-400 bg-cyan-400/20 px-2.5 py-1.5 text-xs font-semibold text-cyan-100 transition-colors cursor-pointer min-w-0'
        : state.tracker.enabled
          ? 'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-emerald-400/50 bg-emerald-400/15 hover:bg-emerald-400/25 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer min-w-0'
          : 'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-slate-700 bg-slate-950 hover:border-amber-400/60 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer disabled:opacity-50 min-w-0';
    }
    if (dom.btnLockBowlerText) {
      dom.btnLockBowlerText.textContent = state.tracker.selecting
        ? t('btnLockBowlerSelecting')
        : state.tracker.enabled
          ? t('btnLockBowlerRelock')
          : t('btnLockBowler');
    }
    if (dom.btnClearBowlerLock) {
      dom.btnClearBowlerLock.classList.toggle('hidden', !state.tracker.enabled && !state.tracker.selecting);
    }
    if (dom.bowlerLockDot) {
      dom.bowlerLockDot.className = state.tracker.enabled
        ? 'w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0'
        : state.tracker.selecting
          ? 'w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0'
          : 'w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0';
    }
    if (dom.bowlerLockBanner) {
      dom.bowlerLockBanner.classList.toggle('hidden', !state.tracker.selecting && !state.tracker.enabled);
    }
    if (dom.bowlerLockStatus) {
      dom.bowlerLockStatus.textContent = state.tracker.selecting
        ? t('bowlerLockSelecting')
        : state.tracker.enabled
          ? t('bowlerLockActive')
          : t('bowlerLockIdle');
    }
  }

  function clearBowlerLock(reprocess = true) {
    state.tracker = {
      enabled: false,
      selecting: false,
      anchorTime: 0,
      anchorFrame: 0,
      anchorBox: null,
      currentBox: null,
      velocity: { vx: 0, vy: 0 },
      lastTrackedTime: null,
      consecutiveMisses: 0,
    };
    state.activeCrop = null;
    updateBowlerLockUI();
    if (reprocess && state.hasLoadedVideo && !state.isAutoScanning) {
      processCurrentFrame();
    }
  }

  function toggleBowlerLockSelection() {
    if (!state.hasLoadedVideo) {
      setStatusBar(t('statusNeedVideo'), 'warn', true);
      return;
    }
    if (state.isAutoScanning) return;
    if (!dom.videoPlayer.paused) dom.videoPlayer.pause();
    state.tracker.selecting = !state.tracker.selecting;
    updateBowlerLockUI();
  }

  function handleVideoStageClick(event) {
    if (!state.hasLoadedVideo || state.isAutoScanning || !state.tracker.selecting) return;
    const vw = dom.videoPlayer.videoWidth;
    const vh = dom.videoPlayer.videoHeight;
    if (!vw || !vh) return;

    const stageRect = dom.videoStage.getBoundingClientRect();
    const clickX = event.clientX - stageRect.left;
    const clickY = event.clientY - stageRect.top;
    const drawRect = computeObjectContainRect(stageRect.width, stageRect.height, vw, vh);

    // Ignore clicks in letterbox/pillarbox black bars
    if (
      clickX < drawRect.offsetX ||
      clickX > drawRect.offsetX + drawRect.drawWidth ||
      clickY < drawRect.offsetY ||
      clickY > drawRect.offsetY + drawRect.drawHeight
    ) {
      return;
    }

    const nx = clamp((clickX - drawRect.offsetX) / drawRect.drawWidth, 0.05, 0.95);
    const ny = clamp((clickY - drawRect.offsetY) / drawRect.drawHeight, 0.05, 0.95);
    const initialBox = { cx: nx, cy: ny, w: 0.34, h: 0.56 };

    state.tracker.enabled = true;
    state.tracker.selecting = false;
    state.tracker.anchorTime = dom.videoPlayer.currentTime || 0;
    state.tracker.anchorFrame = timeToFrame(state.tracker.anchorTime);
    state.tracker.anchorBox = { ...initialBox };
    state.tracker.currentBox = { ...initialBox };
    state.tracker.velocity = { vx: 0, vy: 0 };
    state.tracker.lastTrackedTime = state.tracker.anchorTime;
    state.tracker.consecutiveMisses = 0;
    state.autoScanCompleted = false;

    updateBowlerLockUI();
    processCurrentFrame();
  }

  // ==========================================================================
  // 8. MEDIAPIPE POSE SETUP & FRAME EVALUATION
  // ==========================================================================

  /**
   * Initialize MediaPipe Pose instance from global window.Pose CDN script.
   */
  function initMediaPipePose() {
    if (typeof window.Pose !== 'function') {
      console.error('[PaceIQ] window.Pose is not available. Verify MediaPipe Pose CDN scripts.');
      setStatusBar(t('statusPoseUnavailable'), 'error');
      return;
    }

    try {
      const pose = new window.Pose({
        locateFile: (file) => `${CONFIG.MEDIAPIPE_BASE_URL}${file}`,
      });

      pose.setOptions({
        modelComplexity: 2,
        smoothLandmarks: false,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      pose.onResults(handlePoseResults);
      state.poseInstance = pose;

      // Pre-warm MediaPipe WASM & model files immediately in the background
      // so first-time visitors do not stall when clicking Auto-Detect 4 Phases.
      if (typeof pose.initialize === 'function') {
        state.poseInitPromise = Promise.resolve(pose.initialize())
          .then(() => {
            state.poseWarmedUp = true;
          })
          .catch((initErr) => {
            console.warn('[PaceIQ] MediaPipe background warm-up deferred:', initErr);
          });
      }
    } catch (err) {
      console.error('[PaceIQ] Failed to initialize MediaPipe Pose:', err);
      setStatusBar(t('statusPoseUnavailable'), 'error');
    }
  }

  /**
   * Send current video frame to MediaPipe Pose with strict non-overlapping lock.
   */
  async function processCurrentFrame(forceDuringScan = false) {
    if (!state.poseInstance || !state.hasLoadedVideo || (state.isAutoScanning && !forceDuringScan)) return;
    if (dom.videoPlayer.readyState < 2 || dom.videoPlayer.videoWidth === 0) return;

    if (state.isProcessingFrame) {
      // Queue one follow-up pass so scrubbing always finishes on the final frame
      state.pendingPoseRequest = true;
      return;
    }

    state.isProcessingFrame = true;
    state.pendingPoseRequest = false;

    let sendTimerId = null;
    try {
      const poseSource = getPoseInputSource();
      const timeoutMs = state.poseWarmedUp ? 12000 : 25000;
      await Promise.race([
        state.poseInstance.send({ image: poseSource }),
        new Promise((_, reject) => {
          sendTimerId = setTimeout(() => reject(new Error('Pose frame processing timed out.')), timeoutMs);
        }),
      ]);
    } catch (err) {
      console.warn('[PaceIQ] Pose frame processing skipped:', err);
    } finally {
      if (sendTimerId) clearTimeout(sendTimerId);
      state.isProcessingFrame = false;

      if (state.pendingPoseRequest && state.hasLoadedVideo && !state.isAutoScanning) {
        state.pendingPoseRequest = false;
        requestAnimationFrame(() => {
          processCurrentFrame();
        });
      }
    }
  }

  /**
   * MediaPipe Pose `onResults` callback.
   * @param {object} results
   */
  function handlePoseResults(results) {
    state.poseWarmedUp = true;
    const rawLandmarks = results && Array.isArray(results.poseLandmarks) ? results.poseLandmarks : null;
    const remapped = state.activeCrop ? remapLandmarksFromCrop(rawLandmarks, state.activeCrop) : rawLandmarks;
    const normalizedResults = results ? { ...results, poseLandmarks: remapped } : results;

    if (state.autoScanWaiter) {
      const resolveScanFrame = state.autoScanWaiter;
      state.autoScanWaiter = null;
      resolveScanFrame(normalizedResults);
      return;
    }

    if (!state.hasLoadedVideo) {
      clearPoseCanvas();
      return;
    }

    const frameTime = dom.videoPlayer.currentTime || 0;
    const accepted = updateTrackerFromLandmarks(remapped, frameTime);
    const landmarks = accepted ? remapped : null;
    state.lastLandmarks = landmarks;
    evaluateAndRenderPose(landmarks);
  }

  /**
   * Reject anatomically impossible MediaPipe hallucinations (e.g., folded/inverted
   * skeletons during run-up leg crossings where hip collapses < 55 deg or hip sits
   * above shoulder / ankle sits above hip).
   */
  function isAnatomicallySanePose(shoulder, hip, knee, ankle, hipAngle, vw, vh) {
    if (!hip || !knee || !ankle || !vw || !vh) return false;
    // Ankle must be below hip in 2D image coordinates (y increases downward)
    if (ankle.y <= hip.y + 0.02) return false;
    // Leg span must be realistic (> 8% of frame height)
    const legSpanPx = Math.hypot((ankle.x - hip.x) * vw, (ankle.y - hip.y) * vh);
    if (legSpanPx < vh * 0.08) return false;
    if (shoulder && (shoulder.visibility || 0) >= 0.45) {
      // Shoulder must be above hip for an upright/leaning bowler
      if (hip.y <= shoulder.y + 0.01) return false;
      const torsoPx = Math.hypot((shoulder.x - hip.x) * vw, (shoulder.y - hip.y) * vh);
      if (torsoPx < vh * 0.07) return false;
      // Standing/bowling sagittal hip angle cannot fold below 55 deg
      if (Number.isFinite(hipAngle) && hipAngle < 55) return false;
    }
    return true;
  }

  /**
   * Evaluate front-knee biomechanics with strict >= 0.60 visibility guard,
   * update live telemetry UI, and render aligned skeleton overlay.
   * @param {Array|null} landmarks
   */
  function evaluateAndRenderPose(landmarks) {
    const currentTime = dom.videoPlayer.currentTime || 0;
    const currentFrame = timeToFrame(currentTime);
    const vw = dom.videoPlayer.videoWidth;
    const vh = dom.videoPlayer.videoHeight;

    const indices = CONFIG.LEG_LANDMARKS[state.activeLeg];
    const shoulderIndex = state.activeLeg === 'left' ? 11 : 12;
    const shoulder = landmarks ? landmarks[shoulderIndex] : null;
    const hip = landmarks ? landmarks[indices.hip] : null;
    const knee = landmarks ? landmarks[indices.knee] : null;
    const ankle = landmarks ? landmarks[indices.ankle] : null;

    const poseDetected = Boolean(landmarks && hip && knee && ankle);
    let minVis = 0;
    let kneeAngle = null;
    let isValid = false;

    let poseSane = false;
    if (poseDetected) {
      minVis = Math.min(
        typeof hip.visibility === 'number' ? hip.visibility : 0,
        typeof knee.visibility === 'number' ? knee.visibility : 0,
        typeof ankle.visibility === 'number' ? ankle.visibility : 0
      );
      const checkHipAngle = shoulder ? calculateTruePixelJointAngle(shoulder, hip, knee, vw, vh) : null;
      poseSane = isAnatomicallySanePose(shoulder, hip, knee, ankle, checkHipAngle, vw, vh);

      if (minVis >= CONFIG.VISIBILITY_THRESHOLD && poseSane) {
        const computed = calculateTruePixelKneeAngle(hip, knee, ankle, vw, vh);
        if (computed !== null) {
          kneeAngle = computed;
          isValid = true;
        }
      }
    }

    const metricAngles = { knee: null, trunk: null, hip: null };
    const metricVisibilities = { knee: null, trunk: null, hip: null };
    if (landmarks && poseSane && vw > 0 && vh > 0) {
      const required = {
        knee: [hip, knee, ankle],
        trunk: [shoulder, hip],
        hip: [shoulder, hip, knee],
      };
      Object.keys(required).forEach((metric) => {
        const points = required[metric];
        const visibility = points.every(Boolean)
          ? Math.min(...points.map((point) => (typeof point.visibility === 'number' ? point.visibility : 0)))
          : 0;
        metricVisibilities[metric] = points.every(Boolean) ? visibility : null;
        if (visibility < CONFIG.VISIBILITY_THRESHOLD) return;
        if (metric === 'knee') metricAngles.knee = calculateTruePixelKneeAngle(hip, knee, ankle, vw, vh);
        else if (metric === 'trunk') {
          const lS = landmarks[11], rS = landmarks[12], lH = landmarks[23], rH = landmarks[24];
          if (landmarkVisible(lS) && landmarkVisible(rS) && landmarkVisible(lH) && landmarkVisible(rH)) {
            const midS = { x: (lS.x + rS.x) / 2, y: (lS.y + rS.y) / 2 };
            const midH = { x: (lH.x + rH.x) / 2, y: (lH.y + rH.y) / 2 };
            metricAngles.trunk = calculateTruePixelTrunkLean(midS, midH, vw, vh);
          } else {
            metricAngles.trunk = calculateTruePixelTrunkLean(shoulder, hip, vw, vh);
          }
        } else metricAngles.hip = calculateTruePixelJointAngle(shoulder, hip, knee, vw, vh);
      });
    }

    state.currentTelemetry = {
      frame: currentFrame,
      time: currentTime,
      angle: isValid ? kneeAngle : null,
      visibility: poseDetected ? minVis : null,
      isValid,
      poseDetected,
      metrics: metricAngles,
      metricVisibilities,
    };

    if (dom.cameraAngleBanner) {
      let isNonSideOn = false;
      if (landmarks && poseSane && vw > 0 && vh > 0) {
        const lS = landmarks[11], rS = landmarks[12], lH = landmarks[23], rH = landmarks[24];
        if (landmarkVisible(lS) && landmarkVisible(rS) && landmarkVisible(lH) && landmarkVisible(rH)) {
          const shoulderSpanX = Math.abs(lS.x - rS.x) * vw;
          const torsoH = Math.hypot(((lS.x + rS.x) / 2 - (lH.x + rH.x) / 2) * vw, ((lS.y + rS.y) / 2 - (lH.y + rH.y) / 2) * vh);
          if (torsoH > 12 && shoulderSpanX / torsoH > 0.64) {
            isNonSideOn = true;
          }
        }
      }
      dom.cameraAngleBanner.classList.toggle('hidden', !isNonSideOn);
    }

    updateTelemetryUI(state.currentTelemetry);
    renderPoseOverlay(poseSane ? landmarks : null, state.currentTelemetry);
  }

  /**
   * Update live telemetry readouts, visibility badge, and low-visibility banner.
   * @param {object} telemetry
   */
  function updateTelemetryUI(telemetry) {
    const metrics = telemetry.metrics || { knee: telemetry.angle, trunk: null, hip: null };
    const visibilities = telemetry.metricVisibilities || {};
    const activeVisibility = Object.prototype.hasOwnProperty.call(visibilities, state.activeMetric)
      ? visibilities[state.activeMetric]
      : telemetry.visibility;
    const activeAngle = metrics[state.activeMetric];
    const activeValid = Number.isFinite(activeAngle);

    // 1. Visibility readout (#liveVisibilityScore) & canvas badge (#canvasVisibilityBadge)
    if (activeVisibility !== null && activeVisibility !== undefined) {
      const visDecimal = activeVisibility.toFixed(2);
      const visPct = Math.round(activeVisibility * 100);

      if (dom.liveVisibilityScore) {
        dom.liveVisibilityScore.textContent = visDecimal;
        dom.liveVisibilityScore.className = activeValid
          ? 'font-mono text-base font-semibold text-emerald-400 tabular-nums'
          : 'font-mono text-base font-semibold text-rose-400 tabular-nums';
      }

      const visText = activeValid ? `VISIBILITY: ${visPct}%` : `LOW VISIBILITY: ${visPct}%`;
      if (dom.canvasVisibilityBadge) {
        dom.canvasVisibilityBadge.textContent = visText;
        dom.canvasVisibilityBadge.className = activeValid
          ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-sm border border-emerald-500/50 font-mono text-[11px] font-semibold tracking-wider text-emerald-300 uppercase tabular-nums shadow-lg'
          : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/90 backdrop-blur-sm border border-rose-500/70 font-mono text-[11px] font-semibold tracking-wider text-rose-200 uppercase tabular-nums shadow-lg';
      }
      if (dom.canvasVisibilityBadgeMobile) {
        dom.canvasVisibilityBadgeMobile.textContent = visText;
        dom.canvasVisibilityBadgeMobile.className = activeValid
          ? 'inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950 border border-emerald-500/50 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase tabular-nums whitespace-nowrap shrink-0'
          : 'inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/70 font-mono text-[10px] font-semibold tracking-wider text-rose-200 uppercase tabular-nums whitespace-nowrap shrink-0';
      }
    } else {
      if (dom.liveVisibilityScore) {
        dom.liveVisibilityScore.textContent = '—';
        dom.liveVisibilityScore.className = 'font-mono text-base font-semibold text-slate-400 tabular-nums';
      }
      const visText = state.hasLoadedVideo ? 'LOW VISIBILITY: 0%' : 'VISIBILITY: —';
      if (dom.canvasVisibilityBadge) {
        dom.canvasVisibilityBadge.textContent = visText;
        dom.canvasVisibilityBadge.className = state.hasLoadedVideo
          ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/90 backdrop-blur-sm border border-rose-500/70 font-mono text-[11px] font-semibold tracking-wider text-rose-200 uppercase tabular-nums shadow-lg'
          : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 font-mono text-[11px] font-semibold tracking-wider text-slate-300 uppercase tabular-nums shadow-lg';
      }
      if (dom.canvasVisibilityBadgeMobile) {
        dom.canvasVisibilityBadgeMobile.textContent = visText;
        dom.canvasVisibilityBadgeMobile.className = state.hasLoadedVideo
          ? 'inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/70 font-mono text-[10px] font-semibold tracking-wider text-rose-200 uppercase tabular-nums whitespace-nowrap shrink-0'
          : 'inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950 border border-slate-700/80 font-mono text-[10px] font-semibold tracking-wider text-slate-300 uppercase tabular-nums whitespace-nowrap shrink-0';
      }
    }

    // 2. Strict Visibility Guard >= 0.60 for angle KPI & banner
    if (activeValid) {
      if (dom.lowVisibilityBanner) dom.lowVisibilityBanner.classList.add('hidden');
      if (!state.statusFlashTimer) {
        setStatusBar(state.activeMetric === 'knee' ? t('statusPoseLocked') : t('statusMetricLocked'), 'valid');
      }
    } else {
      if (dom.lowVisibilityBanner) {
        dom.lowVisibilityBanner.classList.toggle('hidden', !state.hasLoadedVideo);
      }
      if (!state.statusFlashTimer && state.hasLoadedVideo) {
        setStatusBar(activeVisibility !== null && activeVisibility !== undefined ? t('statusLowVis') : t('statusNoPose'), 'error');
      }
    }

    if (dom.miniKneeAngle) dom.miniKneeAngle.textContent = formatAngle(metrics.knee);
    if (dom.miniTrunkAngle) dom.miniTrunkAngle.textContent = formatAngle(metrics.trunk);
    if (dom.miniHipAngle) dom.miniHipAngle.textContent = formatAngle(metrics.hip);
    if (dom.mobileKneeAngle) dom.mobileKneeAngle.textContent = formatAngle(metrics.knee);
    if (dom.mobileTrunkAngle) dom.mobileTrunkAngle.textContent = formatAngle(metrics.trunk);
    if (dom.mobileHipAngle) dom.mobileHipAngle.textContent = formatAngle(metrics.hip);

    const primaryAngle = metrics[state.activeMetric];
    if (dom.liveKneeAngle) {
      dom.liveKneeAngle.textContent = formatAngle(primaryAngle);
    }
    if (dom.liveMetricHelper) {
      const helperKey = state.activeMetric === 'trunk' ? 'trunkAngleHelper' : state.activeMetric === 'hip' ? 'hipAngleHelper' : 'kneeAngleHelper';
      dom.liveMetricHelper.textContent = t(helperKey);
    }

    if (dom.kinematicDescriptor) {
      let descriptor = '—';
      if (Number.isFinite(primaryAngle)) {
        if (state.activeMetric === 'trunk') {
          descriptor = primaryAngle < 15 ? t('descriptorTrunkUpright') : primaryAngle <= 35 ? t('descriptorTrunkModerate') : t('descriptorTrunkDeep');
        } else if (state.activeMetric === 'hip') {
          descriptor = primaryAngle >= 155 ? t('descriptorHipOpen') : primaryAngle >= 125 ? t('descriptorHipAthletic') : t('descriptorHipDeep');
        } else {
          descriptor = primaryAngle >= 165 ? t('descriptorExtended') : primaryAngle >= 150 ? t('descriptorModerate') : t('descriptorFlexed');
        }
      }
      dom.kinematicDescriptor.textContent = `${t('kinematicPrefix')} ${descriptor}`;
      dom.kinematicDescriptor.className = `inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${Number.isFinite(primaryAngle) ? 'border-amber-400/40 text-amber-300' : 'border-slate-700 text-slate-400'}`;
      if (dom.kinematicDescriptorMobile) {
        dom.kinematicDescriptorMobile.textContent = Number.isFinite(primaryAngle) ? descriptor : `${t('kinematicPrefix')} —`;
        dom.kinematicDescriptorMobile.className = `inline-flex items-center rounded-full border bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold truncate min-w-0 ${Number.isFinite(primaryAngle) ? 'border-amber-400/45 text-amber-300' : 'border-slate-700 text-slate-400'}`;
      }
    }

    updateCanvasPhaseBadge();
    updateRemarkControls();
  }

  /**
   * Render skeleton, highlighted front leg, angle arc, and knee readout pill
   * onto `#poseCanvas` with exact `object-contain` coordinate projection.
   *
   * @param {Array|null} landmarks
   * @param {object} telemetry
   */
  function renderPoseOverlay(landmarks, telemetry) {
    if (!ctx) return;
    const canvasW = dom.poseCanvas.width;
    const canvasH = dom.poseCanvas.height;
    ctx.clearRect(0, 0, canvasW, canvasH);

    if (!state.hasLoadedVideo) return;

    const vw = dom.videoPlayer.videoWidth;
    const vh = dom.videoPlayer.videoHeight;
    const rect = computeObjectContainRect(canvasW, canvasH, vw, vh);

    // Draw locked bowler ROI tracking frame if enabled
    if (state.tracker.enabled && state.tracker.currentBox) {
      const box = state.tracker.currentBox;
      const bx = rect.offsetX + (box.cx - box.w / 2) * rect.drawWidth;
      const by = rect.offsetY + (box.cy - box.h / 2) * rect.drawHeight;
      const bw = box.w * rect.drawWidth;
      const bh = box.h * rect.drawHeight;
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
      ctx.fillRect(bx, Math.max(4, by - 18), 96, 16);
      ctx.fillStyle = '#22D3EE';
      ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('TARGET BOWLER', bx + 6, Math.max(15, by - 7));
      ctx.restore();
    }

    if (!landmarks) return;

    // Project normalized MediaPipe landmarks into canvas-normalized space matching `object-contain`
    const projectedLandmarks = landmarks.map((lm) => ({
      x: (rect.offsetX + lm.x * rect.drawWidth) / canvasW,
      y: (rect.offsetY + lm.y * rect.drawHeight) / canvasH,
      z: lm.z,
      visibility: lm.visibility,
    }));

    // 1. Subtle body-only skeleton (indices 11–32; omit 0–10 face mesh clutter so bowler's face stays clear)
    if (typeof window.drawConnectors === 'function' && window.POSE_CONNECTIONS) {
      const bodyConnections = window.POSE_CONNECTIONS.filter(([a, b]) => a >= 11 && b >= 11);
      window.drawConnectors(ctx, projectedLandmarks, bodyConnections, {
        color: CONFIG.COLORS.skeletonLine,
        lineWidth: 2,
      });
    }
    if (typeof window.drawLandmarks === 'function') {
      const bodyLandmarks = projectedLandmarks.slice(11);
      window.drawLandmarks(ctx, bodyLandmarks, {
        color: CONFIG.COLORS.skeletonDot,
        fillColor: CONFIG.COLORS.skeletonDot,
        lineWidth: 1,
        radius: 2.5,
      });
    }

    // 2. Highlight only the selected metric's sagittal-plane segment pair.
    const idx = CONFIG.LEG_LANDMARKS[state.activeLeg];
    const shoulderIndex = state.activeLeg === 'left' ? 11 : 12;
    const shoulderLm = landmarks[shoulderIndex];
    const hipLm = landmarks[idx.hip];
    const kneeLm = landmarks[idx.knee];
    const ankleLm = landmarks[idx.ankle];
    const points = {
      shoulder: shoulderLm ? landmarkToCanvasPx(shoulderLm, rect) : null,
      hip: hipLm ? landmarkToCanvasPx(hipLm, rect) : null,
      knee: kneeLm ? landmarkToCanvasPx(kneeLm, rect) : null,
      ankle: ankleLm ? landmarkToCanvasPx(ankleLm, rect) : null,
    };
    const metric = state.activeMetric;
    const metricAngle = telemetry && telemetry.metrics ? telemetry.metrics[metric] : telemetry.angle;
    const metricVisibility = telemetry && telemetry.metricVisibilities
      ? telemetry.metricVisibilities[metric]
      : telemetry.visibility;
    const isValid = Number.isFinite(metricAngle) && metricVisibility >= CONFIG.VISIBILITY_THRESHOLD;
    let vertex = null;
    let first = null;
    let last = null;

    if (metric === 'knee') {
      vertex = points.knee;
      first = points.hip;
      last = points.ankle;
    } else if (metric === 'hip') {
      vertex = points.hip;
      first = points.shoulder;
      last = points.knee;
    } else {
      vertex = points.hip;
      first = points.shoulder;
      last = points.hip ? { x: points.hip.x, y: points.hip.y - Math.max(50, canvasH * 0.12) } : null;
    }

    if (!vertex || !first || !last) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isValid ? CONFIG.COLORS.activeLegSegment : CONFIG.COLORS.lowVisSegment;
    ctx.lineWidth = isValid ? 5 : 3;
    if (!isValid) ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(vertex.x, vertex.y);
    ctx.lineTo(first.x, first.y);
    ctx.moveTo(vertex.x, vertex.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();

    // Draw active joint dots BEFORE angle pill so dots never obscure numbers
    ctx.save();
    [vertex, first].forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = isValid ? CONFIG.COLORS.activeLegJoint : CONFIG.COLORS.lowVisJoint;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#090D16';
      ctx.stroke();
    });
    ctx.restore();

    if (isValid) {
      if (metric === 'knee') drawKneeAngleArcAndPill(first, vertex, last, metricAngle, canvasW, canvasH);
      else drawMetricAngleArcAndPill(vertex, first, last, metricAngle, canvasW, canvasH, metric);
    }
  }

  function drawMetricAngleArcAndPill(vertex, first, last, angleDeg, canvasW, canvasH, metric) {
    const a1 = Math.atan2(first.y - vertex.y, first.x - vertex.x);
    const a2 = Math.atan2(last.y - vertex.y, last.x - vertex.x);
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const isCompact = canvasW < 480;
    const radius = clamp(Math.min(canvasW, canvasH) * 0.055, isCompact ? 18 : 22, isCompact ? 28 : 38);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vertex.x, vertex.y);
    ctx.arc(vertex.x, vertex.y, radius, a1, a2, diff < 0);
    ctx.closePath();
    ctx.fillStyle = CONFIG.COLORS.arcFill;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vertex.x, vertex.y, radius, a1, a2, diff < 0);
    ctx.strokeStyle = CONFIG.COLORS.arcStroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const label = `${angleDeg.toFixed(1)}°`;
    const fontSize = isCompact ? 11 : 13;
    const pillH = isCompact ? 20 : 24;
    const padX = isCompact ? 7 : 9;
    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    const width = Math.ceil(ctx.measureText(label).width + padX * 2);

    let centerX;
    let centerY;
    if (metric === 'trunk') {
      // Offset trunk pill cleanly to the side away from the torso/shoulder line
      const leanDir = first.x >= vertex.x ? 1 : -1;
      const sideDir = (vertex.x - leanDir * (width / 2 + 28) > 10 && vertex.x - leanDir * (width / 2 + 28) < canvasW - 10)
        ? -leanDir
        : leanDir;
      centerX = vertex.x + sideDir * (width / 2 + (isCompact ? 20 : 28));
      centerY = (vertex.y + first.y) / 2;
    } else {
      const mid = a1 + diff / 2;
      const dist = radius + width / 2 + (isCompact ? 10 : 14);
      centerX = vertex.x + Math.cos(mid) * dist;
      centerY = vertex.y + Math.sin(mid) * dist;
    }

    centerX = clamp(centerX, width / 2 + 8, canvasW - width / 2 - 8);
    centerY = clamp(centerY, pillH / 2 + 8, canvasH - pillH / 2 - 8);

    // Subtle leader line connecting arc to offset pill
    ctx.beginPath();
    ctx.moveTo(vertex.x, vertex.y);
    ctx.lineTo(centerX, centerY);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    const boxX = centerX - width / 2;
    const boxY = centerY - pillH / 2;
    const r = 6;
    ctx.fillStyle = CONFIG.COLORS.pillBg;
    ctx.strokeStyle = CONFIG.COLORS.pillBorder;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + width - r, boxY);
    ctx.quadraticCurveTo(boxX + width, boxY, boxX + width, boxY + r);
    ctx.lineTo(boxX + width, boxY + pillH - r);
    ctx.quadraticCurveTo(boxX + width, boxY + pillH, boxX + width - r, boxY + pillH);
    ctx.lineTo(boxX + r, boxY + pillH);
    ctx.quadraticCurveTo(boxX, boxY + pillH, boxX, boxY + pillH - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CONFIG.COLORS.pillText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, centerX, centerY + 0.5);
    ctx.restore();
  }

  /**
   * Draw an internal angle wedge/arc at the knee joint and a crisp monospace
   * pill label next to the knee.
   */
  function drawKneeAngleArcAndPill(hipPt, kneePt, anklePt, angleDeg, canvasW, canvasH) {
    const a1 = Math.atan2(hipPt.y - kneePt.y, hipPt.x - kneePt.x);
    const a2 = Math.atan2(anklePt.y - kneePt.y, anklePt.x - kneePt.x);

    // Determine shortest angular sweep between hip and ankle rays
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const anticlockwise = diff < 0;
    const isCompact = canvasW < 480;
    const arcRadius = clamp(Math.min(canvasW, canvasH) * 0.055, isCompact ? 18 : 22, isCompact ? 28 : 38);

    // Draw translucent wedge + golden arc
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(kneePt.x, kneePt.y);
    ctx.arc(kneePt.x, kneePt.y, arcRadius, a1, a2, anticlockwise);
    ctx.closePath();
    ctx.fillStyle = CONFIG.COLORS.arcFill;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(kneePt.x, kneePt.y, arcRadius, a1, a2, anticlockwise);
    ctx.strokeStyle = CONFIG.COLORS.arcStroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Place pill label cleanly beside knee along bisector (away from joint & segments)
    const midAngle = a1 + diff / 2;
    const labelText = `${angleDeg.toFixed(1)}°`;
    const fontSize = isCompact ? 11 : 13;
    const pillPadX = isCompact ? 7 : 9;
    const pillH = isCompact ? 20 : 24;

    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    const textMetrics = ctx.measureText(labelText);
    const pillW = Math.ceil(textMetrics.width + pillPadX * 2);

    const labelDist = arcRadius + pillW / 2 + (isCompact ? 8 : 12);
    let centerX = kneePt.x + Math.cos(midAngle) * labelDist;
    let centerY = kneePt.y + Math.sin(midAngle) * labelDist;

    // Keep pill safely inside canvas viewport
    const margin = 8;
    centerX = clamp(centerX, pillW / 2 + margin, canvasW - pillW / 2 - margin);
    centerY = clamp(centerY, pillH / 2 + margin, canvasH - pillH / 2 - margin);

    const boxX = centerX - pillW / 2;
    const boxY = centerY - pillH / 2;
    const r = 6;

    // Rounded pill path
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + pillW - r, boxY);
    ctx.quadraticCurveTo(boxX + pillW, boxY, boxX + pillW, boxY + r);
    ctx.lineTo(boxX + pillW, boxY + pillH - r);
    ctx.quadraticCurveTo(boxX + pillW, boxY + pillH, boxX + pillW - r, boxY + pillH);
    ctx.lineTo(boxX + r, boxY + pillH);
    ctx.quadraticCurveTo(boxX, boxY + pillH, boxX, boxY + pillH - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();

    ctx.fillStyle = CONFIG.COLORS.pillBg;
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = CONFIG.COLORS.pillBorder;
    ctx.stroke();

    ctx.fillStyle = CONFIG.COLORS.pillText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, centerX, centerY + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 9. VIDEO LOADING, PLAYBACK LOOP & FRAME-BY-FRAME TRANSPORT
  // ==========================================================================

  /**
   * Release any previously created local blob URL.
   */
  function revokeActiveObjectUrl() {
    if (state.activeObjectUrl) {
      URL.revokeObjectURL(state.activeObjectUrl);
      state.activeObjectUrl = null;
    }
  }

  /**
   * Reset active clip marks when a new video is loaded.
   * (Spell tracker deliveries persist across clips so Over 1 and Over 6 clips
   * can be analyzed sequentially in one session.)
   */
  function resetCurrentClipMarks() {
    state.markedBFC = null;
    state.markedFFC = null;
    state.markedRelease = null;
    state.markedFT = null;
    state.activePhaseType = null;
    state.autoScanCompleted = false;
    state.isAutoScanning = false;
    state.autoScanWaiter = null;
    state.lastLandmarks = null;
    state.currentTelemetry = {
      frame: 0,
      time: 0,
      angle: null,
      visibility: null,
      isValid: false,
      poseDetected: false,
    };
    updatePhaseSummaryUI();
    clearBowlerLock(false);
    updatePhaseActionControls();
    setScanProgress(0, false);
  }

  /**
   * Load the bundled sample bowling clip from ./assets/sample-bowling.mp4.
   */
  function loadSampleVideo() {
    if (state.isAutoScanning) return;
    stopPlaybackLoop();
    dom.videoPlayer.pause();
    revokeActiveObjectUrl();

    state.isLoadingSample = true;
    state.hasLoadedVideo = false;
    resetCurrentClipMarks();
    clearPoseCanvas();
    setStatusBar(t('statusLoadingSample'), 'neutral');

    dom.videoPlayer.src = CONFIG.SAMPLE_VIDEO_URL;
    dom.videoPlayer.load();
  }

  /**
   * Load a user-selected local side-on bowling video file.
   * @param {File} file
   */
  function loadUploadedVideo(file) {
    if (!file || state.isAutoScanning) return;

    stopPlaybackLoop();
    dom.videoPlayer.pause();
    revokeActiveObjectUrl();

    state.isLoadingSample = false;
    state.hasLoadedVideo = false;
    resetCurrentClipMarks();
    clearPoseCanvas();

    const objectUrl = URL.createObjectURL(file);
    state.activeObjectUrl = objectUrl;

    dom.videoPlayer.src = objectUrl;
    dom.videoPlayer.load();
  }

  /**
   * Update timeline scrubber value and monospace Frame / Time display.
   */
  function updateTimecodeUI() {
    const currentTime = dom.videoPlayer.currentTime || 0;
    const frame = timeToFrame(currentTime);

    if (dom.timelineSlider && Number.isFinite(dom.videoPlayer.duration)) {
      dom.timelineSlider.value = String(currentTime);
    }
    if (dom.frameTimeDisplay) {
      dom.frameTimeDisplay.textContent = `Frame: ${frame} | Time: ${currentTime.toFixed(2)}s`;
    }

    updateCanvasPhaseBadge();
  }

  /**
   * Update top-left canvas phase indicator badge contextually.
   */
  function updateCanvasPhaseBadge() {
    if (!dom.canvasPhaseBadge) return;

    const baseClasses =
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-sm border font-mono text-[11px] font-semibold tracking-wider uppercase tabular-nums shadow-lg';

    if (!state.hasLoadedVideo) {
      dom.canvasPhaseBadge.style.borderColor = '';
      dom.canvasPhaseBadge.style.color = '';
      dom.canvasPhaseBadge.className = `${baseClasses} border-slate-700/80 text-cyan-300`;
      dom.canvasPhaseBadge.textContent = t('canvasPhaseReady');
      return;
    }

    const currentFrame = timeToFrame(dom.videoPlayer.currentTime || 0);

    const activePhase = PHASES.find((phase) => {
      const mark = state[phase.stateKey];
      return mark && currentFrame === mark.frame;
    });
    if (activePhase) {
      dom.canvasPhaseBadge.className = `${baseClasses} border-slate-500/70 text-white`;
      dom.canvasPhaseBadge.style.borderColor = activePhase.color;
      dom.canvasPhaseBadge.style.color = activePhase.color;
      dom.canvasPhaseBadge.textContent = t(activePhase.canvasKey).replace('{frame}', currentFrame);
    } else if (!dom.videoPlayer.paused && !dom.videoPlayer.ended) {
      dom.canvasPhaseBadge.style.borderColor = '';
      dom.canvasPhaseBadge.style.color = '';
      dom.canvasPhaseBadge.className = `${baseClasses} border-cyan-500/45 text-cyan-300`;
      dom.canvasPhaseBadge.textContent = `${t('canvasPlaying')} • ${state.playbackRate}x`;
    } else {
      dom.canvasPhaseBadge.style.borderColor = '';
      dom.canvasPhaseBadge.style.color = '';
      dom.canvasPhaseBadge.className = `${baseClasses} border-slate-700/80 text-slate-200`;
      dom.canvasPhaseBadge.textContent = t('canvasInspect').replace('{frame}', currentFrame);
    }
    if (dom.canvasPhaseBadgeMobile && dom.canvasPhaseBadge) {
      dom.canvasPhaseBadgeMobile.textContent = dom.canvasPhaseBadge.textContent;
      dom.canvasPhaseBadgeMobile.className = dom.canvasPhaseBadge.className
        .replace(/px-2\.5 py-1/g, 'px-2 py-0.5')
        .replace(/text-\[11px\]/g, 'text-[10px]') + ' truncate min-w-0';
    }
  }

  /**
   * Update Play/Pause button label based on video playback state.
   */
  function syncPlayPauseButton() {
    if (!dom.btnPlayPause) return;
    const isPlaying = state.hasLoadedVideo && !dom.videoPlayer.paused && !dom.videoPlayer.ended;
    dom.btnPlayPause.textContent = isPlaying ? t('btnPause') : t('btnPlay');
  }

  /**
   * Animation frame loop during active playback.
   */
  function playbackLoop() {
    if (!state.hasLoadedVideo || dom.videoPlayer.paused || dom.videoPlayer.ended) {
      stopPlaybackLoop();
      return;
    }

    updateTimecodeUI();
    processCurrentFrame();
    state.rafId = requestAnimationFrame(playbackLoop);
  }

  /**
   * Stop the playback requestAnimationFrame loop.
   */
  function stopPlaybackLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  /**
   * Toggle video play/pause cleanly.
   */
  function togglePlayPause() {
    if (!state.hasLoadedVideo) {
      setStatusBar(t('statusNeedVideo'), 'warn', true);
      return;
    }

    if (dom.videoPlayer.paused || dom.videoPlayer.ended) {
      if (dom.videoPlayer.ended) {
        dom.videoPlayer.currentTime = 0;
      }
      dom.videoPlayer.playbackRate = state.playbackRate;
      const playPromise = dom.videoPlayer.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          console.warn('[PaceIQ] Playback start prevented:', err);
        });
      }
    } else {
      dom.videoPlayer.pause();
    }
  }

  /**
   * Pause and seek to a target timestamp in seconds, running Pose on arrival.
   * @param {number} targetTimeSec
   */
  function seekToTime(targetTimeSec) {
    if (!state.hasLoadedVideo) return;

    const duration = Number.isFinite(dom.videoPlayer.duration) ? dom.videoPlayer.duration : 0;
    const clampedTime = clamp(targetTimeSec, 0, duration);

    if (!dom.videoPlayer.paused) {
      dom.videoPlayer.pause();
    }

    const delta = Math.abs((dom.videoPlayer.currentTime || 0) - clampedTime);
    dom.videoPlayer.currentTime = clampedTime;
    updateTimecodeUI();

    // If timestamp didn't change enough to emit `seeked`, run Pose directly
    if (delta < 0.0005) {
      processCurrentFrame();
    }
  }

  /**
   * Step video forward or backward by N frames (nominal 30 FPS).
   * @param {number} frameDelta (-1 or +1)
   */
  function stepFrames(frameDelta) {
    if (!state.hasLoadedVideo) {
      setStatusBar(t('statusNeedVideo'), 'warn', true);
      return;
    }

    const targetTime = (dom.videoPlayer.currentTime || 0) + frameDelta * CONFIG.FRAME_DURATION;
    seekToTime(targetTime);
  }

  /**
   * Set playback speed and update segmented speed pill styling.
   * @param {number} rate (0.25 | 0.5 | 1.0)
   */
  function setPlaybackSpeed(rate) {
    state.playbackRate = rate;
    dom.videoPlayer.playbackRate = rate;

    const speedButtons = [
      { el: dom.btnSpeed025, val: 0.25 },
      { el: dom.btnSpeed050, val: 0.5 },
      { el: dom.btnSpeed100, val: 1.0 },
    ];

    const activeClasses =
      'px-2.5 py-1.5 rounded-md font-mono text-xs font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 transition-colors cursor-pointer tabular-nums';
    const inactiveClasses =
      'px-2.5 py-1.5 rounded-md font-mono text-xs font-medium text-slate-400 hover:text-slate-200 border border-transparent transition-colors cursor-pointer tabular-nums';

    speedButtons.forEach(({ el, val }) => {
      if (!el) return;
      const isActive = Math.abs(val - rate) < 0.01;
      el.setAttribute('aria-pressed', String(isActive));
      el.className = isActive ? activeClasses : inactiveClasses;
    });

    updateCanvasPhaseBadge();
  }

  // ==========================================================================
  // 10. FRONT LEG SELECTION & BILINGUAL LOCALIZATION
  // ==========================================================================

  /**
   * Switch active front leg ('left' or 'right') and re-evaluate current pose.
   * @param {'left'|'right'} leg
   */
  function setActiveLeg(leg) {
    if (state.isAutoScanning) return;
    const nextLeg = leg === 'right' ? 'right' : 'left';
    const legChanged = nextLeg !== state.activeLeg;
    state.activeLeg = nextLeg;
    if (legChanged) {
      state.autoScanCompleted = false;
      state.activePhaseType = null;
      PHASES.forEach((phase) => {
        const mark = state[phase.stateKey];
        if (mark && mark.method === 'auto_detected') state[phase.stateKey] = null;
      });
      updatePhaseSummaryUI();
    }

    const activeClasses =
      'px-2.5 py-1.5 rounded-md text-xs font-medium bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 transition-colors cursor-pointer';
    const inactiveClasses =
      'px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-400 hover:text-slate-200 border border-transparent transition-colors cursor-pointer';

    if (dom.btnLegLeft) {
      const isLeft = state.activeLeg === 'left';
      dom.btnLegLeft.setAttribute('aria-pressed', String(isLeft));
      dom.btnLegLeft.className = isLeft ? activeClasses : inactiveClasses;
    }

    if (dom.btnLegRight) {
      const isRight = state.activeLeg === 'right';
      dom.btnLegRight.setAttribute('aria-pressed', String(isRight));
      dom.btnLegRight.className = isRight ? activeClasses : inactiveClasses;
    }

    const mobileActiveClasses =
      'min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 transition-colors cursor-pointer';
    const mobileInactiveClasses =
      'min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium text-slate-400 hover:text-slate-200 border border-transparent transition-colors cursor-pointer';

    if (dom.btnLegLeftMobile) {
      const isLeft = state.activeLeg === 'left';
      dom.btnLegLeftMobile.setAttribute('aria-pressed', String(isLeft));
      dom.btnLegLeftMobile.className = isLeft ? mobileActiveClasses : mobileInactiveClasses;
    }

    if (dom.btnLegRightMobile) {
      const isRight = state.activeLeg === 'right';
      dom.btnLegRightMobile.setAttribute('aria-pressed', String(isRight));
      dom.btnLegRightMobile.className = isRight ? mobileActiveClasses : mobileInactiveClasses;
    }

    if (dom.activeLegLabel) {
      dom.activeLegLabel.textContent =
        state.activeLeg === 'left' ? t('legLeftShort') : t('legRightShort');
    }
    state.autoScanCompleted = false;

    // Instantly re-compute angle & redraw overlay using cached landmarks
    if (state.hasLoadedVideo && state.lastLandmarks) {
      evaluateAndRenderPose(state.lastLandmarks);
    }
  }

  function setActiveMetric(metric) {
    state.activeMetric = ['knee', 'trunk', 'hip'].includes(metric) ? metric : 'knee';
    const buttons = [
      { element: dom.btnMetricKnee, key: 'knee' },
      { element: dom.btnMetricTrunk, key: 'trunk' },
      { element: dom.btnMetricHip, key: 'hip' },
      { element: dom.btnMetricKneeMobile, key: 'knee' },
      { element: dom.btnMetricTrunkMobile, key: 'trunk' },
      { element: dom.btnMetricHipMobile, key: 'hip' },
    ];
    buttons.forEach(({ element, key }) => {
      if (!element) return;
      const active = state.activeMetric === key;
      element.setAttribute('aria-pressed', String(active));
    });
    if (state.hasLoadedVideo && state.lastLandmarks) evaluateAndRenderPose(state.lastLandmarks);
    else updateTelemetryUI(state.currentTelemetry);
  }

  /**
   * Apply English ('en') or Sinhala ('si') localization across all `data-i18n` nodes.
   * @param {'en'|'si'} lang
   */
  function setLanguage(lang) {
    state.lang = lang === 'si' ? 'si' : 'en';
    document.documentElement.lang = state.lang;

    const activeClasses =
      'min-h-[32px] lg:min-h-0 px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/35 transition-colors cursor-pointer';
    const inactiveClasses =
      'min-h-[32px] lg:min-h-0 px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-medium text-slate-400 hover:text-slate-200 border border-transparent transition-colors cursor-pointer';

    if (dom.btnLangEn) {
      const isEn = state.lang === 'en';
      dom.btnLangEn.setAttribute('aria-pressed', String(isEn));
      dom.btnLangEn.className = isEn ? activeClasses : inactiveClasses;
    }
    if (dom.btnLangSi) {
      const isSi = state.lang === 'si';
      dom.btnLangSi.setAttribute('aria-pressed', String(isSi));
      dom.btnLangSi.className = isSi ? activeClasses : inactiveClasses;
    }

    // Translate all static elements marked with data-i18n
    const nodes = document.querySelectorAll('[data-i18n]');
    nodes.forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (!key) return;
      // Skip live status bar and play/pause button if video is active so dynamic state stays accurate
      if (node === dom.poseStatusBar || node === dom.btnPlayPause || node === dom.canvasPhaseBadge || node === dom.canvasPhaseBadgeMobile) {
        return;
      }
      const translated = t(key);
      if (translated) {
        node.textContent = translated;
      }
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
    });

    // Update dynamic UI components to reflect new language
    if (dom.activeLegLabel) {
      dom.activeLegLabel.textContent =
        state.activeLeg === 'left' ? t('legLeftShort') : t('legRightShort');
    }
    syncPlayPauseButton();
    updateCanvasPhaseBadge();
    updatePhaseSummaryUI();
    setScanProgress(state.scanPercent, state.isAutoScanning);
    updatePhaseActionControls();
    updateBowlerLockUI();
    updateSpellCountBadge();
    updateTelemetryUI(state.currentTelemetry);
    renderHistory();
    if (!state.statusFlashTimer) {
      refreshStatusBarFromTelemetry();
    }
  }

  // ==========================================================================
  // 11. MANUAL FOUR-PHASE MARKING + INSTANT JUMP
  // ==========================================================================

  /**
   * Capture a manually verified delivery phase after the existing visibility gate.
   * @param {'bfc'|'ffc'|'release'|'ft'} phaseType
   */
  function markPhase(phaseType, method = 'manual_verified') {
    if (state.isAutoScanning) return;
    const phase = PHASES.find((item) => item.type === phaseType);
    if (!phase) return;
    if (!state.hasLoadedVideo) {
      setStatusBar(t('statusNeedVideo'), 'warn', true);
      return;
    }

    if (!state.currentTelemetry.isValid || state.currentTelemetry.angle === null) {
      setStatusBar(t('statusMarkBlocked'), 'error', true);
      return;
    }

    const markRecord = {
      frame: state.currentTelemetry.frame,
      time: state.currentTelemetry.time,
      angle: Number(state.currentTelemetry.angle.toFixed(1)),
      visibility: Number(state.currentTelemetry.visibility.toFixed(3)),
      metrics: {
        knee: Number.isFinite(state.currentTelemetry.metrics && state.currentTelemetry.metrics.knee)
          ? Number(state.currentTelemetry.metrics.knee.toFixed(1))
          : Number(state.currentTelemetry.angle.toFixed(1)),
        trunk: Number.isFinite(state.currentTelemetry.metrics && state.currentTelemetry.metrics.trunk)
          ? Number(state.currentTelemetry.metrics.trunk.toFixed(1))
          : null,
        hip: Number.isFinite(state.currentTelemetry.metrics && state.currentTelemetry.metrics.hip)
          ? Number(state.currentTelemetry.metrics.hip.toFixed(1))
          : null,
      },
      metricVisibilities: { ...(state.currentTelemetry.metricVisibilities || {}) },
      trackedBox: state.tracker.enabled && state.tracker.currentBox ? { ...state.tracker.currentBox } : null,
      method,
    };

    state[phase.stateKey] = markRecord;
    state.activePhaseType = phaseType;
    updatePhaseSummaryUI();
    updateCanvasPhaseBadge();
    updatePhaseActionControls();
    const statusKey = {
      bfc: 'statusBfcMarked',
      ffc: 'statusFfcMarked',
      release: 'statusReleaseMarked',
      ft: 'statusFtMarked',
    }[phaseType];
    setStatusBar(`${t(statusKey)} • Frame ${markRecord.frame} (${markRecord.angle.toFixed(1)}°)`, 'valid', true);
  }

  /**
   * Return the front-knee angle for current or legacy phase records.
   */
  function getMarkKnee(mark) {
    if (!mark) return null;
    return Number.isFinite(mark.metrics && mark.metrics.knee) ? mark.metrics.knee : mark.angle;
  }

  function getMarkMetric(mark, metric) {
    if (!mark || !mark.metrics) return null;
    const visibility = mark.metricVisibilities && mark.metricVisibilities[metric];
    if (Number.isFinite(visibility) && visibility < CONFIG.VISIBILITY_THRESHOLD) return null;
    return Number.isFinite(mark.metrics[metric]) ? mark.metrics[metric] : null;
  }

  function setScanProgress(percent, visible) {
    state.scanPercent = clamp(percent, 0, 100);
    if (dom.scanProgressPanel) dom.scanProgressPanel.classList.toggle('hidden', !visible);
    if (dom.scanProgressText) {
      dom.scanProgressText.textContent = t('scanProgressIdle').replace('{percent}', Math.round(state.scanPercent));
    }
    if (dom.scanProgressBar) dom.scanProgressBar.style.width = `${state.scanPercent}%`;
    const progressBar = dom.scanProgressBar && dom.scanProgressBar.parentElement;
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(Math.round(state.scanPercent)));
  }

  function updatePhaseActionControls() {
    const duration = Number.isFinite(dom.videoPlayer.duration) && dom.videoPlayer.duration > 0
      ? dom.videoPlayer.duration
      : 0;
    const defaultPositions = { bfc: 18, ffc: 42, release: 62, ft: 82 };

    PHASES.forEach((phase) => {
      const mark = state[phase.stateKey];
      const button = dom[phase.actionButtonId];
      if (button) {
        button.disabled = state.isAutoScanning;
        button.setAttribute('aria-pressed', String(state.activePhaseType === phase.type));
        button.classList.toggle('is-active', state.activePhaseType === phase.type);
        button.textContent = t(phase.actionKey);
        button.title = mark ? `${t(phase.nameKey)} — Frame ${mark.frame}` : t(phase.nameKey);
        const pct = mark && duration > 0
          ? clamp((mark.time / duration) * 100, 4, 96)
          : defaultPositions[phase.type];
        button.style.left = `${pct.toFixed(1)}%`;
      }
      const card = dom[phase.summaryCardId];
      if (card) card.classList.toggle('is-active', state.activePhaseType === phase.type);
      const frameButton = dom[phase.frameId];
      if (frameButton) frameButton.disabled = state.isAutoScanning || !mark;
    });
    updateRemarkControls();
    if (dom.btnAutoDetectPhases) dom.btnAutoDetectPhases.disabled = state.isAutoScanning;
    if (dom.btnResetClipMarks) dom.btnResetClipMarks.disabled = state.isAutoScanning;
  }

  function updateRemarkControls() {
    PHASES.forEach((phase) => {
      const remarkButton = dom[phase.remarkButtonId];
      if (remarkButton) {
        remarkButton.disabled = state.isAutoScanning || !state.hasLoadedVideo ||
          !state.currentTelemetry.isValid || !Number.isFinite(state.currentTelemetry.angle);
      }
    });
  }

  /**
   * Refresh phase values, frame links, phase deltas, and quick-jump buttons.
   */
  function updatePhaseSummaryUI() {
    PHASES.forEach((phase) => {
      const mark = state[phase.stateKey];
      const angleElement = dom[phase.angleId];
      const trunkElement = dom[phase.trunkId];
      const hipElement = dom[phase.hipId];
      const frameElement = dom[phase.frameId];
      const methodBadge = dom[phase.badgeId];
      if (angleElement) angleElement.textContent = formatAngle(getMarkKnee(mark));
      if (trunkElement) trunkElement.textContent = formatAngle(getMarkMetric(mark, 'trunk'));
      if (hipElement) hipElement.textContent = formatAngle(getMarkMetric(mark, 'hip'));
      if (frameElement) {
          frameElement.disabled = !mark || state.isAutoScanning;
        frameElement.textContent = mark ? `Frame ${mark.frame}` : t(phase.emptyKey);
      }
      if (methodBadge) {
        methodBadge.textContent = mark
          ? t(mark.method === 'auto_detected' ? 'badgeAuto' : 'badgeVerified')
          : '—';
        methodBadge.className = mark
          ? 'rounded border border-cyan-400/30 px-1 py-0.5 font-mono text-[8px] text-cyan-200'
          : 'rounded border border-slate-700 px-1 py-0.5 font-mono text-[8px] text-slate-500';
      }
    });
    updatePhaseActionControls();

    const bfcKnee = getMarkKnee(state.markedBFC);
    const ffcKnee = getMarkKnee(state.markedFFC);
    const releaseKnee = getMarkKnee(state.markedRelease);
    const ftKnee = getMarkKnee(state.markedFT);
    if (dom.bfcFfcDeltaValue) {
      dom.bfcFfcDeltaValue.textContent = Number.isFinite(bfcKnee) && Number.isFinite(ffcKnee)
        ? formatSignedDelta(ffcKnee - bfcKnee) : '—°';
    }
    if (dom.kneeDeltaValue) {
      dom.kneeDeltaValue.textContent = Number.isFinite(ffcKnee) && Number.isFinite(releaseKnee)
        ? formatSignedDelta(releaseKnee - ffcKnee) : '—°';
    }
    if (dom.releaseFtDeltaValue) {
      dom.releaseFtDeltaValue.textContent = Number.isFinite(releaseKnee) && Number.isFinite(ftKnee)
        ? formatSignedDelta(ftKnee - releaseKnee) : '—°';
    }
  }

  /**
   * Seek directly to a marked phase frame and run Pose immediately.
   * @param {'bfc'|'ffc'|'release'|'ft'} phaseType
   */
  function jumpToMarkedPhase(phaseType) {
    if (state.isAutoScanning) return;
    const phase = PHASES.find((item) => item.type === phaseType);
    const target = phase && state[phase.stateKey];
    if (!target || !state.hasLoadedVideo) return;
    if (state.tracker.enabled && target.trackedBox) {
      state.tracker.currentBox = { ...target.trackedBox };
      state.tracker.velocity = { vx: 0, vy: 0 };
      state.tracker.consecutiveMisses = 0;
    }
    state.activePhaseType = phaseType;
    updatePhaseActionControls();
    seekToTime(target.time);
  }

  function clearClipPhaseMarks() {
    if (state.isAutoScanning) return;
    PHASES.forEach((phase) => { state[phase.stateKey] = null; });
    state.activePhaseType = null;
    state.autoScanCompleted = false;
    updatePhaseSummaryUI();
    updateCanvasPhaseBadge();
    setStatusBar(t('statusMarksReset'), 'neutral', true);
  }

  function setAutoScanBusy(isBusy) {
    state.isAutoScanning = isBusy;
    [
      dom.btnSampleVideo, dom.btnEmptySample, dom.videoUploadInput, dom.btnLegLeft, dom.btnLegRight, dom.btnLegLeftMobile, dom.btnLegRightMobile,
      dom.btnPrevFrame, dom.btnPlayPause, dom.btnNextFrame,
      dom.btnSpeed025, dom.btnSpeed050, dom.btnSpeed100, dom.timelineSlider, dom.fpsSelect, dom.btnLockBowler, dom.btnClearBowlerLock,
    ].forEach((control) => {
      if (control) control.disabled = isBusy;
    });
    updatePhaseActionControls();
  }

  function waitForVideoSeek(targetTime) {
    const duration = Number.isFinite(dom.videoPlayer.duration) ? dom.videoPlayer.duration : 0;
    const time = clamp(targetTime, 0, duration);
    if (Math.abs(dom.videoPlayer.currentTime - time) < 0.0005) {
      try {
        dom.videoPlayer.currentTime = time;
      } catch (error) {
        return Promise.reject(error);
      }
      updateTimecodeUI();
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      let timeoutId;
      const cleanup = () => {
        clearTimeout(timeoutId);
        dom.videoPlayer.removeEventListener('seeked', onSeeked);
        dom.videoPlayer.removeEventListener('error', onError);
      };
      const onSeeked = () => {
        cleanup();
        updateTimecodeUI();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error('Video seek failed during phase scan.'));
      };
      timeoutId = setTimeout(() => {
        cleanup();
        reject(new Error('Timed out waiting for video seek.'));
      }, 8000);
      dom.videoPlayer.addEventListener('seeked', onSeeked);
      dom.videoPlayer.addEventListener('error', onError);
      try {
        dom.videoPlayer.currentTime = time;
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }

  function requestPoseResultsForScan() {
    return new Promise((resolve, reject) => {
      let timeoutId;
      const cleanup = () => {
        clearTimeout(timeoutId);
        if (state.autoScanWaiter === onResults) state.autoScanWaiter = null;
      };
      const onResults = (results) => {
        cleanup();
        resolve(results);
      };
      const scanTimeoutMs = state.poseWarmedUp ? 10000 : 25000;
      timeoutId = setTimeout(() => {
        cleanup();
        reject(new Error('Timed out waiting for MediaPipe Pose results.'));
      }, scanTimeoutMs);
      state.autoScanWaiter = onResults;
      try {
        const poseSource = getPoseInputSource();
        Promise.resolve(state.poseInstance.send({ image: poseSource })).catch((error) => {
          cleanup();
          reject(error);
        });
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }

  function getScanLandmark(landmarks, index) {
    const point = landmarks && landmarks[index];
    return point && Number.isFinite(point.x) && Number.isFinite(point.y) ? point : null;
  }

  function getScanVisibility(point) {
    return point && Number.isFinite(point.visibility) ? point.visibility : 0;
  }

  /**
   * Compute scale-invariant arm elevation & extension metrics for a given arm.
   * Normalizing by torsoHeight ensures run-up frames close to the camera NEVER
   * outscore an overhead bowling release frame farther down the pitch.
   */
  function computeArmBiomechanics(landmarks, side, torsoHeightPx, vw, vh) {
    const sIdx = side === 'right' ? 12 : 11;
    const eIdx = side === 'right' ? 14 : 13;
    const wIdx = side === 'right' ? 16 : 15;
    const shoulder = getScanLandmark(landmarks, sIdx);
    const elbow = getScanLandmark(landmarks, eIdx);
    const wrist = getScanLandmark(landmarks, wIdx);
    const minVis = Math.min(getScanVisibility(shoulder), getScanVisibility(elbow), getScanVisibility(wrist));
    if (!shoulder || !wrist || getScanVisibility(shoulder) < 0.45 || getScanVisibility(wrist) < 0.45 || torsoHeightPx < 8) {
      return { valid: false, wristAboveShoulder: -Infinity, elbowAboveShoulder: -Infinity, elbowAngle: null, vis: minVis };
    }
    const wristAboveShoulder = ((shoulder.y - wrist.y) * vh) / torsoHeightPx;
    const elbowAboveShoulder = elbow && getScanVisibility(elbow) >= 0.45
      ? ((shoulder.y - elbow.y) * vh) / torsoHeightPx
      : 0;
    const elbowAngle = elbow && getScanVisibility(elbow) >= 0.45
      ? calculateTruePixelJointAngle(shoulder, elbow, wrist, vw, vh)
      : null;
    return { valid: true, wristAboveShoulder, elbowAboveShoulder, elbowAngle, vis: minVis };
  }

  function extractAutoScanSample(results, time, trackedBox) {
    const landmarks = results && Array.isArray(results.poseLandmarks) ? results.poseLandmarks : null;
    const leg = CONFIG.LEG_LANDMARKS[state.activeLeg];
    const frontShoulderIndex = state.activeLeg === 'left' ? 11 : 12;
    const backHipIndex = state.activeLeg === 'left' ? 24 : 23;
    const backAnkleIndex = state.activeLeg === 'left' ? 28 : 27;

    const frontHip = getScanLandmark(landmarks, leg.hip);
    const frontKnee = getScanLandmark(landmarks, leg.knee);
    const frontAnkle = getScanLandmark(landmarks, leg.ankle);
    const backHip = getScanLandmark(landmarks, backHipIndex);
    const backAnkle = getScanLandmark(landmarks, backAnkleIndex);
    const frontShoulder = getScanLandmark(landmarks, frontShoulderIndex);
    const leftShoulder = getScanLandmark(landmarks, 11);
    const rightShoulder = getScanLandmark(landmarks, 12);
    const leftHip = getScanLandmark(landmarks, 23);
    const rightHip = getScanLandmark(landmarks, 24);
    const leftAnkle = getScanLandmark(landmarks, 27);
    const rightAnkle = getScanLandmark(landmarks, 28);

    const vw = dom.videoPlayer.videoWidth || 1;
    const vh = dom.videoPlayer.videoHeight || 1;

    // Scale-invariant torso reference height in true video pixels
    let torsoHeightPx = 0;
    if (leftShoulder && rightShoulder && leftHip && rightHip) {
      const smx = ((leftShoulder.x + rightShoulder.x) / 2) * vw;
      const smy = ((leftShoulder.y + rightShoulder.y) / 2) * vh;
      const hmx = ((leftHip.x + rightHip.x) / 2) * vw;
      const hmy = ((leftHip.y + rightHip.y) / 2) * vh;
      torsoHeightPx = Math.hypot(smx - hmx, smy - hmy);
    } else if (frontShoulder && frontHip) {
      torsoHeightPx = Math.hypot((frontShoulder.x - frontHip.x) * vw, (frontShoulder.y - frontHip.y) * vh);
    }

    const frontVisibility = frontHip && frontKnee && frontAnkle
      ? Math.min(getScanVisibility(frontHip), getScanVisibility(frontKnee), getScanVisibility(frontAnkle))
      : 0;
    const trunkVisibility = frontShoulder && frontHip
      ? Math.min(getScanVisibility(frontShoulder), getScanVisibility(frontHip)) : 0;
    const hipVisibility = frontShoulder && frontHip && frontKnee
      ? Math.min(getScanVisibility(frontShoulder), getScanVisibility(frontHip), getScanVisibility(frontKnee))
      : 0;

    const bothShouldersHips = landmarkVisible(leftShoulder) && landmarkVisible(rightShoulder) &&
      landmarkVisible(leftHip) && landmarkVisible(rightHip);
    const trunkVal = trunkVisibility >= CONFIG.VISIBILITY_THRESHOLD
      ? (bothShouldersHips
        ? calculateTruePixelTrunkLean(
            { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 },
            { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 },
            vw, vh
          )
        : calculateTruePixelTrunkLean(frontShoulder, frontHip, vw, vh))
      : null;

    const metrics = {
      knee: frontVisibility >= CONFIG.VISIBILITY_THRESHOLD
        ? calculateTruePixelKneeAngle(frontHip, frontKnee, frontAnkle, vw, vh) : null,
      trunk: trunkVal,
      hip: hipVisibility >= CONFIG.VISIBILITY_THRESHOLD
        ? calculateTruePixelJointAngle(frontShoulder, frontHip, frontKnee, vw, vh) : null,
    };

    // Expected bowling arm: right arm for left front leg, left arm for right front leg
    const expectedArmSide = state.activeLeg === 'left' ? 'right' : 'left';
    const oppositeArmSide = expectedArmSide === 'right' ? 'left' : 'right';
    const expectedArm = computeArmBiomechanics(landmarks, expectedArmSide, torsoHeightPx, vw, vh);
    const oppositeArm = computeArmBiomechanics(landmarks, oppositeArmSide, torsoHeightPx, vw, vh);

    const hasBothAnkles = leftAnkle && rightAnkle &&
      getScanVisibility(leftAnkle) >= 0.45 &&
      getScanVisibility(rightAnkle) >= 0.45 &&
      torsoHeightPx > 8;
    const strideRatio = hasBothAnkles
      ? Math.hypot((leftAnkle.x - rightAnkle.x) * vw, (leftAnkle.y - rightAnkle.y) * vh) / torsoHeightPx
      : 0;

    const frontAnkleDrop = frontAnkle && frontHip && torsoHeightPx > 8
      ? ((frontAnkle.y - frontHip.y) * vh) / torsoHeightPx
      : null;
    const backAnkleDrop = backAnkle && backHip && getScanVisibility(backAnkle) >= 0.45 && torsoHeightPx > 8
      ? ((backAnkle.y - backHip.y) * vh) / torsoHeightPx
      : null;

    const scoreArmRelease = (arm) => {
      if (!arm || !arm.valid) return -Infinity;
      const straightBonus = Number.isFinite(arm.elbowAngle) && arm.elbowAngle >= 130 ? 0.45 : 0;
      const strideBonus = Math.min(strideRatio, 2.2) * 0.22;
      const trunkBonus = Number.isFinite(trunkVal) ? Math.min(trunkVal / 45, 1.0) * 0.25 : 0;
      return arm.wristAboveShoulder * 1.55 + Math.max(0, arm.elbowAboveShoulder) * 0.70 + straightBonus + strideBonus + trunkBonus;
    };

    const expectedReleaseScore = scoreArmRelease(expectedArm);
    const oppositeReleaseScore = scoreArmRelease(oppositeArm);

    return {
      time,
      frame: timeToFrame(time),
      torsoHeightPx,
      frontAnkleX: frontAnkle ? frontAnkle.x : null,
      frontAnkleY: frontAnkle ? frontAnkle.y : null,
      backAnkleX: backAnkle ? backAnkle.x : null,
      backAnkleY: backAnkle ? backAnkle.y : null,
      frontAnkleDrop,
      backAnkleDrop,
      strideRatio,
      wristAboveShoulder: expectedArm.valid ? expectedArm.wristAboveShoulder : (oppositeArm.valid ? oppositeArm.wristAboveShoulder : null),
      expectedWristAbove: expectedArm.valid ? expectedArm.wristAboveShoulder : -Infinity,
      oppositeWristAbove: oppositeArm.valid ? oppositeArm.wristAboveShoulder : -Infinity,
      elbowAngle: expectedArm.valid ? expectedArm.elbowAngle : null,
      releaseScore: expectedReleaseScore,
      expectedReleaseScore,
      oppositeReleaseScore,
      metrics,
      metricVisibilities: { knee: frontVisibility, trunk: trunkVisibility, hip: hipVisibility },
      visibility: frontVisibility,
      trackedBox: trackedBox ? { ...trackedBox } : null,
      isValid:
        frontVisibility >= CONFIG.VISIBILITY_THRESHOLD &&
        Number.isFinite(metrics.knee) &&
        isAnatomicallySanePose(frontShoulder, frontHip, frontKnee, frontAnkle, metrics.hip, vw, vh),
    };
  }

  function nearestScanFrame(frames, time) {
    return frames.reduce((best, frame) =>
      Math.abs(frame.time - time) < Math.abs(best.time - time) ? frame : best
    );
  }

  function findReleaseCandidate(samples) {
    const valid = samples.filter((s) => s.isValid).sort((a, b) => a.time - b.time);
    if (!valid.length) return null;

    // Reserve at least 2 valid frames before Release (for BFC & FFC) and 1 after (for FT)
    // whenever possible so all 4 delivery phases are guaranteed to be distinct frames.
    const candidates = valid.length >= 4 ? valid.slice(2, valid.length - 1) : valid;

    // Compute neighborhood-smoothed release score so single-frame MediaPipe glitches
    // cannot beat the true multi-frame overhead delivery peak.
    const smoothedScore = (sample) => {
      const idx = valid.indexOf(sample);
      const prev = idx > 0 ? valid[idx - 1] : null;
      const next = idx >= 0 && idx < valid.length - 1 ? valid[idx + 1] : null;
      const neighborBonus =
        ((prev && Number.isFinite(prev.expectedWristAbove) && prev.expectedWristAbove > 0.15) ? 0.35 : 0) +
        ((next && Number.isFinite(next.expectedWristAbove) && next.expectedWristAbove > 0.15) ? 0.35 : 0);
      return (Number.isFinite(sample.expectedReleaseScore) ? sample.expectedReleaseScore : -Infinity) + neighborBonus;
    };

    // Strongly prefer true overhead wrist height (> 0.35 torso above shoulder) so chest-high
    // gather frames never beat actual overhead ball release.
    const expectedHigh = candidates.filter((s) => Number.isFinite(s.expectedWristAbove) && s.expectedWristAbove > 0.35);
    if (expectedHigh.length) {
      return expectedHigh.reduce((best, s) => (smoothedScore(s) > smoothedScore(best) ? s : best));
    }
    const expectedOverhead = candidates.filter((s) => Number.isFinite(s.expectedWristAbove) && s.expectedWristAbove > 0.15);
    if (expectedOverhead.length) {
      return expectedOverhead.reduce((best, s) => (s.expectedReleaseScore > best.expectedReleaseScore ? s : best));
    }
    const oppositeHigh = candidates.filter((s) => Number.isFinite(s.oppositeWristAbove) && s.oppositeWristAbove > 0.35);
    if (oppositeHigh.length) {
      return oppositeHigh.reduce((best, s) => (s.oppositeReleaseScore > best.oppositeReleaseScore ? s : best));
    }
    const scored = candidates.filter((s) => Number.isFinite(s.expectedReleaseScore));
    if (scored.length) {
      return scored.reduce((best, s) => (s.expectedReleaseScore > best.expectedReleaseScore ? s : best));
    }
    return candidates[Math.floor(candidates.length * 0.65)];
  }

  function detectFourPhaseSamples(samples) {
    const valid = samples.filter((s) => s.isValid).sort((a, b) => a.time - b.time);
    if (!valid.length) throw new Error('NO_VALID_FRAMES');

    // Compute per-frame ankle speeds (normalized by torso) for foot-plant stability scoring
    for (let i = 0; i < valid.length; i += 1) {
      const curr = valid[i];
      const prev = i > 0 ? valid[i - 1] : null;
      const dt = prev ? Math.max(0.01, curr.time - prev.time) : 1;
      if (prev && curr.frontAnkleY !== null && prev.frontAnkleY !== null) {
        curr.frontAnkleSpeed = Math.hypot(curr.frontAnkleX - prev.frontAnkleX, curr.frontAnkleY - prev.frontAnkleY) / dt;
      } else {
        curr.frontAnkleSpeed = 1;
      }
      if (prev && curr.backAnkleY !== null && prev.backAnkleY !== null) {
        curr.backAnkleSpeed = Math.hypot(curr.backAnkleX - prev.backAnkleX, curr.backAnkleY - prev.backAnkleY) / dt;
      } else {
        curr.backAnkleSpeed = 1;
      }
    }

    // 1. BALL RELEASE — peak overhead bowling arm extension (scale-invariant, clip-consistent arm)
    const release = findReleaseCandidate(valid);

    const releaseIdx = valid.indexOf(release);
    // 2. FFC (Front Foot Contact) — prefer 0.16s to 0.90s BEFORE Release so FFC never overlaps Release
    const ffcPool = releaseIdx >= 2 ? valid.slice(1, releaseIdx) : valid.filter((s) => s.frame < release.frame);
    const ffcStrictWindow = ffcPool.filter((s) =>
      s.time >= release.time - 0.90 &&
      s.time <= release.time - 0.16
    );
    const ffcWindow = ffcStrictWindow.length
      ? ffcStrictWindow
      : ffcPool.filter((s) => s.time >= release.time - 0.90 && s.time <= release.time - 0.08);
    let ffc;
    if (ffcWindow.length) {
      ffc = ffcWindow.reduce((best, s) => {
        const stridePart = Number.isFinite(s.strideRatio) ? s.strideRatio * 1.25 : 0;
        const dropPart = Number.isFinite(s.frontAnkleDrop) ? s.frontAnkleDrop * 0.85 : 0;
        const plantPart = 1 / (1 + (s.frontAnkleSpeed || 0) * 2.5);
        const timingBias = 1 - Math.abs((release.time - s.time) - 0.36) * 0.55;
        // Penalize frames where bowling arm is already raised overhead (belongs to Release, not FFC)
        const armOverheadVal = Number.isFinite(s.expectedWristAbove) ? s.expectedWristAbove : (Number.isFinite(s.wristAboveShoulder) ? s.wristAboveShoulder : 0);
        const overheadPenalty = armOverheadVal > 0.20 ? (armOverheadVal - 0.15) * 1.8 : 0;
        const score = stridePart + dropPart + plantPart * 0.65 + timingBias * 0.35 - overheadPenalty;
        return score > best.score ? { frame: s, score } : best;
      }, { frame: ffcWindow[0], score: -Infinity }).frame;
    } else {
      ffc = ffcPool.length ? nearestScanFrame(ffcPool, release.time - 0.32) : release;
    }

    // 3. BFC (Back Foot Contact) — prefer 0.14s to 0.95s BEFORE FFC (fallback 0.06s for short clips)
    const bfcStrictWindow = valid.filter((s) =>
      s.frame < ffc.frame &&
      s.time >= ffc.time - 0.95 &&
      s.time <= ffc.time - 0.14
    );
    const bfcWindow = bfcStrictWindow.length
      ? bfcStrictWindow
      : valid.filter((s) => s.frame < ffc.frame && s.time >= ffc.time - 0.95 && s.time <= ffc.time - 0.06);
    let bfc;
    if (bfcWindow.length) {
      bfc = bfcWindow.reduce((best, s) => {
        const dropPart = Number.isFinite(s.backAnkleDrop) ? s.backAnkleDrop * 1.15 : 0;
        const plantPart = 1 / (1 + (s.backAnkleSpeed || 0) * 2.5);
        const timingBias = 1 - Math.abs((ffc.time - s.time) - 0.35) * 0.45;
        const score = dropPart + plantPart * 0.70 + timingBias * 0.25;
        return score > best.score ? { frame: s, score } : best;
      }, { frame: bfcWindow[0], score: -Infinity }).frame;
    } else {
      const beforeFfc = valid.filter((s) => s.frame < ffc.frame);
      bfc = beforeFfc.length ? nearestScanFrame(beforeFfc, ffc.time - 0.28) : ffc;
    }

    // 4. FT (Follow-Through) — adaptive 0.10s to 0.90s AFTER Release: bowling arm swings down past hip
    const ftWindow = valid.filter((s) =>
      s.frame > release.frame &&
      s.time >= release.time + 0.10 &&
      s.time <= release.time + 0.90
    );
    let ft;
    if (ftWindow.length) {
      ft = ftWindow.reduce((best, s) => {
        const armDownPart = Number.isFinite(s.wristAboveShoulder) ? -s.wristAboveShoulder * 1.2 : 0;
        const trunkPart = Number.isFinite(s.metrics.trunk) ? (s.metrics.trunk / 60) * 0.45 : 0;
        const timingBias = 1 - Math.abs((s.time - release.time) - 0.38) * 0.45;
        const score = armDownPart + trunkPart + timingBias * 0.25;
        return score > best.score ? { frame: s, score } : best;
      }, { frame: ftWindow[0], score: -Infinity }).frame;
    } else {
      const afterRelease = valid.filter((s) => s.frame > release.frame);
      ft = afterRelease.length ? nearestScanFrame(afterRelease, release.time + 0.30) : release;
    }

    return { bfc, ffc, release, ft };
  }

  function makeAutoPhaseMark(sample) {
    return {
      frame: sample.frame,
      time: sample.time,
      angle: Number.isFinite(sample.metrics.knee) ? Number(sample.metrics.knee.toFixed(1)) : null,
      visibility: Number.isFinite(sample.visibility) ? Number(sample.visibility.toFixed(3)) : null,
      metrics: {
        knee: Number.isFinite(sample.metrics.knee) ? Number(sample.metrics.knee.toFixed(1)) : null,
        trunk: Number.isFinite(sample.metrics.trunk) ? Number(sample.metrics.trunk.toFixed(1)) : null,
        hip: Number.isFinite(sample.metrics.hip) ? Number(sample.metrics.hip.toFixed(1)) : null,
      },
      metricVisibilities: { ...sample.metricVisibilities },
      trackedBox: sample.trackedBox ? { ...sample.trackedBox } : null,
      method: 'auto_detected',
    };
  }

  /**
   * Scan a sorted list of timestamps. When target bowler lock is active,
   * tracks smoothly outward (forward + backward) from `seedTime` using `seedBox`
   * so the ROI never loses the bowler across run-up and delivery.
   */
  async function scanTimeSequence(times, seedTime, seedBox, onStepProgress) {
    const collected = [];
    let completed = 0;
    const total = times.length || 1;

    const runOrderedList = async (orderedTimes, startBox) => {
      if (state.tracker.enabled && startBox) {
        state.tracker.currentBox = { ...startBox };
        state.tracker.velocity = { vx: 0, vy: 0 };
        state.tracker.consecutiveMisses = 0;
      }
      for (let i = 0; i < orderedTimes.length; i += 1) {
        const time = orderedTimes[i];
        await waitForVideoSeek(time);
        const results = await requestPoseResultsForScan();
        const landmarks = results && Array.isArray(results.poseLandmarks) ? results.poseLandmarks : null;
        const accepted = updateTrackerFromLandmarks(landmarks, time);
        const effectiveLandmarks = accepted ? landmarks : null;
        const effectiveResults = accepted ? results : { poseLandmarks: null };
        evaluateAndRenderPose(effectiveLandmarks);
        collected.push(extractAutoScanSample(effectiveResults, time, state.tracker.enabled ? state.tracker.currentBox : null));
        completed += 1;
        onStepProgress(completed / total);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };

    // Always scan strictly forward (left -> right) so playback never jumps backward
    const orderedForward = [...times].sort((a, b) => a - b);
    await runOrderedList(orderedForward, state.tracker.enabled ? seedBox : null);

    return collected.sort((a, b) => a.time - b.time);
  }

  let toastHideTimer = null;
  function showToast(message, durationMs = 2800) {
    if (!dom.paceiqToast || !dom.paceiqToastText) return;
    dom.paceiqToastText.textContent = message;
    dom.paceiqToast.classList.remove('opacity-0', 'translate-y-2');
    dom.paceiqToast.classList.add('opacity-100', 'translate-y-0');
    if (toastHideTimer) clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
      if (!dom.paceiqToast) return;
      dom.paceiqToast.classList.remove('opacity-100', 'translate-y-0');
      dom.paceiqToast.classList.add('opacity-0', 'translate-y-2');
      toastHideTimer = null;
    }, durationMs);
  }

  async function autoDetectDeliveryPhases(targetPhaseAfterScan = 'ffc', forceRescan = false) {
    const phaseType = PHASES.some((phase) => phase.type === targetPhaseAfterScan)
      ? targetPhaseAfterScan : 'ffc';
    const targetPhase = PHASES.find((phase) => phase.type === phaseType);
    if (!state.hasLoadedVideo) {
      setStatusBar(t('scanNoVideo'), 'warn', true);
      return false;
    }
    if (state.isAutoScanning) return false;
    if (state.autoScanCompleted && !forceRescan) {
      await jumpToMarkedPhase(phaseType);
      return true;
    }
    if (!state.poseInstance) {
      setStatusBar(t('scanPoseUnavailable'), 'error', true);
      return false;
    }

    const duration = Number(dom.videoPlayer.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      setStatusBar(t('scanFailed'), 'error', true);
      return false;
    }

    // If user clicked 'Tap Bowler in Video' and then jumped straight to Auto-Detect,
    // cleanly exit selection mode so the UI never stays stuck waiting for a video tap.
    if (state.tracker.selecting) {
      state.tracker.selecting = false;
      updateBowlerLockUI();
    }

    state.pendingPoseRequest = false;
    setAutoScanBusy(true);
    stopPlaybackLoop();
    dom.videoPlayer.pause();
    clearPoseCanvas();
    setScanProgress(0, true);
    setStatusBar(t('scanPass1Progress').replace('{percent}', '0'), 'neutral');
    let scanSucceeded = false;
    try {
      // Wait for first-load MediaPipe WASM/model warm-up if still initializing
      if (state.poseInitPromise && !state.poseWarmedUp) {
        const loadingLabel = state.lang === 'si'
          ? 'AI Pose ආකෘතිය මුල්වරට සූදානම් වෙමින්…'
          : 'Loading AI Pose model for first-time scan…';
        if (dom.scanProgressText) dom.scanProgressText.textContent = loadingLabel;
        setStatusBar(loadingLabel, 'neutral');
        await Promise.race([
          state.poseInitPromise,
          new Promise((resolve) => setTimeout(resolve, 18000)),
        ]);
      }

      // Bounded wait for any in-flight frame inference (prevents infinite hang on cold start)
      const waitDeadline = Date.now() + (state.poseWarmedUp ? 4000 : 18000);
      while (state.isProcessingFrame && Date.now() < waitDeadline) {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      if (state.isProcessingFrame) {
        state.isProcessingFrame = false;
      }

      // Ensure video frame buffer is decoded before sending to MediaPipe
      if (dom.videoPlayer.readyState < 2) {
        await new Promise((resolve) => {
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            dom.videoPlayer.removeEventListener('loadeddata', done);
            dom.videoPlayer.removeEventListener('canplay', done);
            resolve();
          };
          dom.videoPlayer.addEventListener('loadeddata', done, { once: true });
          dom.videoPlayer.addEventListener('canplay', done, { once: true });
          setTimeout(done, 4000);
        });
      }

      // PASS 1: Coarse scan across clip (0% -> 60%) to locate the delivery stride
      const coarseStep = clamp(duration / 45, 0.10, 0.18);
      const coarseTimes = [];
      for (let time = 0; time <= duration; time += coarseStep) {
        coarseTimes.push(Math.min(duration, time));
      }
      if (!coarseTimes.length) coarseTimes.push(0);

      const coarseSamples = await scanTimeSequence(
        coarseTimes,
        state.tracker.anchorTime,
        state.tracker.anchorBox,
        (ratio) => {
          const pct = Math.round(ratio * 60);
          setScanProgress(pct, true);
          if (dom.scanProgressText) dom.scanProgressText.textContent = t('scanPass1Progress').replace('{percent}', String(pct));
          setStatusBar(t('scanPass1Progress').replace('{percent}', String(pct)), 'neutral');
        }
      );

      const roughRelease = findReleaseCandidate(coarseSamples);
      if (!roughRelease) throw new Error('NO_VALID_FRAMES');

      // PASS 2: High-resolution 1-frame fine scan around the delivery window (60% -> 100%)
      const fineStart = Math.max(0, roughRelease.time - 1.50);
      const fineEnd = Math.min(duration, roughRelease.time + 0.95);
      const fineStep = Math.max(CONFIG.FRAME_DURATION, (fineEnd - fineStart) / 65);
      const fineTimes = [];
      for (let time = fineStart; time <= fineEnd + 1e-4; time += fineStep) {
        fineTimes.push(clamp(time, 0, duration));
      }

      // Seed Pass 2 from the earliest tracked box near fineStart so Pass 2 tracks strictly forward
      const trackedCoarse = coarseSamples.filter((s) => s.trackedBox);
      const fineStartMatch = trackedCoarse.length ? nearestScanFrame(trackedCoarse, fineStart) : null;
      const fineSeedBox = (fineStartMatch && fineStartMatch.trackedBox) || roughRelease.trackedBox || state.tracker.anchorBox;
      const fineSamples = await scanTimeSequence(
        fineTimes,
        fineStart,
        fineSeedBox,
        (ratio) => {
          const pct = 60 + Math.round(ratio * 40);
          setScanProgress(pct, true);
          if (dom.scanProgressText) dom.scanProgressText.textContent = t('scanPass2Progress').replace('{percent}', String(pct));
          setStatusBar(t('scanPass2Progress').replace('{percent}', String(pct)), 'neutral');
        }
      );

      const combinedSamples = fineSamples.filter((s) => s.isValid).length >= 4
        ? fineSamples
        : [...coarseSamples, ...fineSamples];

      const detected = detectFourPhaseSamples(combinedSamples);
      PHASES.forEach((phase) => {
        state[phase.stateKey] = makeAutoPhaseMark(detected[phase.type]);
      });
      state.autoScanCompleted = true;
      state.activePhaseType = phaseType;
      updatePhaseSummaryUI();

      const targetMark = state[targetPhase.stateKey];
      if (state.tracker.enabled && targetMark && targetMark.trackedBox) {
        state.tracker.currentBox = { ...targetMark.trackedBox };
      }
      await waitForVideoSeek(targetMark.time);
      await processCurrentFrame(true);
      scanSucceeded = true;
      setStatusBar(t('scanComplete'), 'valid', true);
      showToast(t('toastScanDone'));
      return true;
    } catch (error) {
      const message = error && error.message === 'NO_VALID_FRAMES'
        ? t('scanNoValidFrames')
        : t('scanFailed');
      if (!error || error.message !== 'NO_VALID_FRAMES') {
        console.warn('[PaceIQ] Automatic phase scan did not complete:', error);
      }
      setStatusBar(message, 'error', true);
      return false;
    } finally {
      setAutoScanBusy(false);
      setScanProgress(scanSucceeded ? 100 : 0, false);
      updatePhaseSummaryUI();
      updateCanvasPhaseBadge();
    }
  }

  async function handlePhaseAction(phaseType) {
    const phase = PHASES.find((item) => item.type === phaseType);
    if (!phase || state.isAutoScanning) return;
    if (state[phase.stateKey]) {
      await jumpToMarkedPhase(phaseType);
      return;
    }
    await autoDetectDeliveryPhases(phaseType);
  }

  // ==========================================================================
  // 12. OVER 1 VS. OVER 6 SPELL TRACKER
  // ==========================================================================

  /**
   * Log the current delivery's marked phases into the spell tracker.
   */
  function logCurrentDelivery() {
    if (!PHASES.some((phase) => state[phase.stateKey])) {
      setStatusBar(t('statusLogBlocked'), 'warn', true);
      return;
    }

    const over = clamp(parseInt(dom.overSelect ? dom.overSelect.value : '1', 10) || 1, 1, 10);
    const rawBall = parseInt(dom.ballNumberInput ? dom.ballNumberInput.value : '1', 10);
    const ball = clamp(Number.isFinite(rawBall) ? rawBall : 1, 1, 6);

    const marks = {};
    PHASES.forEach((phase) => {
      marks[phase.type] = state[phase.stateKey] ? { ...state[phase.stateKey] } : null;
    });
    const delta = marks.ffc && marks.release
      ? getMarkKnee(marks.release) - getMarkKnee(marks.ffc) : null;

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      over,
      ball,
      leg: state.activeLeg,
      ...marks,
      delta,
    };
    // Update existing (over, ball) in place so re-logging never creates duplicate counts
    const existingIdx = state.loggedDeliveries.findIndex((d) => d.over === over && d.ball === ball);
    if (existingIdx >= 0) {
      state.loggedDeliveries[existingIdx] = entry;
    } else {
      state.loggedDeliveries.push(entry);
    }
    const saved = persistArray(CONFIG.BIOMECH_STORAGE_KEY, state.loggedDeliveries);

    // Auto-advance ball 1..6, then advance to next over (up to Over 10)
    if (ball < 6) {
      if (dom.ballNumberInput) dom.ballNumberInput.value = String(ball + 1);
    } else {
      if (dom.ballNumberInput) dom.ballNumberInput.value = '1';
      if (dom.overSelect && over < 10) dom.overSelect.value = String(over + 1);
    }

    renderSpellTracker();
    renderHistory();
    if (saved && marks.ffc && marks.release && marks.ffc.frame === marks.release.frame) {
      setStatusBar(t('statusSameFrameNote'), 'warn');
    } else if (saved) {
      setStatusBar(`${t('statusDeliveryLogged')} • Over ${over}, Ball ${ball}`, 'valid', true);
    }
  }

  /**
   * Compute mean FFC knee angle for a given over number (1 or 6).
   * @param {number} overNum
   * @returns {number|null}
   */
  function computeOverAverageMetric(overNum, phaseKey, metricKey) {
    const values = state.loggedDeliveries
      .filter((d) => d.over === overNum && d[phaseKey])
      .map((d) => (metricKey === 'knee' ? getMarkKnee(d[phaseKey]) : getMarkMetric(d[phaseKey], metricKey)))
      .filter((val) => Number.isFinite(val));
    if (values.length === 0) return null;
    return values.reduce((acc, val) => acc + val, 0) / values.length;
  }

  function computeOverAverageFfcAngle(overNum) {
    return computeOverAverageMetric(overNum, 'ffc', 'knee');
  }

  /**
   * Update logged balls count badge text.
   */
  function updateSpellCountBadge() {
    if (!dom.loggedBallsCount) return;
    const count = state.loggedDeliveries.length;
    const suffix = count === 1 ? t('ballLoggedSingular') : t('ballsLoggedSuffix');
    dom.loggedBallsCount.textContent = `${count} ${suffix}`;
  }

  /**
   * Re-render the logged deliveries table and Over 1 vs. Over 6 comparison averages.
   */
  function renderSpellTracker() {
    updateSpellCountBadge();

    // Dynamically compare First Logged Over vs. Latest Logged Over (defaults to Over 1 vs. Over 6)
    const loggedOvers = [...new Set(state.loggedDeliveries.map((d) => d.over).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
    const firstOver = loggedOvers.length >= 1 ? loggedOvers[0] : 1;
    const lastOver = loggedOvers.length >= 2 ? loggedOvers[loggedOvers.length - 1] : (firstOver === 6 ? 1 : 6);
    const overPrefix = state.lang === 'si' ? 'ඕවරය ' : 'Over ';
    if (dom.spellColFirstHeader) dom.spellColFirstHeader.textContent = `${overPrefix}${firstOver}`;
    if (dom.spellColLastHeader) dom.spellColLastHeader.textContent = `${overPrefix}${lastOver}`;

    const over1Avg = computeOverAverageMetric(firstOver, 'ffc', 'knee');
    const over6Avg = computeOverAverageMetric(lastOver, 'ffc', 'knee');
    const overDiff = over1Avg !== null && over6Avg !== null ? over6Avg - over1Avg : null;

    const over1Trunk = computeOverAverageMetric(firstOver, 'release', 'trunk');
    const over6Trunk = computeOverAverageMetric(lastOver, 'release', 'trunk');
    const trunkDiff = over1Trunk !== null && over6Trunk !== null ? over6Trunk - over1Trunk : null;

    const over1Hip = computeOverAverageMetric(firstOver, 'ffc', 'hip');
    const over6Hip = computeOverAverageMetric(lastOver, 'ffc', 'hip');
    const hipDiff = over1Hip !== null && over6Hip !== null ? over6Hip - over1Hip : null;

    if (dom.over1AvgAngle) dom.over1AvgAngle.textContent = formatAngle(over1Avg);
    if (dom.over6AvgAngle) dom.over6AvgAngle.textContent = formatAngle(over6Avg);
    if (dom.overDeltaAngle) dom.overDeltaAngle.textContent = formatSignedDelta(overDiff);

    if (dom.over1TrunkAvg) dom.over1TrunkAvg.textContent = formatAngle(over1Trunk);
    if (dom.over6TrunkAvg) dom.over6TrunkAvg.textContent = formatAngle(over6Trunk);
    if (dom.overTrunkDelta) dom.overTrunkDelta.textContent = formatSignedDelta(trunkDiff);

    if (dom.over1HipAvg) dom.over1HipAvg.textContent = formatAngle(over1Hip);
    if (dom.over6HipAvg) dom.over6HipAvg.textContent = formatAngle(over6Hip);
    if (dom.overHipDelta) dom.overHipDelta.textContent = formatSignedDelta(hipDiff);

    if (dom.baselineDrift) {
      if (overDiff === null) {
        dom.baselineDrift.textContent = t('baselineDriftEmpty');
        dom.baselineDrift.className = 'text-[11px] leading-snug text-slate-400 max-w-[240px]';
      } else if (Math.abs(overDiff) <= 5.8) {
        dom.baselineDrift.textContent = t('driftNearErrorNote').replace('{value}', formatSignedDelta(overDiff));
        dom.baselineDrift.className = 'text-[11px] leading-snug text-amber-300/90 max-w-[240px]';
      } else {
        dom.baselineDrift.textContent = t('driftExceedsErrorNote').replace('{value}', formatSignedDelta(overDiff));
        dom.baselineDrift.className = 'text-[11px] leading-snug text-cyan-300 max-w-[240px]';
      }
    }

    // Render compact delivery table rows safely via DOM nodes
    if (!dom.deliveryLogBody) return;
    dom.deliveryLogBody.innerHTML = '';

    state.loggedDeliveries.forEach((entry) => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-900/70 transition-colors';

      const tdOver = document.createElement('td');
      tdOver.className = 'py-1.5 px-2.5 text-slate-300';
      tdOver.textContent = `O${entry.over}`;

      const tdBall = document.createElement('td');
      tdBall.className = 'py-1.5 px-2 text-slate-300';
      tdBall.textContent = `B${entry.ball}`;

      const tdDelta = document.createElement('td');
      tdDelta.className = 'py-1.5 px-2.5 text-right text-slate-200';
      tdDelta.textContent = formatSignedDelta(entry.delta);

      const phaseCells = PHASES.map((phase) => {
        const cell = document.createElement('td');
        const mark = entry[phase.type] || null;
        const knee = getMarkKnee(mark);
        const trunk = getMarkMetric(mark, 'trunk');
        const hip = getMarkMetric(mark, 'hip');
        cell.className = 'py-1.5 px-2 text-right whitespace-nowrap';
        cell.style.color = phase.color;
        cell.title = mark ? `Frame ${mark.frame} · Visibility ${Number.isFinite(mark.visibility) ? mark.visibility.toFixed(3) : '—'}` : '';
        cell.textContent = `K ${formatAngle(knee)} / T ${formatAngle(trunk)} / H ${formatAngle(hip)}`;
        return cell;
      });

      [tdOver, tdBall, ...phaseCells, tdDelta].forEach((cell) => tr.appendChild(cell));

      dom.deliveryLogBody.appendChild(tr);
    });
  }

  // ==========================================================================
  // 13. EXPORTS: SAGITTAL-PLANE CSV & PRINT-READY PDF REPORT
  // ==========================================================================

  /**
   * Export each marked phase with all valid sagittal-plane metrics.
   */
  function exportSpellCsv() {
    if (state.loggedDeliveries.length === 0) {
      setStatusBar(t('statusExportEmpty'), 'warn', true);
      return;
    }

    const header = 'over,ball,frame,phase,knee_angle_deg,trunk_lean_deg,hip_angle_deg,joint_visibility,marking_method';
    const rows = [header];

    const csvPhaseNames = {
      bfc: 'back_foot_contact',
      ffc: 'front_foot_contact',
      release: 'ball_release',
      ft: 'follow_through',
    };
    state.loggedDeliveries.forEach((entry) => {
      PHASES.map((phase, order) => ({ phase, order, mark: entry[phase.type] || null }))
        .filter((item) => item.mark)
        .sort((a, b) => (a.mark.frame - b.mark.frame) || (a.order - b.order))
        .forEach(({ phase, mark }) => {
          rows.push([
            entry.over,
            entry.ball,
            mark.frame,
            csvPhaseNames[phase.type],
            Number.isFinite(getMarkKnee(mark)) ? getMarkKnee(mark).toFixed(1) : '',
            Number.isFinite(getMarkMetric(mark, 'trunk')) ? getMarkMetric(mark, 'trunk').toFixed(1) : '',
            Number.isFinite(getMarkMetric(mark, 'hip')) ? getMarkMetric(mark, 'hip').toFixed(1) : '',
            Number.isFinite(mark.visibility) ? mark.visibility.toFixed(3) : '',
            mark.method || 'manual',
          ].join(','));
        });
    });

    const csvContent = rows.join('\n');
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'EXPORT_FILE',
          content: csvContent,
          filename: CONFIG.CSV_FILENAME,
          mimeType: 'text/csv',
        })
      );
      setStatusBar(t('statusCsvExported'), 'valid', true);
      return;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = CONFIG.CSV_FILENAME;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    setStatusBar(t('statusCsvExported'), 'valid', true);
  }

  /**
   * Open a clean, print-ready HTML report in a new window and invoke window.print().
   */
  function exportPdfReport() {
    if (state.loggedDeliveries.length === 0) {
      setStatusBar(t('statusExportEmpty'), 'warn', true);
      return;
    }

    const isNativeApp = Boolean(
      window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function'
    );

    const loggedOvers = [...new Set(state.loggedDeliveries.map((d) => d.over).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
    const firstOver = loggedOvers.length >= 1 ? loggedOvers[0] : 1;
    const lastOver = loggedOvers.length >= 2 ? loggedOvers[loggedOvers.length - 1] : (firstOver === 6 ? 1 : 6);
    const overFirstAvg = computeOverAverageFfcAngle(firstOver);
    const overLastAvg = computeOverAverageFfcAngle(lastOver);
    const overDiff = overFirstAvg !== null && overLastAvg !== null ? overLastAvg - overFirstAvg : null;
    const generatedAt = new Date().toLocaleString();

    const tableRowsHtml = state.loggedDeliveries
      .map((entry) => {
        const phaseCells = PHASES.map((phase) => {
          const mark = entry[phase.type] || null;
          const metrics = `K ${formatAngle(getMarkKnee(mark))} / T ${formatAngle(getMarkMetric(mark, 'trunk'))} / H ${formatAngle(getMarkMetric(mark, 'hip'))}`;
          const frame = mark ? `#${mark.frame}` : '—';
          const visibility = mark && Number.isFinite(mark.visibility) ? mark.visibility.toFixed(2) : '—';
          return `<td class="mono">${escapeHtml(metrics)} <span class="muted">(${escapeHtml(frame)}, v:${escapeHtml(visibility)})</span></td>`;
        }).join('');
        const deltaText = formatSignedDelta(entry.delta);

        return `
          <tr>
            <td class="nowrap">Over ${escapeHtml(entry.over)}</td>
            <td class="nowrap">Ball ${escapeHtml(entry.ball)}</td>
            ${phaseCells}
            <td class="mono nowrap">${escapeHtml(deltaText)}</td>
          </tr>
        `;
      })
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>PaceIQ Sri Lanka — 2D Fast-Bowling Front-Knee Report</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4 portrait; margin: 12mm; }
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 18px 20px;
      line-height: 1.4;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .brand { font-size: 19px; font-weight: 700; margin: 4px 0 0; letter-spacing: -0.02em; }
    .subtitle { font-size: 11px; color: #475569; margin: 3px 0 0; }
    .badge {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      font-weight: 600;
      padding: 3px 7px;
      border-radius: 5px;
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #f59e0b;
    }
    .meta { text-align: right; font-size: 11px; color: #475569; white-space: nowrap; }
    h2 {
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: #334155;
      margin: 14px 0 8px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .kpi-card {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: 9px 10px;
      background: #f8fafc;
    }
    .kpi-label { font-size: 10px; color: #475569; text-transform: uppercase; }
    .kpi-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 3px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      margin-bottom: 14px;
    }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 7px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f1f5f9;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #334155;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .nowrap { white-space: nowrap; }
    .muted { color: #64748b; font-size: 10px; }
    .evidence-box {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: 10px 12px;
      background: #f8fafc;
      font-size: 11px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .evidence-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 8px;
    }
    .disclaimer {
      font-size: 10px;
      color: #475569;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      margin-top: 8px;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <span class="badge">2D BOWLING LAB</span>
      <h1 class="brand">PaceIQ Sri Lanka — Front-Knee Biomechanics Report</h1>
      <p class="subtitle">Exploratory 2D Side-On Frame-by-Frame Delivery Inspector (180° = Straight / Locked)</p>
    </div>
    <div class="meta">
      <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      <div><strong>Active Front Leg:</strong> ${escapeHtml(state.activeLeg === 'left' ? 'Left Leg' : 'Right Leg')}</div>
      <div><strong>Logged Deliveries:</strong> ${escapeHtml(state.loggedDeliveries.length)}</div>
    </div>
  </div>

  <h2>Over ${escapeHtml(firstOver)} vs. Over ${escapeHtml(lastOver)} Spell Summary (FFC Front-Knee Angle)</h2>
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Over ${escapeHtml(firstOver)} Average (FFC)</div>
      <div class="kpi-val">${escapeHtml(formatAngle(overFirstAvg))}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Over ${escapeHtml(lastOver)} Average (FFC)</div>
      <div class="kpi-val">${escapeHtml(formatAngle(overLastAvg))}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Spell Difference (O${escapeHtml(lastOver)} − O${escapeHtml(firstOver)})</div>
      <div class="kpi-val">${escapeHtml(formatSignedDelta(overDiff))}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Balls Logged</div>
      <div class="kpi-val">${escapeHtml(state.loggedDeliveries.length)}</div>
    </div>
  </div>

  <h2>Logged Deliveries Table</h2>
  <table>
    <thead>
      <tr>
        <th>Over</th>
        <th>Ball</th>
        <th>BFC: K / T / H · Frame · Visibility</th>
        <th>FFC: K / T / H · Frame · Visibility</th>
        <th>Release: K / T / H · Frame · Visibility</th>
        <th>Follow-Through: K / T / H · Frame · Visibility</th>
        <th>FFC → Release Δ</th>
      </tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>

  <h2>Measurement Evidence &amp; Scientific Scope</h2>
  <div class="evidence-box">
    <div class="evidence-grid">
      <div><strong>Visibility Guard:</strong> <span class="mono">&gt;= 0.60 (MediaPipe 2D)</span></div>
      <div><strong>Coordinate Space:</strong> <span class="mono">True Video Pixels</span></div>
      <div><strong>Kinovea Validation Baseline:</strong> <span class="mono">±5.8° MAE Target</span></div>
    </div>
    <div class="disclaimer">
      <strong>Scientific Disclaimer:</strong> Exploratory 2D side-on visual coaching inspector operating strictly in projected 2D video pixel coordinates. Joint landmarks with visibility scores below 0.60 are automatically withheld as “—” and excluded from manual phase marking. Results represent descriptive 2D kinematics only and are non-diagnostic.
    </div>
  </div>
</body>
</html>`;

    if (isNativeApp) {
      try {
        window.ReactNativeWebView.postMessage(
          JSON.stringify({
            type: 'EXPORT_PDF',
            html: htmlDoc,
            filename: 'paceiq-biomechanics-report.pdf',
          })
        );
        setStatusBar(
          state.lang === 'si' ? 'PDF වාර්තාව සකසමින් පවතී…' : 'Generating PDF report…',
          'valid',
          true
        );
      } catch (err) {
        console.warn('[PaceIQ] Native PDF bridge error:', err);
        setStatusBar(t('statusPopupBlocked'), 'error', true);
      }
      return;
    }

    const reportWindow = window.open('', '_blank', 'width=960,height=780');
    if (!reportWindow) {
      setStatusBar(t('statusPopupBlocked'), 'error', true);
      return;
    }

    reportWindow.document.open();
    reportWindow.document.write(htmlDoc);
    reportWindow.document.close();

    reportWindow.focus();
    setTimeout(() => {
      try {
        reportWindow.print();
      } catch (err) {
        console.warn('[PaceIQ] Print dialog invocation warning:', err);
      }
    }, 300);
  }

  // ==========================================================================
  // 14. SAVED BIOMECHANICS HISTORY & TABS
  // ==========================================================================

  function renderHistory() {
    if (!dom.historyBiomechList) return;
    dom.historyBiomechList.replaceChildren();
    if (state.loggedDeliveries.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'text-xs text-slate-500';
      empty.textContent = t('historyEmpty');
      dom.historyBiomechList.appendChild(empty);
      return;
    }
    state.loggedDeliveries.slice().reverse().forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs';
      const info = document.createElement('div');
      info.className = 'flex flex-col gap-1';
      const text = document.createElement('span');
      const sample = entry.ffc || entry.release || entry.bfc || entry.ft;
      const angles = sample && sample.metrics ? sample.metrics : {};
      text.textContent = `${t('historyOverBall').replace('{over}', entry.over).replace('{ball}', entry.ball)} • ${t('metricKnee')} ${formatAngle(angles.knee !== undefined ? angles.knee : sample && sample.angle)} • ${t('metricTrunk')} ${formatAngle(angles.trunk)} • ${t('metricHip')} ${formatAngle(angles.hip)} • ${entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ''}`;
      const phases = document.createElement('span');
      phases.className = 'flex flex-wrap gap-1';
      PHASES.filter((phase) => entry[phase.type]).forEach((phase) => {
        const badge = document.createElement('span');
        badge.className = 'rounded border px-1.5 py-0.5 font-mono text-[10px]';
        badge.style.color = phase.color;
        badge.style.borderColor = `${phase.color}66`;
        badge.textContent = t(phase.nameKey).split(/[·–-]/)[0].trim();
        phases.appendChild(badge);
      });
      info.append(text, phases);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'rounded border border-rose-500/30 px-2 py-1 text-rose-200 cursor-pointer';
      remove.textContent = t('deleteRecord');
      remove.dataset.recordId = String(entry.id);
      card.append(info, remove);
      dom.historyBiomechList.appendChild(card);
    });
  }

  function deleteHistoryRecord(id) {
    state.loggedDeliveries = state.loggedDeliveries.filter((entry) => String(entry.id) !== id);
    persistArray(CONFIG.BIOMECH_STORAGE_KEY, state.loggedDeliveries);
    renderSpellTracker();
    renderHistory();
  }

  function clearBiomechSession() {
    if (!window.confirm(t('confirmClearSession'))) return;
    state.loggedDeliveries = [];
    persistArray(CONFIG.BIOMECH_STORAGE_KEY, state.loggedDeliveries);
    renderSpellTracker();
    renderHistory();
  }

  function exportAllDataJson() {
    const jsonContent = JSON.stringify({
      exportedAt: new Date().toISOString(),
      biomechanics: state.loggedDeliveries,
    }, null, 2);

    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'EXPORT_FILE',
          content: jsonContent,
          filename: 'paceiq_sri_lanka_biomechanics_data.json',
          mimeType: 'application/json',
        })
      );
      setStatusBar(t('jsonExported'), 'valid', true);
      return;
    }

    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'paceiq_sri_lanka_biomechanics_data.json';
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusBar(t('jsonExported'), 'valid', true);
  }

  function selectTab(tab) {
    const tabs = [
      { button: dom.tabBiomech, panel: dom.panelBiomech, name: 'biomech' },
      { button: dom.tabHistory, panel: dom.panelHistory, name: 'history' },
    ];
    tabs.forEach(({ button, panel, name }) => {
      if (!button || !panel) return;
      const active = name === tab;
      button.setAttribute('aria-selected', String(active));
      panel.hidden = !active;
      panel.classList.toggle('hidden', !active);
    });
    if (dom.biomechHeaderControls) dom.biomechHeaderControls.classList.toggle('hidden', tab !== 'biomech');
    if (tab === 'history') renderHistory();
  }

  // ==========================================================================
  // 15. EVENT LISTENERS & OBSERVERS
  // ==========================================================================

  function bindEventListeners() {
    // Video Source Controls
    if (dom.btnSampleVideo) {
      dom.btnSampleVideo.addEventListener('click', loadSampleVideo);
    }
    if (dom.btnEmptySample) {
      dom.btnEmptySample.addEventListener('click', loadSampleVideo);
    }
    if (dom.videoUploadInput) {
      dom.videoUploadInput.addEventListener('change', (event) => {
        const file = event.target.files && event.target.files[0];
        if (file) {
          loadUploadedVideo(file);
        }
        // Allow re-uploading the same file later if desired
        event.target.value = '';
      });
    }

    // Front Leg & Language Toggles
    if (dom.btnLegLeft) dom.btnLegLeft.addEventListener('click', () => setActiveLeg('left'));
    if (dom.btnLegRight) dom.btnLegRight.addEventListener('click', () => setActiveLeg('right'));
    if (dom.btnLegLeftMobile) dom.btnLegLeftMobile.addEventListener('click', () => setActiveLeg('left'));
    if (dom.btnLegRightMobile) dom.btnLegRightMobile.addEventListener('click', () => setActiveLeg('right'));
    if (dom.btnMetricKnee) dom.btnMetricKnee.addEventListener('click', () => setActiveMetric('knee'));
    if (dom.btnMetricTrunk) dom.btnMetricTrunk.addEventListener('click', () => setActiveMetric('trunk'));
    if (dom.btnMetricHip) dom.btnMetricHip.addEventListener('click', () => setActiveMetric('hip'));
    if (dom.btnMetricKneeMobile) dom.btnMetricKneeMobile.addEventListener('click', () => setActiveMetric('knee'));
    if (dom.btnMetricTrunkMobile) dom.btnMetricTrunkMobile.addEventListener('click', () => setActiveMetric('trunk'));
    if (dom.btnMetricHipMobile) dom.btnMetricHipMobile.addEventListener('click', () => setActiveMetric('hip'));
    if (dom.btnLangEn) dom.btnLangEn.addEventListener('click', () => setLanguage('en'));
    if (dom.btnLangSi) dom.btnLangSi.addEventListener('click', () => setLanguage('si'));

    // Video Element Lifecycle Events
    dom.videoPlayer.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(dom.videoPlayer.duration) ? dom.videoPlayer.duration : 0;
      if (dom.timelineSlider) {
        dom.timelineSlider.min = '0';
        dom.timelineSlider.max = String(duration > 0 ? duration : 100);
        dom.timelineSlider.value = '0';
      }
      dom.videoPlayer.playbackRate = state.playbackRate;
      syncCanvasDimensions();
      updateTimecodeUI();
    });

    dom.videoPlayer.addEventListener('loadeddata', () => {
      const wasSample = state.isLoadingSample;
      state.hasLoadedVideo = true;
      state.isLoadingSample = false;
      if (wasSample && Number.isFinite(dom.videoPlayer.duration) && dom.videoPlayer.duration > 3.8 && dom.videoPlayer.duration < 4.25) {
        CONFIG.FPS = 24;
        CONFIG.FRAME_DURATION = 1 / 24;
        if (dom.fpsSelect) dom.fpsSelect.value = '24';
      }

      if (dom.videoEmptyState) dom.videoEmptyState.classList.add('hidden');

      dom.videoPlayer.pause();
      dom.videoPlayer.currentTime = 0;
      syncCanvasDimensions();
      syncPlayPauseButton();
      updateTimecodeUI();
      setStatusBar(t('statusVideoReady'), 'neutral');

      // Run initial Pose detection on frame 0 immediately
      processCurrentFrame();
    });

    dom.videoPlayer.addEventListener('error', () => {
      stopPlaybackLoop();
      state.hasLoadedVideo = false;
      clearPoseCanvas();
      syncPlayPauseButton();

      if (dom.videoEmptyState) dom.videoEmptyState.classList.remove('hidden');
      if (dom.lowVisibilityBanner) dom.lowVisibilityBanner.classList.add('hidden');
      if (dom.cameraAngleBanner) dom.cameraAngleBanner.classList.add('hidden');

      if (state.isLoadingSample) {
        state.isLoadingSample = false;
        setStatusBar(t('statusSampleMissing'), 'warn');
      } else {
        setStatusBar(t('poseStatusWaiting'), 'error');
      }
    });

    dom.videoPlayer.addEventListener('play', () => {
      syncPlayPauseButton();
      updateCanvasPhaseBadge();
      stopPlaybackLoop();
      state.rafId = requestAnimationFrame(playbackLoop);
    });

    dom.videoPlayer.addEventListener('pause', () => {
      stopPlaybackLoop();
      syncPlayPauseButton();
      updateTimecodeUI();
      processCurrentFrame();
    });

    dom.videoPlayer.addEventListener('ended', () => {
      stopPlaybackLoop();
      syncPlayPauseButton();
      updateTimecodeUI();
      processCurrentFrame();
    });

    dom.videoPlayer.addEventListener('seeked', () => {
      updateTimecodeUI();
      processCurrentFrame();
    });

    // Transport & Scrubber Controls
    if (dom.btnPlayPause) {
      dom.btnPlayPause.addEventListener('click', togglePlayPause);
    }
    if (dom.btnPrevFrame) {
      dom.btnPrevFrame.addEventListener('click', () => stepFrames(-1));
    }
    if (dom.btnNextFrame) {
      dom.btnNextFrame.addEventListener('click', () => stepFrames(1));
    }
    if (dom.timelineSlider) {
      dom.timelineSlider.addEventListener('input', (event) => {
        if (!state.hasLoadedVideo) return;
        const val = parseFloat(event.target.value);
        if (Number.isFinite(val)) {
          seekToTime(val);
        }
      });
    }

    // Playback Speed Pills
    if (dom.btnSpeed025) dom.btnSpeed025.addEventListener('click', () => setPlaybackSpeed(0.25));
    if (dom.btnSpeed050) dom.btnSpeed050.addEventListener('click', () => setPlaybackSpeed(0.5));
    if (dom.btnSpeed100) dom.btnSpeed100.addEventListener('click', () => setPlaybackSpeed(1.0));
    if (dom.fpsSelect) {
      dom.fpsSelect.addEventListener('change', (event) => {
        const nextFps = parseInt(event.target.value, 10);
        if ([24, 30, 60, 120].includes(nextFps)) {
          CONFIG.FPS = nextFps;
          CONFIG.FRAME_DURATION = 1 / nextFps;
          updateTimecodeUI();
        }
      });
    }
    if (dom.btnLockBowler) dom.btnLockBowler.addEventListener('click', toggleBowlerLockSelection);
    if (dom.btnClearBowlerLock) dom.btnClearBowlerLock.addEventListener('click', () => clearBowlerLock(true));
    if (dom.videoStage) dom.videoStage.addEventListener('click', handleVideoStageClick);

    // Phase scan, navigation, and verified fine-tuning controls
    if (dom.btnAutoDetectPhases) {
      dom.btnAutoDetectPhases.addEventListener('click', () => autoDetectDeliveryPhases('ffc', true));
    }
    PHASES.forEach((phase) => {
      const actionButton = dom[phase.actionButtonId];
      const remarkButton = dom[phase.remarkButtonId];
      const frameButton = dom[phase.frameId];
      if (actionButton) actionButton.addEventListener('click', () => handlePhaseAction(phase.type));
      if (remarkButton) remarkButton.addEventListener('click', () => markPhase(phase.type, 'manual_verified'));
      if (frameButton) frameButton.addEventListener('click', () => jumpToMarkedPhase(phase.type));
    });
    if (dom.btnResetClipMarks) dom.btnResetClipMarks.addEventListener('click', clearClipPhaseMarks);

    // Spell Tracker & Exports
    if (dom.btnLogDelivery) dom.btnLogDelivery.addEventListener('click', logCurrentDelivery);
    if (dom.btnExportCsv) dom.btnExportCsv.addEventListener('click', exportSpellCsv);
    if (dom.btnExportPdf) dom.btnExportPdf.addEventListener('click', exportPdfReport);
    if (dom.btnClearSession) dom.btnClearSession.addEventListener('click', clearBiomechSession);

    [dom.tabBiomech, dom.tabHistory].forEach((tab) => {
      if (!tab) return;
      tab.addEventListener('click', () => selectTab(tab === dom.tabHistory ? 'history' : 'biomech'));
    });

    if (dom.btnExportAllJson) dom.btnExportAllJson.addEventListener('click', exportAllDataJson);
    if (dom.historyBiomechList) {
      dom.historyBiomechList.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-record-id]');
        if (button) deleteHistoryRecord(button.dataset.recordId);
      });
    }

    // Keyboard controls only operate on the biomechanics panel.
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable) return;
      if (!dom.panelBiomech || dom.panelBiomech.hidden) return;
      if (state.isAutoScanning) {
        if (event.code === 'Space' || event.code === 'ArrowLeft' || event.code === 'ArrowRight' ||
          /^(?:Digit|Numpad)[1-4]$/.test(event.code)) event.preventDefault();
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        togglePlayPause();
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        stepFrames(-1);
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        stepFrames(1);
      } else if (!event.altKey && !event.ctrlKey && !event.metaKey && /^(?:Digit|Numpad)[1-4]$/.test(event.code)) {
        event.preventDefault();
        const phase = PHASES[Number(event.code.slice(-1)) - 1];
        if (event.shiftKey) markPhase(phase.type, 'manual_verified');
        else handlePhaseAction(phase.type);
      }
    });

    // Responsive Canvas Resize Handling
    if (typeof ResizeObserver === 'function') {
      const stageObserver = new ResizeObserver(() => {
        syncCanvasDimensions();
      });
      stageObserver.observe(dom.videoStage);
    } else {
      window.addEventListener('resize', syncCanvasDimensions);
    }

    // Cleanup blob URLs on unload
    window.addEventListener('beforeunload', revokeActiveObjectUrl);
  }

  function registerServiceWorker() {
    const isSecureOrigin = location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1';
    if (!isSecureOrigin || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.error('[PaceIQ] Service Worker registration failed:', err);
    });
  }

  // ==========================================================================
  // 15. INITIALIZATION BOOTSTRAP
  // ==========================================================================
  syncCanvasDimensions();
  setActiveLeg('left');
  setActiveMetric('knee');
  setPlaybackSpeed(1.0);
  setLanguage('en');
  updateBowlerLockUI();
  updatePhaseSummaryUI();
  renderSpellTracker();
  renderHistory();
  bindEventListeners();
  initMediaPipePose();
  registerServiceWorker();
});