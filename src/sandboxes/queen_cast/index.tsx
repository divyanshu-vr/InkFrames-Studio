// Sandbox entry for the cast pass: renders src/videos/queen_cast (an isolated copy of "Queen's Khichdi").
import React from "react";
import { Composition, registerRoot } from "remotion";
import { QueenShort, QueenPreview, QUEEN_FRAMES } from "../../videos/queen_cast/Queen";
import { QueenCast } from "../../videos/queen_cast/QueenCast";

const Root: React.FC = () => (
  <>
    <Composition id="QueenShort" component={QueenShort} durationInFrames={QUEEN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="QueenPreview" component={QueenPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="QueenCast" component={QueenCast} durationInFrames={1} fps={30} width={3000} height={2400} />
  </>
);
registerRoot(Root);
