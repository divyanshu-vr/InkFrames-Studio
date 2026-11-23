// Main-check entry: renders src/videos/rockets (the merged main copy) without bundling every other video.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { RocketsShort, RocketsPreview, ROCKETS_FRAMES } from "../../videos/rockets/Rockets";
import { RocketsCast } from "../../videos/rockets/RocketsCast";

const Root: React.FC = () => (
  <>
    <Composition id="RocketsShort" component={RocketsShort} durationInFrames={ROCKETS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RocketsPreview" component={RocketsPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="RocketsCast" component={RocketsCast} durationInFrames={1} fps={30} width={3000} height={2400} />
  </>
);
registerRoot(Root);
