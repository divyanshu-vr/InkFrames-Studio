// Main-check entry: renders src/videos/queen (the merged main copy) without bundling every other video.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { QueenShort, QueenPreview, QUEEN_FRAMES } from "../../videos/queen/Queen";
import { QueenCast } from "../../videos/queen/QueenCast";

const Root: React.FC = () => (
  <>
    <Composition id="QueenShort" component={QueenShort} durationInFrames={QUEEN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="QueenPreview" component={QueenPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="QueenCast" component={QueenCast} durationInFrames={1} fps={30} width={3000} height={2400} />
  </>
);
registerRoot(Root);
