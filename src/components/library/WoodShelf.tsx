// شكل الرف: سطح بمنظور، واجهة، حافة، ظل، وإضاءة
import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { ThemeConfig } from "../../config/themes";
import { BOOK_BOTTOM, shelfLayout } from "./layout";
import { makeFadeTex, makeGlowTex, makeShelfTex } from "./textures";

const Z = -0.3;          // الرف ورا الكتب بشوي
const BACK = -0.375;     // حافة السطح البعيدة
const FRONT = -0.547;    // حافة السطح القريبة
const FACE = -0.76;      // أسفل الواجهة
const TRIM = 0.022;      // سمك الخط السفلي
const INSET = 0.37;      // ميلان أطراف الرف

export function useShelfTextures(theme: ThemeConfig) {
  const textures = useMemo(
    () => ({
      top: makeShelfTex(theme.wood, "top", theme.stone),
      face: makeShelfTex(theme.wood, "face", theme.stone),
      glow: makeFadeTex(theme.glow),
      contact: makeGlowTex("#000000"),
      shadow: makeFadeTex(theme.shadow),
    }),
    [theme.wood, theme.glow, theme.shadow, theme.stone]
  );

  useEffect(() => {
    return () => Object.values(textures).forEach((t) => t.dispose());
  }, [textures]);

  return textures;
}

// شبه منحرف: أسفله أعرض من أعلاه
function makeTrapezoid(half: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(
    [-half, FRONT, 0, half, FRONT, 0, half - INSET, BACK, 0, -half + INSET, BACK, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

export function ShelfBackdrop({
  textures,
  theme,
  count,
  selected,
}: {
  textures: ReturnType<typeof useShelfTextures>;
  theme: ThemeConfig;
  count: number;    // عدد الكتب في الرف
  selected: number; // الكتاب المختار (-1 يعني ولا واحد)
}) {
  const size = useThree((s) => s.size);
  const layout = shelfLayout(size.width / size.height);
  const half = layout.half * ((7.6 - Z) / 7.6);
  const top = useMemo(() => makeTrapezoid(half), [half]);
  useEffect(() => () => top.dispose(), [top]);

  return (
    <group>
      <group position={[0, 0, Z]}>
        <mesh geometry={top}>
          <meshBasicMaterial map={textures.top} toneMapped={false} />
        </mesh>
        <mesh position={[0, (FRONT + FACE) / 2, 0]}>
          <planeGeometry args={[half * 2, FRONT - FACE]} />
          <meshBasicMaterial map={textures.face} toneMapped={false} />
        </mesh>
        <mesh position={[0, FACE - TRIM / 2, 0]}>
          <planeGeometry args={[half * 2, TRIM]} />
          <meshBasicMaterial color={theme.trim} toneMapped={false} />
        </mesh>
        {/* ظل تحت الرف */}
        <mesh position={[0, FACE - 0.3, -0.02]}>
          <planeGeometry args={[half * 2.1, 0.8]} />
          <meshBasicMaterial map={textures.shadow} transparent opacity={theme.stone ? 0.3 : 0.75} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* ضوء برتقالي هادي تحت حافة الرف (للأسود بس) */}
        {!theme.stone && (
          <mesh position={[0, FACE - 0.14, -0.01]}>
            <planeGeometry args={[half * 2.05, 0.4]} />
            <meshBasicMaterial map={textures.glow} transparent opacity={0.28} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        {/* ظل صغير تحت كل كتاب */}
        {Array.from({ length: count }, (_, i) =>
          selected !== -1 ? null : (
            <mesh key={i} position={[(layout.first + i * layout.spacing) * ((7.6 - Z) / 7.6), BOOK_BOTTOM - 0.01, 0.01]}>
              <planeGeometry args={[1.5 * layout.scale, 0.11]} />
              <meshBasicMaterial map={textures.contact} transparent opacity={theme.stone ? 0.5 : 1} depthWrite={false} toneMapped={false} />
            </mesh>
          )
        )}
      </group>
    </group>
  );
}
