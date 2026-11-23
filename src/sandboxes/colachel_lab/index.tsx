// Sandbox entry for the colachel ship + ocean look-dev (not part of src/Root.tsx).
// Stills: node scripts/still.mjs src/sandboxes/colachel_lab/index.tsx ColachelLab out/colachel/lab/x_ '[{"name":"a","frame":0,"props":{"ship":"proc","shot":"wide"}}]' 0.5
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ColachelLab, LAB_FRAMES } from "../../videos/colachel_lab/ColachelLab";

const LabRoot: React.FC = () => (
  <>
    <Composition id="ColachelLab" component={ColachelLab} durationInFrames={LAB_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
registerRoot(LabRoot);
