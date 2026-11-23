// Placeholder set (ground + a few blocks + a ring of diyas) so the whole pipeline runs before the real set lands.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../build";
import { Diyas, lampGrid } from "../lamps";
import type { SetModule, SetName, SetInstance, SetCtx } from "./types";

export const stubSet = (name: SetName, ground: string, wall: string, lamps = true): SetModule => ({
  name,
  KENNEY: [],
  VIEWS: { default: { pos: [0, 1.6, 9], look: [0, 1.3, 0], fov: 40 } },
  MARKS: { center: [0, 0, 0] },
  build: (_ctx: SetCtx): SetInstance => {
    const root = new THREE.Group(), b = new Batch();
    const g = new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2);
    b.add(g, lam("stubG" + ground, () => ({ color: ground })));
    for (let i = 0; i < 7; i++) {
      const x = -12 + i * 4, h = 3 + (i % 3) * 1.5;
      b.add(boxGeo(V(x - 1.6, 0, -8), V(x + 1.6, h, -5)), lam("stubW" + wall + i, () => ({ color: i % 2 ? wall : "#e8d2a8" })));
    }
    b.build(root);
    const d = lamps ? new Diyas(lampGrid(-3, 3, -2, 2, 0, 0.5)) : null;
    if (d) root.add(d.group);
    return {
      root,
      update: (fr) => d?.update(fr.t),
      glows: (fr) => (d ? d.glows(fr.t, fr.cam.position, 6) : []),
    };
  },
});
