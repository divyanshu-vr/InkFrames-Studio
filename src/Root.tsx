import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { DiwaliShort, DiwaliPreview, DIWALI_FRAMES } from "./videos/diwali/Diwali";
import { CastSheet } from "./videos/diwali/CastSheet";
import { TughlaqShort, TughlaqPreview, TUGHLAQ_FRAMES } from "./videos/tughlaq/Tughlaq";
import { TughlaqCast } from "./videos/tughlaq/TughlaqCast";
import { RocketsShort, RocketsPreview, ROCKETS_FRAMES } from "./videos/rockets/Rockets";
import { RocketsCast } from "./videos/rockets/RocketsCast";
import { BirbalShort, BirbalPreview, BIRBAL_FRAMES } from "./videos/birbal/Birbal";
import { QueenShort, QueenPreview, QUEEN_FRAMES } from "./videos/queen/Queen";
import { BirbalCast } from "./videos/birbal/BirbalCast";
import { QueenCast } from "./videos/queen/QueenCast";
import { Pfp } from "./videos/brand/Pfp";
import { BrandPfp, BrandBanner, BrandThumb, BrandThumbTughlaq, BrandThumbRockets, BrandThumbBirbal, BrandThumbQueen } from "./videos/brand/Brand";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiwaliShort" component={DiwaliShort} durationInFrames={DIWALI_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiwaliPreview" component={DiwaliPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={3000} height={2400} />
    <Composition id="TughlaqShort" component={TughlaqShort} durationInFrames={TUGHLAQ_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TughlaqPreview" component={TughlaqPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="TughlaqCast" component={TughlaqCast} durationInFrames={1} fps={30} width={3000} height={2400} />
    <Composition id="RocketsShort" component={RocketsShort} durationInFrames={ROCKETS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RocketsPreview" component={RocketsPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="RocketsCast" component={RocketsCast} durationInFrames={1} fps={30} width={3000} height={2400} />
    <Composition id="BirbalShort" component={BirbalShort} durationInFrames={BIRBAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="QueenShort" component={QueenShort} durationInFrames={QUEEN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BirbalPreview" component={BirbalPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="QueenPreview" component={QueenPreview} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="BirbalCast" component={BirbalCast} durationInFrames={1} fps={30} width={3000} height={2400} />
    <Composition id="QueenCast" component={QueenCast} durationInFrames={1} fps={30} width={3000} height={2400} />
    <Composition id="Pfp" component={Pfp} durationInFrames={1} fps={30} width={1600} height={1600} />
    <Composition id="BrandPfp" component={BrandPfp} durationInFrames={1} fps={30} width={1600} height={1600} />
    <Composition id="BrandBanner" component={BrandBanner} durationInFrames={1} fps={30} width={2560} height={1440} />
    <Composition id="BrandThumb" component={BrandThumb} durationInFrames={1} fps={30} width={1440} height={2560} />
    <Composition id="BrandThumbTughlaq" component={BrandThumbTughlaq} durationInFrames={1} fps={30} width={1440} height={2560} />
    <Composition id="BrandThumbRockets" component={BrandThumbRockets} durationInFrames={1} fps={30} width={1440} height={2560} />
    <Composition id="BrandThumbBirbal" component={BrandThumbBirbal} durationInFrames={1} fps={30} width={1440} height={2560} />
    <Composition id="BrandThumbQueen" component={BrandThumbQueen} durationInFrames={1} fps={30} width={1440} height={2560} />
  </>
);
