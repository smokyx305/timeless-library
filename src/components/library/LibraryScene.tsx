// المكتبة: الخلفية والإضاءة والرفوف
import { useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ThemeConfig } from "../../config/themes";
import type { BookItem } from "../../types";
import Book3D from "./Book3D";
import { ShelfBackdrop, useShelfTextures } from "./WoodShelf";

export const PER_SHELF = Infinity; // بدون حد لعدد الكتب في الرف
const GAP = 2.6; // المسافة بين الرفين

// يغمّق الخلفية شوي لما تختار كتاب
function FocusShade({ active, strength }: { active: boolean; strength: number }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, delta) => {
    const m = ref.current;
    if (!m) return;
    m.opacity = THREE.MathUtils.damp(m.opacity, active ? strength : 0, 6, delta);
    m.visible = m.opacity > 0.01;
  });
  return (
    <mesh position={[0, -0.95, 1]} raycast={() => null}>
      <planeGeometry args={[60, 30]} />
      <meshBasicMaterial ref={ref} color="#000000" transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

// كل الرفوف تبقى محملة، وبس نحركها
function ShelfRig({ shelf, children }: { shelf: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const [start] = useState(shelf * GAP);
  useFrame((_, delta) => {
    const rig = ref.current;
    if (!rig) return;
    rig.position.y = THREE.MathUtils.damp(rig.position.y, shelf * GAP, 5, Math.min(delta, 1 / 30));
    rig.children.forEach((child) => {
      const y = rig.position.y + child.position.y;
      child.visible = y < GAP - 0.15 && y > -GAP * 1.5;
    });
  });
  return <group ref={ref} position={[0, start, 0]}>{children}</group>;
}

export default function LibraryScene({
  rows: shelfRows,
  selectedId,
  onSelect,
  onMove,
  theme,
  shelf,
  arrivalId,
}: {
  rows: BookItem[][];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string, r: number) => void;
  theme: ThemeConfig;
  shelf: number;
  arrivalId: string | null;
}) {
  const textures = useShelfTextures(theme);

  const rows = shelfRows.length < 2 ? [...shelfRows, []] : shelfRows;

  return (
    <>
      <color attach="background" args={[theme.sceneBg]} />

      {/* الإضاءة */}
      <ambientLight intensity={0.78} />
      <directionalLight position={[4, 6, 6]} intensity={1.35} castShadow />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.35} position={[0, 5, 4]} rotation={[Math.PI / 3, 0, 0]} scale={[14, 4, 1]} />
      </Environment>

      <FocusShade strength={theme.stone ? 0.07 : 0.45} active={rows[shelf]?.some((b) => b.id === selectedId) ?? false} />

      <ShelfRig shelf={shelf}>
        {rows.map((row, r) => {
          const current = r === shelf;
          const selectedIndex = current ? row.findIndex((b) => b.id === selectedId) : -1;
          return (
            <group key={r} position={[0, -r * GAP, 0]}>
              {/* الكتب */}
              <group>
                {row.map((book, i) => (
                  <Book3D
                    key={book.id}
                    book={book}
                    index={i}
                    count={row.length}
                    selectedIndex={selectedIndex}
                    dim={!current}
                    arriving={book.id === arrivalId}
                    onSelect={() => {
                      if (current) onSelect(selectedId === book.id ? null : book.id);
                    }}
                    onDrop={(dir) => {
                      const target = r + dir;
                      if (target >= 0 && target < shelfRows.length) onMove(book.id, target);
                    }}
                  />
                ))}
              </group>
              {/* الرف وإضاءته وظله */}
              <ShelfBackdrop textures={textures} theme={theme} count={Math.min(row.length, 6)} selected={selectedIndex} />
            </group>
          );
        })}
      </ShelfRig>
    </>
  );
}