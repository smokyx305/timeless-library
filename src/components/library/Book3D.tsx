// شكل الكتاب وحركته على الرف
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { BookItem } from "../../types";
import { BOOK_BOTTOM, shelfLayout } from "./layout";
import { makeCoverTex, makePagesTex, makeSpineTex, spineColorFrom } from "./textures";

const DRAG_START = 8; // كم بكسل قبل ما نعتبرها سحب
const DROP_DISTANCE = 100; // كم بكسل لتحت أو لفوق عشان ينتقل
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.2);

export default function Book3D({
  book,
  index,
  count,
  selectedIndex,
  onSelect,
  onDrop,
  dim = false,
  arriving = false,
}: {
  book: BookItem;
  index: number;
  count: number;
  selectedIndex: number;
  onSelect: () => void;
  onDrop: (dir: -1 | 1) => void;
  dim?: boolean;
  arriving?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const spinRef = useRef(0);
  const dragRef = useRef(false);
  const lastXRef = useRef(0);
  const carryRef = useRef(false); // الكتاب ممسوك ويتسحب
  const dragPoint = useRef(new THREE.Vector3());
  const stopCarry = useRef<() => void>(() => {});
  const [hovered, setHovered] = useState(false);
  const size = useThree((s) => s.size);
  const layout = shelfLayout(size.width / size.height, count);

  const isSelected = selectedIndex === index;
  const hasSelection = selectedIndex !== -1;
  const isHovered = hovered && !dim && !isSelected;
  // الكتاب العربي كعبه يمين، والإنجليزي كعبه يسار
  const side = /[\u0600-\u06FF]/.test(book.title) ? 1 : -1;

  const fallbackTex = useMemo(() => makeCoverTex(book), [book]);
  const [coverTex, setCoverTex] = useState<THREE.Texture>(fallbackTex);
  const [spineColor, setSpineColor] = useState(book.color);
  const spineTex = useMemo(() => makeSpineTex(book.title, spineColor), [book.title, spineColor]);
  const pages = useMemo(() => ({ side: makePagesTex("vertical"), top: makePagesTex("horizontal") }), []);

  useEffect(() => () => spineTex.dispose(), [spineTex]);
  useEffect(() => () => {
    pages.side.dispose();
    pages.top.dispose();
  }, [pages]);

  // الكتاب الجديد يبدأ من فوق وقدام ثم يلف وينزل مكانه
  useLayoutEffect(() => {
    if (!arriving || !ref.current) return;
    ref.current.position.y = 2.8;
    ref.current.position.z = 2.4;
    ref.current.rotation.y = Math.PI * 1.5;
  }, [arriving]);

  useEffect(() => {
    if (!book.coverUrl) {
      setCoverTex(fallbackTex);
      setSpineColor(book.color);
      return;
    }

    let active = true;
    let loaded: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      book.coverUrl,
      (texture) => {
        if (!active) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        loaded = texture;
        setCoverTex(texture);
        // لون الكعب من لون الغلاف نفسه
        setSpineColor(spineColorFrom(texture.image as CanvasImageSource, book.color));
      },
      undefined,
      (error) => console.error("Texture loading error:", error)
    );

    return () => {
      active = false;
      loaded?.dispose();
    };
  }, [book.coverUrl, book.color, fallbackTex]);

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
    };
  }, [fallbackTex]);

  useEffect(() => {
    if (!isSelected) {
      spinRef.current = 0;
      dragRef.current = false;
    }
  }, [isSelected]);

  // مؤشر اليد فوق الكتاب
  useEffect(() => {
    if (!hovered || dim) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered, dim]);

  // نشيل مستمعات السحب لو اختفى الكتاب
  useEffect(() => () => stopCarry.current(), []);

  function startCarry(startX: number, startY: number) {
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > DRAG_START) carryRef.current = true;
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
      carryRef.current = false;
    };
    const up = (e: PointerEvent) => {
      const carried = carryRef.current;
      const dy = e.clientY - startY;
      stop();
      if (carried && Math.abs(dy) > DROP_DISTANCE) onDrop(dy > 0 ? 1 : -1);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
    stopCarry.current = stop;
  }

  const offsetFromSelected = index - selectedIndex;
  const shelfX = layout.first + index * layout.spacing; // تبدأ من يسار الرف
  const stackX = hasSelection
    ? isSelected
      ? 0
      : offsetFromSelected * 0.62 + (offsetFromSelected < 0 ? -0.62 : 0.62)
    : shelfX;

  useFrame(({ clock, pointer, camera, raycaster }, delta) => {
    const group = ref.current;
    if (!group) return;

    const carried = carryRef.current;
    const t = 1 - Math.exp(-(carried ? 18 : arriving ? 3 : 8) * delta); // سرعة الحركة
    // ارتفاعات متفاوتة قليلاً حتى يبان الرف طبيعي
    const hf =
      0.93 + (Array.from(book.id).reduce((n, c) => n + c.charCodeAt(0), 0) % 5) * 0.028;
    // الكتاب المختار يطفو ويميل مع الماوس
    const float = isSelected ? Math.sin(clock.elapsedTime * 1.3) * 0.025 : 0;
    let targetX = stackX;
    let targetY = isSelected ? -0.15 + float : BOOK_BOTTOM + 0.86 * layout.scale * hf;
    let targetZ = isSelected
      ? 2.15
      : hasSelection
        ? -0.35 - Math.abs(offsetFromSelected) * 0.14 + (isHovered ? 0.2 : 0)
        : isHovered
          ? 0.3
          : 0;
    let targetRotY = isSelected
      ? spinRef.current + (dragRef.current ? 0 : pointer.x * 0.22)
      : hasSelection
        ? -side * Math.PI * 0.44 // يلف ويبان الكعب واسم الكتاب
        : layout.spines
          ? -side * Math.PI * 0.5
          : 0; // ما يميل لما تلمسه
    const targetRotX = isSelected ? -pointer.y * 0.07 : 0;
    let targetScale = isSelected ? 0.95 : layout.scale;

    // الكتاب المسحوب يلحق المؤشر ويلف على غلافه
    if (carried && group.parent) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(dragPlane, dragPoint.current)) {
        group.parent.worldToLocal(dragPoint.current);
        targetX = dragPoint.current.x;
        targetY = dragPoint.current.y;
        targetZ = dragPoint.current.z;
        targetRotY = 0;
        targetScale = 0.75;
      }
    }

    group.position.x += (targetX - group.position.x) * t;
    group.position.y += (targetY - group.position.y) * t;
    group.position.z += (targetZ - group.position.z) * t;
    group.rotation.x += (targetRotX - group.rotation.x) * t;
    group.rotation.y += (targetRotY - group.rotation.y) * t;
    const size = group.scale.x + (targetScale - group.scale.x) * t;
    // على الرف يكون رفيع عشان ما يبان جنبه، ويرجع بسمكه لما تمرر أو تختار
    const targetDepth = isSelected || hasSelection || layout.spines || carried ? 1 : 0.2;
    const depth = group.scale.z / group.scale.x + (targetDepth - group.scale.z / group.scale.x) * t;
    group.scale.set(size, size * hf, size * depth);
  });

  // مقاسات الكتاب: العرض، الطول، السماكة
  const w = 1.12;
  const h = 1.72;
  const d = 0.44;
  const board = 0.035; // سمك الغلاف

  return (
    <group
      ref={ref}
      position={[shelfX, 0, 0]}
      scale={layout.scale}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (!isSelected) {
          if (!dim && !hasSelection) startCarry(e.clientX, e.clientY);
          return;
        }
        dragRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!isSelected || !dragRef.current) return;
        e.stopPropagation();
        spinRef.current += (e.clientX - lastXRef.current) * 0.012;
        lastXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (!dragRef.current) return;
        e.stopPropagation();
        dragRef.current = false;
      }}
      onPointerLeave={() => {
        dragRef.current = false;
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 6) return; // كان يسحب أو يلف الكتاب، مو ضغطة
        onSelect();
      }}
    >
      {/* الورق */}
      <mesh position={[-side * 0.02, 0, 0]}>
        <boxGeometry args={[w - 0.06, h - 0.07, d - board]} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <meshStandardMaterial
            key={i}
            attach={`material-${i}`}
            map={i < 2 ? pages.side : i < 4 ? pages.top : null}
            color={i < 4 ? "#ffffff" : "#e7dcc6"}
            roughness={0.95}
          />
        ))}
      </mesh>

      {/* الغلاف الأمامي: الصورة على الوجه فقط */}
      <mesh position={[0, 0, d / 2]}>
        <boxGeometry args={[w, h, board]} />
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i === 4 ? (
            <meshStandardMaterial
              key={i}
              attach={`material-${i}`}
              map={coverTex}
              emissive="#ffffff"
              emissiveMap={coverTex}
              emissiveIntensity={0.18}
              roughness={0.55}
            />
          ) : (
            <meshStandardMaterial key={i} attach={`material-${i}`} color={spineColor} roughness={0.7} />
          )
        )}
      </mesh>

      {/* الغلاف الخلفي */}
      <mesh position={[0, 0, -d / 2]}>
        <boxGeometry args={[w, h, board]} />
        <meshStandardMaterial color={spineColor} roughness={0.7} />
      </mesh>

      {/* الكعب وعليه اسم الكتاب */}
      <mesh position={[side * (w / 2 - 0.018), 0, 0]}>
        <boxGeometry args={[0.04, h - 0.004, d + board - 0.004]} />
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i === (side === 1 ? 0 : 1) ? (
            <meshStandardMaterial key={i} attach={`material-${i}`} map={spineTex} roughness={0.65} />
          ) : (
            <meshStandardMaterial key={i} attach={`material-${i}`} color={spineColor} roughness={0.7} />
          )
        )}
      </mesh>

      {/* الشريط */}
      <mesh position={[0.2, h / 2 + 0.04, 0]}>
        <boxGeometry args={[0.1, 0.11, 0.02]} />
        <meshStandardMaterial color={book.ribbon} roughness={0.8} />
      </mesh>
    </group>
  );
}