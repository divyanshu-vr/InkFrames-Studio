// Main-check entry: renders src/videos/birbal (the merged main copy) without bundling every other video.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { BirbalShort, BirbalPreview, BIRBAL_FRAMES } from "../../videos/birbal/Birbal";
import { BirbalCast } from "../../videos/birbal/BirbalCast";

const Root: React.FC = () => (
  <>
    <Composition id="BirbalShort" component={BirbalShort} durationInFrames={BIRBAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BirbalPreview" component={BirbalPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="BirbalCast" component={BirbalCast} durationInFrames={1} fps={30} width={3000} height={2400} />
  </>
);
registerRoot(Root);
