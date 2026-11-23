// One import for the stage (owned by the CHAR agent): the Indian cast data, the special cards and the drawing entry
// points. `import { NARRATOR, GOD, king, folk, dhaki, kid, ELEPHANT, EFFIGY, FOOT, CLOAK, handPos, bodyFront, bodySide } from "./india"`
export { NARRATOR, SKIN_IN, folk, kid, dhaki, priest, courtier, king } from "./people";
export type { Narrator, Region } from "./people";
export { GOD, BLUE, ELEPHANT, EFFIGY, FOOT, CLOAK } from "./gods";
export type { God, Card } from "./gods";
export { handPos, handPosSide, bodyFront, bodySide, BUILD } from "./toon";
export type { SideHands } from "./toon";
export type { Outfit, FrontOpts, SideOpts, Expr, Pose, Held } from "./toonbase";
export { EXPRS } from "./toonbase";
