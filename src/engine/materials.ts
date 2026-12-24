import * as THREE from "three";

/** Lifts a lit material with some of its own colour so shaded sides stay cheerful. */
export const glowMat3 = <M extends THREE.Material>(m: M, k: string): M => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=diffuseColor.rgb*" + k + ";",
    );
  };
  m.customProgramCacheKey = () => "glow" + k;
  return m;
};
