/**
 * Public API of the library.  import * as V3D from './src/index.js'
 */
export * as Easing from './core/easing.js';
export * from './core/spring.js';
export { Track, loopTrack } from './core/curves.js';
export { Character, CHANNELS, REST_POSE, CHANNEL_GROUP, toonMat } from './rig/Character.js';
export { Face, FACE_PARAMS } from './rig/Face.js';
export { Clip } from './anim/Clip.js';
export { Animator } from './anim/Animator.js';
export { FaceAnimator } from './anim/FaceAnimator.js';
export { gaitPose, GAIT } from './anim/Gait.js';
export { CHARACTERS, variant } from './library/characters.js';
export { CLIPS, MOTION_CATEGORIES, PROCEDURAL_MOTIONS, posed, crouch } from './library/motions.js';
export { RECIPES } from './library/recipes.js';
export { auditEnvironment } from './scene/audit.js';
export { EXPRESSIONS, MICRO, FEATURE_DYNAMICS } from './library/expressions.js';
export { Stage, LIGHTING } from './scene/Stage.js';
export * as Props from './scene/props.js';
export { ENVIRONMENTS, buildEnvironment } from './scene/environments.js';
export { CameraRig, FRAMING, ANGLES, SHOT_TYPES } from './camera/CameraRig.js';
export { Captions } from './fx/Captions.js';
export { Particles } from './fx/Particles.js';
export { Director, SIM_HZ } from './director/Director.js';
export { SCENES } from './scenes/index.js';
export { STYLE } from './brain/style.js';
export { parseIdea, compile, validate, ideaToScene, emphasize } from './brain/compiler.js';
export { THEMES, detectTheme } from './brain/themes.js';
export { SURFACES, surface, applySurface } from './scene/textures.js';
