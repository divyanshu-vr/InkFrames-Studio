// Entry for the cinematic engine alone: renders src/videos/cine without bundling every other film.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { CineSheet, type Cell } from "../../videos/cine/CinePreview";
import { CineCast } from "../../videos/cine/CineCast";
import { CineShort } from "../../videos/cine/Cine";
import { FRAMES, H, W } from "../../videos/cine/story";

const size = ({ props }: { props: { cells: Cell[]; cols?: number; w?: number } }) => { const c = props.cols ?? 4, w = (props.w ?? 480) * c; return { width: w, height: Math.round(((props.w ?? 480) * 16) / 9) * Math.ceil(props.cells.length / c) }; };
const Root: React.FC = () => (
  <>
    <Composition id="CineSheet" component={CineSheet as React.FC<Record<string, unknown>>} durationInFrames={1} fps={30} width={1920} height={854} defaultProps={{ cells: [{ view: "wide" }] }} calculateMetadata={size as never} />
    <Composition id="CineShort" component={CineShort as React.FC<Record<string, unknown>>} durationInFrames={FRAMES} fps={30} width={W} height={H} defaultProps={{}} />
    <Composition id="CineCast" component={CineCast} durationInFrames={1} fps={30} width={2400} height={2580} />
  </>
);
registerRoot(Root);
