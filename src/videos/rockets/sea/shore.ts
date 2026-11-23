// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/shore.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// The Colachel shoreline (look-dev): one function on the CPU and the GPU. The coast runs along x at z ~ COAST_Z (the
// ships start near z = 0 and sail toward -z); dShore = seaward distance from the waterline (> 0 at sea).
export const COAST_Z = -1150;
export const coastZ = (x: number) => COAST_Z + 38 * Math.sin(x * 0.0041 + 1.3) + 16 * Math.sin(x * 0.0113 + 0.4) + 6 * Math.sin(x * 0.031 + 2.0);
/** seaward distance (m) of a point from the waterline (vertical distance in z, good enough for a gently curved coast) */
export const dShoreAt = (x: number, z: number) => z - coastZ(x);
export const SHORE_GLSL = /* glsl */ `
float coastZ(float x) { return ${COAST_Z.toFixed(1)} + 38.0 * sin(x * 0.0041 + 1.3) + 16.0 * sin(x * 0.0113 + 0.4) + 6.0 * sin(x * 0.031 + 2.0); }
float dShoreAt(vec2 p) { return p.y - coastZ(p.x); }`;
